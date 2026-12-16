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
  for (const p of ["/", "/shop", "/shop?m=apparel", "/shop?m=vinyl&c=stickers", "/cart", "/checkout", "/help", "/samples", "/crew-pass", "/contact", "/track", "/shop/circle-stickers"]) {
    const { status } = await get(p);
    ok(`GET ${p}`, status === 200, `status ${status}`);
  }

  // method filter narrows the grid
  const apparelShop = await get("/shop?m=apparel");
  const apparelCards = (apparelShop.text.match(/pcard-body/g) || []).length;
  ok("shop?m=apparel filters to apparel", apparelCards === 5, `cards=${apparelCards}`);

  // every product page
  const { PRODUCTS } = await import("../lib/catalog.js");
  for (const p of PRODUCTS) {
    const { status } = await get(`/shop/${p.slug}`);
    ok(`product ${p.slug}`, status === 200, `status ${status}`);
  }

  // seo & hero
  const home = await get("/");
  ok("home has one h1 (the hero)", (home.text.match(/<h1[\s>]/g) || []).length === 1, `h1s=${(home.text.match(/<h1[\s>]/g) || []).length}`);
  ok("home canonical URL", home.text.includes('<link rel="canonical" href="https://makemerch.ca/"'));
  ok("home og:image", home.text.includes('property="og:image"') && home.text.includes("/assets/mockups/die-cut-stickers.jpg"));
  ok("home twitter:card", home.text.includes('name="twitter:card"'));
  ok("home JSON-LD Organization", home.text.includes('application/ld+json') && home.text.includes("Organization"));
  ok("home FAQPage JSON-LD", home.text.includes("FAQPage"));
  ok("home hero section", home.text.includes('class="hero"') && home.text.includes("hero-img-main"));
  ok("checkout promo form", (await get("/checkout")).text.includes("data-co-promo-form"));
  const sitemap = await get("/sitemap.xml");
  ok("sitemap.xml", sitemap.status === 200 && sitemap.text.includes("<urlset") && sitemap.text.includes("/shop/die-cut-stickers"), `status ${sitemap.status}`);
  const robots = await get("/robots.txt");
  ok("robots.txt", robots.status === 200 && robots.text.includes("Sitemap:"), `status ${robots.status}`);

  // p1 quick wins
  ok("home sample banner", home.text.includes('class="sample-banner"') && home.text.includes("/samples"));
  ok("home named testimonials", home.text.includes("THE CREW SAID IT BEST") && home.text.includes("review-verified"));
  ok("home newsletter CTA", home.text.includes("Claim my $10 off"));
  const checkoutHtml = (await get("/checkout")).text;
  ok("checkout card brands", checkoutHtml.includes('class="card-brands"') && checkoutHtml.includes("brand-visa"));
  ok("checkout secure badge", checkoutHtml.includes('class="secure-note"') && checkoutHtml.includes("Secure checkout"));
  ok("checkout has one h1", (checkoutHtml.match(/<h1[\s>]/g) || []).length === 1);

  // p2
  ok("home wholesale band", home.text.includes('class="wholesale"') && home.text.includes("Shopify"));
  ok("home rating centralized", home.text.includes("91,902") && home.text.includes("4.9"));
  const prod = (await get("/shop/die-cut-stickers")).text;
  ok("product page shows ratings", prod.includes("91,902") && prod.includes("product-rating"));

  ok("home wholesale footer column", home.text.includes('h4>Wholesale'));

  // apparel styles
  const hoodies = (await get("/shop/hoodies")).text;
  ok("hoodies stock colors", hoodies.includes('data-finish="black"') && hoodies.includes('data-finish="white"') && hoodies.includes('data-finish="navy"'));
  const tees = (await get("/shop/tour-tees")).text;
  ok("tees stock colors", tees.includes('data-finish="black"') && tees.includes('data-finish="white"') && tees.includes('data-finish="navy"'));
  ok("tees spec colors row", tees.includes("Black, white or navy"));
  const teesRedirect = await get("/tees");
  ok("tees 301-redirects to product page", teesRedirect.status === 301 && teesRedirect.headers.get("location") === "/shop/tour-tees", `status ${teesRedirect.status} location ${teesRedirect.headers.get("location")}`);
  const teesCanonical = await get("/shop/tour-tees");
  ok("canonical tees page shows the styles", teesCanonical.text.includes("STYLES TO SEE") && teesCanonical.text.includes("Unisex classic tee"));
  ok("canonical tees page shows print areas", teesCanonical.text.includes("tee-area-val") && teesCanonical.text.includes("FRONT"));
  ok("home menu links to canonical tees", (await get("/")).text.includes('href="/shop/tour-tees"'));
  ok("shop page links to canonical tees", (await get("/shop")).text.includes('href="/shop/tour-tees"'));
  ok("hoodies styles section", hoodies.includes("STYLES TO SEE"));

  // art panel (apparel mockup generator)
  const hoodiesArt = (await get("/shop/hoodies")).text;
  ok("hoodies art panel", hoodiesArt.includes("data-art-panel") && hoodiesArt.includes("data-art-input") && hoodiesArt.includes("data-stage-art"));
  const mugsArt = (await get("/shop/mugs")).text;
  ok("mugs art panel", mugsArt.includes("data-art-panel") && mugsArt.includes("data-art-input"));
  const stickerArt = (await get("/shop/die-cut-stickers")).text;
  ok("sticker stage-art overlay", stickerArt.includes("data-stage-art"));
  const badImage = await post("/api/mockup", { slug: "hoodies", image: "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==" });
  ok("api/mockup rejects non-PNG/JPEG/WebP input", badImage.status === 400 && badImage.text.includes("PNG"), "status " + badImage.status);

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

  // Tier 2: stage placement markup + honest size note on product pages
  const t2Sticker = await get("/shop/die-cut-stickers");
  ok("stage placement controls on sticker page", t2Sticker.text.includes("data-stage-controls") && t2Sticker.text.includes("data-stage-scale") && t2Sticker.text.includes("data-stage-rotate") && t2Sticker.text.includes("data-stage-reset"), "controls missing");
  ok("whole-run note on sticker page", t2Sticker.text.includes("data-run-note") && t2Sticker.text.includes("Every sticker in this run"), "run-note missing");
  ok("honest actual-size label on sticker page", /actual size: /.test(t2Sticker.text), "size label missing");

  const t2Apparel = await get("/shop/hoodies");
  ok("stage placement controls on apparel page", t2Apparel.text.includes("data-stage-controls") && t2Apparel.text.includes("data-stage-scale"), "controls missing");
  ok("honest apparel stage-size honest label", t2Apparel.text.includes("sizes S–2XL") || t2Apparel.text.includes("sizes S-2XL"), "apparel size label missing");

  // design page: the built-in design maker
  const design = await get("/design");
  ok("design page renders the design maker", design.text.includes("data-dm-maker"), "dm-maker missing");
  ok("design page renders the live stage with product photo", design.text.includes("data-dm-stage") && design.text.includes("data-dm-photo"), "dm-stage missing");
  ok("design page renders the text badge", design.text.includes("data-dm-badge"), "dm-badge missing");
  ok("design page renders art upload + key-out", design.text.includes("data-dm-image") && design.text.includes("data-dm-keyout"), "dm-artwork missing");
  ok("design page renders effects", design.text.includes("data-dm-effects") && design.text.includes("data-dm-effect"), "dm-effects missing");
  ok("design page renders font picker", design.text.includes("data-dm-font") && design.text.includes("data-dm-font-search"), "dm-font missing");
  ok("design page renders color swatches", design.text.includes("data-dm-colors"), "dm-colors missing");
  ok("design page has grid + clean stage toggles", design.text.includes("data-dm-grid-toggle") && design.text.includes("data-dm-clean-toggle"), "dm-toolbar missing");
  ok("design page renders grid overlay SVG", design.text.includes("data-dm-grid"), "dm-grid missing");
  ok("design page renders remove artwork button", design.text.includes("data-dm-remove"), "dm-remove missing");
  ok("design page keeps the start-your-run CTA", design.text.includes("/shop/die-cut-stickers"), "cta missing");

  process.exitCode = failures ? 1 : 0;
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
} catch (err) {
  console.error("check failed:", err);
  process.exitCode = 1;
} finally {
  child.kill();
}
