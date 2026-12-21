// MakeMerch — smoke check: hit every route and assert 200 (or expected status).
// Run: bun scripts/check.mjs  (or node scripts/check.mjs)
// Expects the server on BASE_URL (default http://127.0.0.1:4330).

const BASE = process.env.BASE_URL || "http://127.0.0.1:4330";

const checks = [
  ["GET /", "/", 200],
  ["GET /shop", "/shop", 200],
  ["GET /shop?category=apparel", "/shop?category=apparel", 200],
  ["GET /shop?category=stickers", "/shop?category=stickers", 200],
  ["GET /design", "/design", 200],
  ["GET /cart", "/cart", 200],
  ["GET /checkout", "/checkout", 200],
  ["GET /help", "/help", 200],
  ["GET /contact", "/contact", 200],
  ["GET /track", "/track", 200],
  ["GET /sitemap.xml", "/sitemap.xml", 200],
  ["GET /robots.txt", "/robots.txt", 200],
  ["GET /assets/favicon.png", "/assets/favicon.png", 200],
  ["GET /assets/og.png", "/assets/og.png", 200],
  ["GET /css/site.css", "/css/site.css", 200],
  ["GET /js/site.js", "/js/site.js", 200],
  ["GET /shop/unisex-heavy-cotton-tee", "/shop/unisex-heavy-cotton-tee", 200],
  ["GET /shop/toddlers-fine-jersey-tee", "/shop/toddlers-fine-jersey-tee", 200],
  ["GET /shop/crewnecks (new Print Geek product)", "/shop/crewnecks", 200], // the Print Geek Crewnecks — provider 27
  ["GET /shop/womens-favorite-tee (new Print Geek)", "/shop/womens-favorite-tee", 200],
  ["GET /shop/low-profile-baseball-cap (Duplium hat)", "/shop/low-profile-baseball-cap", 200],
  ["GET /shop/canvas (removed product)", "/shop/canvas", 404],
  ["GET /shop/infant-fine-jersey-tee (removed product)", "/shop/infant-fine-jersey-tee", 404],
  ["GET /shop/unisex-knitted-crewneck-sweater (re-added)", "/shop/unisex-knitted-crewneck-sweater", 200],
["GET /shop/men-slides (re-added)", "/shop/men-slides", 200],
["GET /shop/women-slides (re-added)", "/shop/women-slides", 200],
["GET /shop/greeting-cards (new)", "/shop/greeting-cards", 200],
["GET /shop/postcards (new)", "/shop/postcards", 200],
  ["GET /shop/does-not-exist", "/shop/does-not-exist", 404],
  ["GET /shop/tees (legacy)", "/shop/tees", 200], // legacy redirect follows to /shop?category=apparel
  ["GET /nonexistent", "/nonexistent", 404],
];

let failed = 0;
for (const [label, path, expected] of checks) {
  try {
    const res = await fetch(BASE + path, { redirect: "follow" });
    const ok = expected === 200 ? res.ok : res.status === expected;
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}  (${res.status})`);
    if (!ok) failed++;
  } catch (err) {
    console.log(`FAIL  ${label}  (${err.message})`);
    failed++;
  }
}

// API checks
for (const [label, path, body, expectOk] of [
  ["POST /api/newsletter (ok)", "/api/newsletter", { email: "check@example.com" }, true],
  ["POST /api/newsletter (bad email)", "/api/newsletter", { email: "bad" }, false],
  ["GET /api/track (missing)", "/api/track?id=NOPE-XXXX", null, true],
]) {
  try {
    const res = body
      ? await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      : await fetch(BASE + path);
    const json = await res.json().catch(() => ({}));
    const ok = expectOk === false
      ? (json.error !== undefined || res.status >= 400)
      : (json.ok === true || json.found !== undefined || res.status < 400);
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}  (${res.status})`);
    if (!ok) failed++;
  } catch (err) {
    console.log(`FAIL  ${label}  (${err.message})`);
    failed++;
  }
}

if (failed) {
  console.log(`\n${failed} check(s) FAILED`);
  process.exitCode = 1;
} else {
  console.log("\nAll checks passed");
}
