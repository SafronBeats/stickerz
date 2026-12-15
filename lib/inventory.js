import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import https from "node:https";

// Live inventory from the Printful store (the synced products). The catalog in
// lib/catalog.js stays the curated, hand-priced source for the homepage and the
// product pages; this module only feeds the shop page's full-inventory grid.
//
// Results are cached in memory for 1h so a page hit never triggers more than
// one detail fetch per product per hour.

const TTL = 60 * 60 * 1000;
let cache = { at: 0, items: null };
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CACHE_FILE = join(ROOT, "data", "inventory-cache.json");

function readDiskCache() {
  try {
    if (!existsSync(CACHE_FILE)) return null;
    const parsed = JSON.parse(readFileSync(CACHE_FILE, "utf8"));
    if (!parsed || !parsed.items || !parsed.at) return null;
    if (Date.now() - parsed.at >= TTL) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

function writeDiskCache(items, at) {
  try {
    writeFileSync(CACHE_FILE, JSON.stringify({ at, items }), "utf8");
  } catch { /* best effort */ }
}

let ENV = null;
function env() {
  if (ENV) return ENV;
  ENV = {};
  try {
    for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m) ENV[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* no .env -> empty */ }
  return ENV;
}

function printfulToken() {
  // Prefer the environment (Render sets these) over the local .env file.
  const fromProcess = (process.env.PRINTFUL_API_TOKEN || "").trim();
  if (fromProcess) return fromProcess;
  const fromFile = (env().PRINTFUL_API_TOKEN || "").trim();
  return fromFile ? fromFile : null;
}

function req(method, path, body, attempt = 1) {
  const token = printfulToken();
  return new Promise((resolve, reject) => {
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const r = https.request(
      {
        host: "api.printful.com",
        path,
        method,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          ...(data ? { "Content-Length": data.length } : {}),
        },
      },
      (resp) => {
        let d = "";
        resp.on("data", (c) => (d += c));
        resp.on("end", () => resolve({ status: resp.statusCode, body: d }));
      }
    );
    r.on("error", reject);
    if (data) r.write(data);
    r.end();
  }).then(async (r) => {
    if (r.status === 429 && attempt <= 6) {
      await new Promise((r2) => setTimeout(r2, 20 * 1000));
      return req(method, path, body, attempt + 1);
    }
    if (r.status >= 500 && attempt <= 2) {
      await new Promise((r2) => setTimeout(r2, 3 * 1000));
      return req(method, path, body, attempt + 1);
    }
    return r;
  });
}

async function getAllSyncProducts() {
  let all = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const r = await req("GET", `/sync/products?limit=100&offset=${offset}`);
    const j = JSON.parse(r.body);
    all = all.concat(j.result || []);
    const total = j.paging && j.paging.total;
    if (!total || offset + 100 >= total) break;
  }
  return all;
}

// Conservative keyword rules: only link tiles whose local catalog page clearly
// matches. Anything else renders as a tile with no link.
const RULES = [
  [/mug/i, "mugs"],
  [/poster/i, "posters"],
  [/beanie/i, "beanies"],
  [/sweatshirt|crew.?neck|pullover|crewneck|hooded/i, "crewnecks"],
  [/hoodie/i, "hoodies"],
  [/cap|hat|trucker|snapback|snap back|baseball|bucket|fisherman|pom|cuffed|ribbed|dad hat|a-line|apron/i, "caps"],
  [/sticker|kiss.?cut|holographic|bumper/i, "die-cut-stickers"],
  [/button|pin/i, "buttons"],
  [/phone|airpods|case/i, "phone-cases"],
  [/t-?shirt|tee|jersey|polo|flannel|crew.?neck|bodycon|crop|tank|short|shirt|jersey|dress/i, "tour-tees"],
];

function matchSlug(name) {
  for (const [re, slug] of RULES) if (re.test(name || "")) return slug;
  return null;
}

// Print areas from the synced preview files — the [area] segment sits directly
// before the hex hash in the filename, e.g. "...-front-6b1599c257379.jpg".
function printAreas(detail) {
  const areas = new Set();
  for (const v of (detail && detail.sync_variants) || []) {
    for (const f of v.files || []) {
      if (f.type !== "preview" || !f.filename) continue;
      const parts = f.filename.replace(/\.(png|jpe?g|webp)$/i, "").split("-");
      if (parts.length < 2) continue;
      const area = parts[parts.length - 2];
      if (area && !/^[0-9a-f]{12,14}$/i.test(area)) areas.add(area.toLowerCase());
    }
  }
  return [...areas].sort();
}

async function getProductDetail(id) {
  try {
    const r = await req("GET", `/sync/products/${id}`);
    const j = JSON.parse(r.body);
    return j.result || null;
  } catch {
    return null;
  }
}

async function batch(items, size, fn) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn));
  }
}

// Returns [{ id, name, image, minPrice, variantCount, slug }] or [] on failure.
export async function getInventory(refresh = false) {
  if (!refresh && cache.items && Date.now() - cache.at < TTL) return cache.items;
  if (!refresh) {
    const disk = readDiskCache();
    if (disk) {
      cache = { at: Date.now(), items: disk };
      return disk;
    }
  }
  try {
    const list = (await getAllSyncProducts()).filter((p) => p.synced > 0);
    const items = [];
    await batch(list, 15, async (p) => {
      const detail = await getProductDetail(p.id);
      if (!detail) return;
      const sp = detail.sync_product || {};
      const variants = detail.sync_variants || [];
      const prices = variants.map((v) => parseFloat(v.retail_price)).filter((n) => !isNaN(n));
      const firstImage = variants
        .map((v) => v.product && v.product.image)
        .find((url) => typeof url === "string" && url);
      const thumbnail = typeof sp.thumbnail_url === "string" && sp.thumbnail_url && sp.thumbnail_url !== "https://files.cdn.printful.com/" ? sp.thumbnail_url : null;
      const image = thumbnail || firstImage || null;
      items.push({
        id: p.id,
        name: p.name,
        image,
        minPrice: prices.length ? Math.min(...prices) : null,
        variantCount: variants.length,
        slug: matchSlug(p.name),
        areas: printAreas(detail),
      });
    });
    items.sort((a, b) => a.name.localeCompare(b.name));
    cache = { at: Date.now(), items };
    writeDiskCache(items, Date.now());
    return items;
  } catch (err) {
    console.error('[inventory] fetch failed:', err && err.message || err);
    cache = { at: Date.now(), items: cache.items || [] };
    return cache.items || [];
  }
}

export function clearInventoryCache() {
  cache = { at: 0, items: null };
}
