// Printful inventory fill:
//  phase=design  -> yourlogo (id 1134647305) on the 3 remaining products
//  phase=colors  -> add missing in-stock colors x synced sizes to every product
//  phase=hats    -> create all hat products (catalog) with yourlogo design
//  phase=all     -> all three
import https from "node:https";
import { readFileSync, writeFileSync } from "node:fs";

const ENV = {};
for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m) ENV[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const TOKEN = ENV.PRINTFUL_API_TOKEN;
const LOGO_ID = 1134647305;
const PHASE = process.argv[2] || "all";
const OUT = new URL("../data/printful-fill.log", import.meta.url);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function req(method, path, body, attempt = 1) {
  return new Promise((resolve, reject) => {
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const r = https.request(
      {
        host: "api.printful.com", path, method,
        headers: {
          Authorization: "Bearer " + TOKEN,
          "Content-Type": "application/json",
          ...(data ? { "Content-Length": data.length } : {}),
        },
      },
      (resp) => {
        let d = "";
        resp.on("data", (c) => d += c);
        resp.on("end", () => resolve({ status: resp.statusCode, body: d }));
      }
    );
    r.on("error", reject);
    if (data) r.write(data);
    r.end();
  }).then(async (r) => {
    if (r.status === 429 && attempt <= 6) {
      const waitSec = 70;
      await sleep(waitSec * 1000);
      return req(method, path, body, attempt + 1);
    }
    if (r.status === 500 && attempt <= 3) {
      await sleep(4 * 1000);
      return req(method, path, body, attempt + 1);
    }
    return r;
  });
}

const get = (path) => req("GET", path);
const put = (path, body) => req("PUT", path, body);
const post = (path, body) => req("POST", path, body);

// page through every sync product (API caps pages at 100)
async function getAllSyncProducts() {
  let all = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const r = await get(`/sync/products?limit=100&offset=${offset}`);
    const j = JSON.parse(r.body);
    all = all.concat(j.result || []);
    const total = j.paging && j.paging.total;
    if (!total || offset + 100 >= total) break;
  }
  return all;
}

const log = (msg) => {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  try {
    writeFileSync(OUT, (readFileSync(OUT, "utf8") || "") + line);
  } catch {
    writeFileSync(OUT, line);
  }
  console.log(msg);
};

async function getSyncProduct(id) {
  const r = await get(`/sync/products/${id}`);
  const j = JSON.parse(r.body);
  return j.result || {};
}

// ---- phase: design (yourlogo on every variant missing it) ----
async function designPhase() {
  const list = await getAllSyncProducts();
  const knitCache = {};
  const requiredOptionsFor = async (v) => {
    const pid = v.product && v.product.product_id;
    if (!pid || knitCache[pid]) return knitCache[pid] || null;
    try {
      const j = JSON.parse((await get(`/products/${pid}`)).body);
      const product = j.result && j.result.product;
      if (product && product.type === "KNITWEAR") {
        const values = (product.options || []).find((o) => o.id === "yarn_colors");
        const hex = values && values.values ? Object.keys(values.values)[0] : null;
        knitCache[pid] = hex ? [
          { id: "yarn_colors", value: [hex] },
          { id: "base_color", value: hex },
          { id: "trim_color", value: hex },
        ] : null;
      } else {
        knitCache[pid] = null;
      }
    } catch {
      knitCache[pid] = null;
    }
    return knitCache[pid];
  };
  for (const p of list) {
    const prod = await getSyncProduct(p.id);
    const variants = prod.sync_variants || [];
    const todo = variants.filter((v) => !(v.files || []).some((f) => f.id === LOGO_ID));
    if (!todo.length) continue;
    log(`design | ${p.id} | ${prod.name} | ${todo.length} variants missing logo`);
    for (const v of todo) {
      const body = { files: [{ id: LOGO_ID }] };
      const opts = await requiredOptionsFor(v);
      if (opts) body.options = opts;
      const r = await put(`/sync/variant/${v.id}`, body);
      if (r.status === 200) log(`design | ${v.id} (${v.color}/${v.size}) OK`);
      else log(`design | ${v.id} (${v.color}/${v.size}) FAIL ${r.status} ${r.body.slice(0, 200)}`);
      await sleep(500);
    }
  }
}

// ---- phase: colors ----
async function catalogVariants(productId) {
  const r = await get(`/products/${productId}`);
  const j = JSON.parse(r.body);
  return (j.result && j.result.variants) || [];
}

async function colorsPhase() {
  const list = await getAllSyncProducts();
  const DESIGNLESS = new Set([503677907, 503642690, 503637516]); // stickers/buttons: leave alone
  for (const p of list) {
    const prod = await getSyncProduct(p.id);
    const variants = prod.sync_variants || [];
    const pid = variants[0] && variants[0].product && variants[0].product.product_id;
    if (!pid) { log(`colors | ${p.id} skipped (no catalog product)`); continue; }
    const syncedColors = [...new Set(variants.map((v) => v.color))];
    const sizes = [...new Set(variants.map((v) => v.size))];
    const catVariants = await catalogVariants(pid);
    const inStock = catVariants.filter((v) => v.in_stock);
    const syncedKeys = new Set(variants.map((v) => `${v.size}|${v.color}`));
    const missing = inStock.filter(
      (v) => sizes.includes(v.size) && !syncedKeys.has(`${v.size}|${v.color}`)
    );
    log(`colors | ${p.id} | ${prod.name} | synced ${syncedColors.length} colors, missing ${missing.length}`);
    if (!missing.length) continue;
    // price per size from existing variants
    const priceBySize = {};
    for (const v of variants) {
      if (!priceBySize[v.size]) priceBySize[v.size] = v.retail_price;
    }
    for (const mv of missing) {
      const price = priceBySize[mv.size];
      if (!price) { log(`colors | ${p.id} | SKIP ${mv.size}/${mv.color} no price`); continue; }
      const r = await post(`/store/products/${p.id}/variants`, {
        retail_price: price,
        variant_id: mv.id,
        files: [{ id: LOGO_ID }],
      });
      if (r.status === 200) log(`colors | ${p.id} | +${mv.size}/${mv.color} (cat ${mv.id}) OK`);
      else log(`colors | ${p.id} | +${mv.size}/${mv.color} FAIL ${r.status} ${r.body.slice(0, 200)}`);
      await sleep(1200);
    }
  }
}


// ---- phase: mugs-posters (catalog mugs + posters from Printful) ----
const NEW_PRODUCTS = [
  // Local storefront: Mugs = 11oz ceramic mugs -> Printful White Glossy Mug (id 19)
  // Local storefront: Posters = 11x17/18x24/24x36 -> Printful Enhanced Matte Paper Poster (in) (id 1)
  { productId: 19, name: "White Glossy Mug", variants: null },
  { productId: 1, name: "Enhanced Matte Paper Poster (in)", variants: [48494, 1, 2] },
];
async function mugsPostersPhase() {
  const existing = await getAllSyncProducts();
  const existingNames = new Set(existing.map((p) => p.name).filter(Boolean));
  for (const np of NEW_PRODUCTS) {
    if (existingNames.has(np.name)) { log(`mugs-posters | ${np.productId} | ${np.name} | already in store, skip`); continue; }
    const r = await get(`/products/${np.productId}`);
    const j = JSON.parse(r.body);
    const inStock = ((j.result && j.result.variants) || []).filter(
      (v) => v.in_stock && (!np.variants || np.variants.includes(v.id))
    );
    if (!inStock.length) { log(`mugs-posters | ${np.productId} | ${np.name} | no matching in-stock variants`); continue; }
    const r2 = await post("/store/products", {
      sync_product: { name: np.name },
      sync_variants: inStock.map((v) => ({
        retail_price: v.price,
        variant_id: v.id,
        files: [{ id: LOGO_ID }],
      })),
    });
    if (r2.status === 200) log(`mugs-posters | ${np.productId} | ${np.name} | created with ${inStock.length} variants`);
    else log(`mugs-posters | ${np.productId} | ${np.name} | FAIL ${r2.status} ${r2.body.slice(0, 300)}`);
    await sleep(1200);
  }
}

// ---- phase: hats ----
async function hatsPhase() {
  const all = JSON.parse((await get("/products")).body).result || [];
  const hats = all.filter((p) =>
    /\b(cap|hat|beanie)\b/i.test((p.title || "") + " " + (p.type_name || ""))
  );
  log(`hats | found ${hats.length} hat products`);
  // skip hats already in the store (idempotency)
  const existing = await getAllSyncProducts();
  const existingNames = new Set(existing.map((p) => p.name).filter(Boolean));
  for (const h of hats) {
    if (existingNames.has(h.title)) { log(`hats | ${h.id} | ${h.title} | already in store, skip`); continue; }
    const prod = await get(`/products/${h.id}`);
    const j = JSON.parse(prod.body);
    const catVariants = (j.result && j.result.variants) || [];
    const inStock = catVariants.filter((v) => v.in_stock);
    if (!inStock.length) { log(`hats | ${h.id} | ${h.title} | 0 in-stock variants, skip`); continue; }
    const product = (j.result && j.result.product) || {};
    const productOptions = product.options || [];
    const productType = product.type || "";
    const allowedHex = (optionId) => {
      const o = productOptions.find((x) => x.id === optionId);
      return o && o.values ? Object.keys(o.values) : [];
    };
    const pickHex = (optionId, preferred) => {
      const allowed = allowedHex(optionId);
      if (preferred && allowed.includes(preferred)) return preferred;
      return allowed[0] || preferred || null;
    };
    const body = {
      sync_product: { name: h.title },
      sync_variants: inStock.map((v) => {
        const variant = {
          retail_price: v.price,
          variant_id: v.id,
          files: [{ id: LOGO_ID, options: [{ id: "auto_thread_color", value: true }] }],
        };
        if (productType === "KNITWEAR") {
          const hex = pickHex("yarn_colors", v.color_code);
          variant.options = [
            { id: "yarn_colors", value: [hex] },
            { id: "base_color", value: hex },
            { id: "trim_color", value: hex },
          ];
        } else if (productOptions.some((o) => o.id === "thread_colors")) {
          const hex = pickHex("thread_colors", null);
          variant.options = [
            { id: "embroidery_type", value: "flat" },
            { id: "thread_colors", value: [hex] },
          ];
        } else if (productOptions.length === 0) {
          // genuinely option-less: plain variant
        } else {
          const opts = [];
          for (const o of productOptions) {
            if (o.id === "license_type" || o.id === "notes") continue;
            const allowed = o.values ? Object.keys(o.values) : [];
            if (o.type === "multi_select") opts.push({ id: o.id, value: allowed[0] ? [allowed[0]] : [] });
            else opts.push({ id: o.id, value: allowed[0] || "" });
          }
          if (opts.length) variant.options = opts;
        }
        return variant;
      }),
    };
    const r = await post("/store/products", body);
    if (r.status === 200) log(`hats | ${h.id} | ${h.title} | created with ${inStock.length} variants`);
    else log(`hats | ${h.id} | ${h.title} | FAIL ${r.status} ${r.body.slice(0, 300)}`);
    await sleep(1200);
  }
}

const run = async () => {
  if (PHASE === "design" || PHASE === "all") await designPhase();
  if (PHASE === "mugs-posters" || PHASE === "all") await mugsPostersPhase();
  if (PHASE === "colors" || PHASE === "all") await colorsPhase();
  if (PHASE === "hats" || PHASE === "all") await hatsPhase();
  log("DONE " + PHASE);
};
run().catch((e) => { console.error(e); process.exit(1); });
