// MAKEMERCH smoke test — boots the server on a test port and checks the pages,
// APIs and pricing math. Run: npm run check
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const PORT = 4399;
const BASE = `http://127.0.0.1:${PORT}`;

const child = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: String(PORT), BASE_URL: BASE },
  stdio: ["ignore", "pipe", "pipe"],
});
child.stderr.on("data", (d) => process.stderr.write(d));

let failures = 0;
const ok = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!cond) failures++;
};

const get = async (path) => {
  const r = await fetch(BASE + path, { redirect: "manual" });
  const text = await r.text();
  return { status: r.status, text, headers: r.headers };
};
const post = async (path, body, raw) => {
  const r = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: raw || JSON.stringify(body),
  });
  return { status: r.status, text: await r.text() };
};

try {
  await delay(800);

  // pages
  for (const p of ["/", "/shop", "/cart", "/checkout", "/artists", "/proofs", "/help", "/samples", "/crew-pass", "/contact", "/track", "/shop/circle-stickers"]) {
    const { status } = await get(p);
    ok(`GET ${p}`, status === 200, `status ${status}`);
  }

  // every product page
  const { PRODUCTS } = await import("../lib/catalog.js");
  for (const p of PRODUCTS) {
    const { status } = await get(`/shop/${p.slug}`);
    ok(`product ${p.slug}`, status === 200, `status ${status}`);
  }

  // 404 handling
  const { status: nf } = await get("/shop/does-not-exist");
  ok("unknown product 404", nf === 404, `status ${nf}`);

  // api/price
  const price = await post("/api/price", { slug: "circle-stickers", size: "4r", finish: "gloss", qty: 100 });
  const priceBody = JSON.parse(price.text);
  ok("api/price returns money", price.status === 200 && priceBody.money === "$95.00", price.text.slice(0, 200));

  // api/cart with promo
  const cart = await post("/api/cart", { items: [{ slug: "circle-stickers", size: "4r", finish: "gloss", qty: 100 }], promo: "MAKEMERCH10" });
  const cartBody = JSON.parse(cart.text);
  ok("api/cart applies MAKEMERCH10", cart.status === 200 && cartBody.formatted.total === "$85.50", cart.text.slice(0, 200));

  // cart 400 for unknown product
  const bad = await post("/api/price", { slug: "nope", qty: 1 });
  ok("api/price unknown product 404", bad.status === 404, `status ${bad.status}`);

  // newsletter validation
  const news = await post("/api/newsletter", { email: "not-an-email" });
  ok("newsletter rejects bad email", news.status === 400, `status ${news.status}`);

  process.exitCode = failures ? 1 : 0;
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
} catch (err) {
  console.error("check failed:", err);
  process.exitCode = 1;
} finally {
  child.kill();
}
