// Update every Print Geek product's print areas — point all placeholders at the
// blank-4x4.png image so the mockups render without the MakeMerch hex logo —
// then publish to regenerate the mockups.
// Usage: node scripts/blank-printify-mockups.cjs <product-id> [<product-id> ...]
// With no ids, processes all Print Geek products (provider 27).
//
// Requires PRINTIFY_API_TOKEN in env (loaded from .env).
const fs = require("fs");
const path = require("path");

function loadEnv() {
  const p = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    if (process.env[m[1]] !== undefined) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    process.env[m[1]] = v;
  }
}
loadEnv();

const TOKEN = process.env.PRINTIFY_API_TOKEN;
const BLANK_ID = process.env.BLANK_IMAGE_ID || "6b2853dfa2a2e915acb0e9f0";
const API = "https://api.printify.com/v1";
const SHOP = 29933879;
const PROVIDER = 27;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  const body = await res.text();
  if (!res.ok) {
    return { status: res.status, error: body.slice(0, 300) };
  }
  try { return { status: res.status, data: JSON.parse(body) }; } catch { return { status: res.status, data: body }; }
}

async function listPrintGeekProducts() {
  const { status, data } = await api(`/shops/${SHOP}/products.json`);
  if (status !== 200) throw new Error(`products list failed: ${status} ${JSON.stringify(data).slice(0, 200)}`);
  const items = (data?.data || []).filter((p) => p.print_provider_id === PROVIDER);
  return items.map((p) => p.id);
}

async function updateProduct(id) {
  const { status: gs, data: p } = await api(`/shops/${SHOP}/products/${id}.json`);
  if (gs !== 200 || !p?.id) return { id, ok: false, error: `get failed (${gs})` };
  if (p.is_locked) return { id, ok: false, error: "product is locked" };

  const printAreas = (p.print_areas || []).map((a) => ({
    variant_ids: a.variant_ids,
    placeholders: (a.placeholders || []).map((ph) => ({
      position: ph.position,
      images: [{
        id: BLANK_ID, name: "blank-4x4.png", type: "image/png",
        height: 4, width: 4, x: 0.5, y: 0.5, flipX: false, flipY: false, scale: 1, angle: 0,
      }],
    })),
  }));

  const { status: us, data: u } = await api(`/shops/${SHOP}/products/${id}.json`, {
    method: "PUT",
    body: JSON.stringify({ print_areas: printAreas }),
  });
  if (us !== 200) return { id, ok: false, error: `update failed (${us}): ${JSON.stringify(u).slice(0, 200)}` };

  await sleep(1500); // let the update settle before publishing

  const { status: ps, data: pub } = await api(`/shops/${SHOP}/products/${id}/publish.json`, {
    method: "POST",
    body: JSON.stringify({ title: true, description: true, images: true, variants: true, tags: true, shipping_template: true }),
  });
  if (ps !== 200) return { id, ok: false, error: `publish failed (${ps}): ${JSON.stringify(pub).slice(0, 200)}` };

  await sleep(1000);
  const { status: ss, data: setRes } = await api(`/shops/${SHOP}/products/${id}/publishing_succeeded.json`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  if (ss !== 200) return { id, ok: false, error: `publishing_succeeded failed (${ss}): ${JSON.stringify(setRes).slice(0, 200)}` };

  return { id, ok: true };
}

(async () => {
  if (!TOKEN) { console.error("PRINTIFY_API_TOKEN missing"); process.exit(1); }
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : await listPrintGeekProducts();
  console.log(`Updating ${ids.length} Print Geek product(s)...`);
  const results = [];
  for (const id of ids) {
    const r = await updateProduct(id);
    results.push(r);
    console.log(`${r.ok ? "OK  " : "FAIL"}  ${id}${r.error ? "  — " + r.error : ""}`);
    await sleep(2000); // gentle spacing — stay under rate limits
  }
  const ok = results.filter((r) => r.ok).length;
  console.log(`\n${ok}/${ids.length} updated.`);
  process.exit(ok === ids.length ? 0 : 2);
})();
