// Page bodies. Each returns HTML; layout() wraps it.
import { PRODUCTS, CATEGORIES, getProduct, RATINGS } from "./catalog.js";
import { money, moneyShort, quote, priceMatrix, publicProduct, applyPromo } from "./pricing.js";
import { esc, art, stars, productCard, reviewCard, REVIEW_DATA, FAQ_DATA, faq, trustStrip, marquee } from "./ui.js";
import { MOCKUPS, mockup } from "./mockups.js";
import { SUPPORTED_SLUGS } from "./mockup.js";
import { getInventory } from "./inventory.js";

// Slim try-before-you-press banner between the hero and the steps.
function sampleBanner() {
  return `
  <div class="sample-banner">
    <a class="sample-banner-inner" href="/samples">
      <span class="sample-banner-star" aria-hidden="true">✶</span>
      <span class="sample-banner-tag">TRY BEFORE YOU PRESS</span>
      <span class="sample-banner-copy"><strong>Sample pack</strong> — 10 production die cuts from our archive · $9 CAD shipped, $9 CAD credited back</span>
      <span class="sample-banner-go">Grab a sample →</span>
    </a>
  </div>`;
}

// Named testimonials — the crew, not a number.
function reviewsSection() {
  return `
  <section class="section section-tight" aria-label="Reviews">
    <div class="wrap">
      <div class="section-head">
        <h2>THE CREW SAID IT BEST</h2>
        <div class="sh-side">${stars(RATINGS.score)}<p>${RATINGS.score} / 5 · ${RATINGS.count} reviews · ${RATINGS.wouldOrderAgain}% would order again</p></div>
      </div>
      <div class="rgrid">${REVIEW_DATA.slice(0, 3).map(reviewCard).join("")}</div>
    </div>
  </section>`;
}

// Above-the-fold hero: kicker, product promise, audience, proof, CTA, live media collage.
function heroSection() {
  return `
  <section class="hero" aria-label="Welcome">
    <div class="wrap hero-inner">
      <div class="hero-copy">
        <p class="hero-kicker"><span aria-hidden="true">✶</span> FOR PEOPLE WHO MAKE RECORDS</p>
        <h1 class="hero-title">CUSTOM STICKERS, HOODIES &amp; MERCH.</h1>
        <p class="hero-sub">Pick a format, upload the file, size the run — about five minutes, end to end. Made for hip hop artists, producers, DJs and labels.</p>
        <div class="hero-cta-row">
          <a class="btn btn-primary btn-lg" href="/shop/die-cut-stickers">Start your run — $14 CAD for 10 die cut stickers →</a>
          <a class="btn btn-paper btn-lg" href="/shop">See every format</a>
        </div>
        <div class="hero-proof">
          <span class="hero-proof-stars" aria-label="${RATINGS.score} out of 5">★ ${RATINGS.score}</span>
          <span><strong>${RATINGS.count} reviews</strong> · ${RATINGS.wouldOrderAgain}% would order again</span>
          <span class="hero-proof-dot" aria-hidden="true">·</span>
          <span><strong>Free human proof</strong> in 4 hours</span>
        </div>
        <p class="hero-delivery"><strong>Worldwide orders arrive in 6–7 days</strong> after approval · 4-day production + 2–3 days shipping · free worldwide</p>
      </div>
      <div class="hero-media">
        <div class="hero-frame hero-frame-main">
          <img class="hero-img hero-img-main" src="/assets/mockups/die-cut-stickers.jpg" alt="Die cut stickers with the MAKEMERCH logo" fetchpriority="high" />
          <span class="hero-tag">MOST RIPPED</span>
        </div>
        <div class="hero-frame hero-frame-a">
          <img class="hero-img" src="/assets/mockups/hoodies.jpg" alt="Heavyweight hoodie with the MAKEMERCH graphic" loading="lazy" />
        </div>
        <div class="hero-frame hero-frame-b">
          <img class="hero-img" src="/assets/mockups/mugs.jpg" alt="Ceramic mug with the MAKEMERCH graphic" loading="lazy" />
        </div>
        <div class="hero-badge"><strong>★ ${RATINGS.score}</strong><span>${RATINGS.count} reviews</span></div>
      </div>
    </div>
  </section>`;
}

const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");


// ------------------------------------------------------------------ home
export function home() {
  const builderSlugs = ["die-cut-stickers", "holographic-stickers", "circle-stickers", "sticker-sheets", "sticker-packs", "hoodies"];
  const builderData = builderSlugs.map((s) => publicProduct(getProduct(s)));

  return {
    title: "MAKEMERCH — Custom stickers for people who make records",
    description: "Custom stickers, hoodies, mugs, posters, caps and merch for hip hop artists, producers, DJs and labels. No minimum on apparel and merch, free human proofs in 4 hours, free worldwide shipping.",
    page: "home",
    body: `
    <div class="topbar">${marquee([
      "FREE WORLDWIDE SHIPPING",
      "HUMAN PROOF IN 4 HOURS",
      "4-DAY TURNAROUND",
      "10-PIECE MINIMUM",
      "NO SETUP FEES",
    ])}</div>
    ${heroSection()}
    ${sampleBanner()}
    ${stepsSection()}
    ${reviewsSection()}
    ${trustStrip()}

    
    <section class="section section-tight" id="quote" style="background:var(--paper-3); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="section-head">
          <h2>PRICE IT NOW</h2>
          <div class="sh-side">
            <p>No email wall, no “request a quote.” Pick a format, slide the quantity, get the real number in cents. Add it to the cart when it looks right.</p>
          </div>
        </div>
        <div class="builder" data-builder>
          <form class="builder-form" data-builder-form>
            <h3 class="builder-title">Build your run</h3>
            <p class="builder-sub">Production starts the day you approve the proof.</p>
            <div class="field">
              <label for="qb-product">Format</label>
              <select id="qb-product" name="product" data-qb-product>
                ${builderData.map((p) => `<option value="${esc(p.slug)}">${esc(p.name)} — ${moneyShort(quote(getProduct(p.slug), { qty: getProduct(p.slug).minQty }).total)} for ${getProduct(p.slug).minQty}</option>`).join("")}
              </select>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="qb-size">Size</label>
                <select id="qb-size" name="size" data-qb-size></select>
              </div>
              <div class="field">
                <label for="qb-finish">Finish</label>
                <select id="qb-finish" name="finish" data-qb-finish></select>
              </div>
            </div>
            <div class="field">
              <label for="qb-qty">Quantity</label>
              <input id="qb-qty" name="qty" type="number" min="10" step="10" value="100" data-qb-qty />
              <div class="chip-row" data-qb-presets>
                <button type="button" class="chip" data-qty="10">10</button>
                <button type="button" class="chip" data-qty="50">50</button>
                <button type="button" class="chip" data-qty="100">100</button>
                <button type="button" class="chip" data-qty="250">250</button>
                <button type="button" class="chip" data-qty="500">500</button>
                <button type="button" class="chip" data-qty="1000">1,000</button>
              </div>
            </div>
          </form>
          <div class="builder-out" aria-live="polite">
            <span class="label">Your price</span>
            <div class="builder-price" data-qb-total>$0</div>
            <div class="builder-per" data-qb-per></div>
            <div class="builder-save" data-qb-save hidden></div>
            <div class="builder-list">
              <div><span>Format</span><span data-qb-name>—</span></div>
              <div><span>Size</span><span data-qb-size-out>—</span></div>
              <div><span>Finish</span><span data-qb-finish-out>—</span></div>
              <div><span>Unit price</span><span data-qb-unit>—</span></div>
              <div><span>Turnaround</span><span>4 days after proof</span></div>
            </div>
            <div class="builder-cta">
              <button class="btn btn-acid btn-block" type="button" data-qb-add>Add to cart</button>
              <p class="builder-note">Free shipping · free proof · cancel before print</p>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="wholesale" id="wholesale" aria-label="Wholesale and integrations">
      <div class="wrap wholesale-inner">
        <div class="wholesale-copy">
          <p class="kicker">FOR LABELS &amp; CREWS</p>
          <h2 class="display" style="font-size:clamp(1.8rem,4vw,2.8rem); margin-top:.7rem">WHOLESALE &amp; YOUR OWN PRESS RUN.</h2>
          <p class="wholesale-sub">Roll labels, retail sticker packs and tour bundles price at wholesale at volume. Wherever you sell — Shopify, Etsy or WooCommerce — tell the crew your run size and we&rsquo;ll quote it.</p>
        </div>
        <div class="wholesale-actions">
          <div class="wholesale-badges">
            <span class="wholesale-badge">Shopify</span>
            <span class="wholesale-badge">Etsy</span>
            <span class="wholesale-badge">WooCommerce</span>
          </div>
          <a class="btn btn-paper" href="/contact">Email the crew →</a>
        </div>
      </div>
    </section>

    <section class="section" style="background:var(--paper-2); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="faq-grid">
          <div>
            <p class="kicker">Straight answers</p>
            <h2 class="display" style="font-size:clamp(2.2rem,5vw,3.6rem); margin-top:.8rem">QUESTIONS FROM THE CREW</h2>
            <p style="margin-top:1rem; color:var(--ink-soft); max-width:36ch">If it’s not here, the crew answers email in about an hour during business days.</p>
            <a class="btn btn-paper" style="margin-top:1.2rem" href="/help">Full help center</a>
          </div>
          ${faq(FAQ_DATA.slice(0, 6), "home-faq")}
        </div>
      </div>
    </section>
    <section class="newsletter">
      <div class="wrap newsletter-inner">
        <div>
          <h2>GET $10 OFF YOUR FIRST RUN.</h2>
          <p>Drop dates, restocks and one code a month. No spam, no skips.</p>
        </div>
        <form class="news-form-inline" data-newsletter>
          <input type="email" name="email" placeholder="you@studio.com" aria-label="Email address" required />
          <button class="btn btn-ink" type="submit">Claim my $10 off →</button>
          <p class="news-note" data-news-note role="status" style="flex-basis:100%"></p>
        </form>
      </div>
    </section>

    <script type="application/ld+json">${json({ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": FAQ_DATA.slice(0, 6).map((f) => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } })) })}</script>
    <script type="application/json" id="quote-data">${json(builderData)}</script>
    `,
  };
}

// ------------------------------------------------------------------ steps (homepage journey)
// The homepage reads as a four-step customer journey: upload, product, placement, quantity & shipping.
// The homepage reads as a three-step customer journey: product, upload, quantity & shipping.
export function stepsSection() {
  const categories = CATEGORIES.map((c) => ({ ...c, n: PRODUCTS.filter((p) => p.category === c.key && !p.hidden).length }));
  return `
  <section class="steps" id="steps" aria-label="How it works">
    <div class="wrap">
      <div class="steps-head">
        <p class="kicker">How it works</p>
        <h2 class="steps-title">THREE STEPS<br />TO YOUR RUN</h2>
        <p class="steps-sub">Pick your product, upload the file, size the run — about five minutes, end to end.</p>
      </div>
      <ol class="steps-list">
        <li class="step-card">
          <div class="step-num" aria-hidden="true">01</div>
          <div class="step-body">
            <p class="step-tag">Step 1 · Products</p>
            <h2 class="step-title">Choose your product</h2>
            <p class="step-copy">Pick a product type — everything prints on the same press, with the same free proof and free worldwide shipping. Sizes and finishes live on each product page.</p>
            <div class="type-grid">
              ${categories.map((c) => `<a class="type-tile" href="/shop/${c.key}">
                <span class="type-tile-label">${esc(c.label)}</span>
                <span class="type-tile-blurb">${esc(c.blurb)}</span>
                <span class="type-tile-count">${c.n} product${c.n === 1 ? "" : "s"} →</span>
              </a>`).join("")}
            </div>
          </div>
        </li>
        <li class="step-card">
          <div class="step-num" aria-hidden="true">02</div>
          <div class="step-body">
            <p class="step-tag">Step 2 · Upload</p>
            <h2 class="step-title">Upload your design</h2>
            <p class="step-copy">Drop your artwork right on the product page — the live panel there previews it as you upload. What works: <strong>PNG or JPEG at 300 DPI</strong> with a transparent background, and <strong>SVG or PDF vectors</strong></p>
            <div class="chip-row">
              <span class="chip">PNG · 300 DPI</span>
              <span class="chip">JPEG · transparent bg</span>
              <span class="chip">SVG / PDF vector</span>
            </div>
            <a class="btn btn-ink" href="/shop/die-cut-stickers">Upload on a product page →</a>
          </div>
        </li>
        <li class="step-card">
          <div class="step-num" aria-hidden="true">03</div>
          <div class="step-body">
            <p class="step-tag">Step 3 · Quantity & shipping</p>
            <h2 class="step-title">Size the run</h2>
            <p class="step-copy">Pick a quantity and a shipment — everything ships free worldwide, this only changes the calendar, not the price.</p>
            <div class="qtr-block" data-step-qtr>
              <div class="qtr-chips" data-qtr-chips>
                <button type="button" class="chip" aria-pressed="true" data-qty="10">10</button>
                <button type="button" class="chip" aria-pressed="false" data-qty="50">50</button>
                <button type="button" class="chip" aria-pressed="false" data-qty="100">100</button>
                <button type="button" class="chip" aria-pressed="false" data-qty="250">250</button>
                <button type="button" class="chip" aria-pressed="false" data-qty="500">500</button>
              </div>
              <div class="ship-options" data-ship-options>
                <button type="button" class="ship-opt" aria-pressed="true" data-ship="us"><strong>US</strong><span>2–3 days after press</span></button>
                <button type="button" class="ship-opt" aria-pressed="false" data-ship="intl"><strong>International</strong><span>5–12 days</span></button>
                <button type="button" class="ship-opt" aria-pressed="false" data-ship="rush"><strong>Rush</strong><span>Ask us — often possible for a fee</span></button>
              </div>
              <p class="qtr-summary" data-qtr-summary>10 pieces · US · free tracked shipping · arrives in 6–7 days after approval</p>
              <a class="btn btn-ink" href="/shop/die-cut-stickers">Start this run →</a>
            </div>
          </div>
        </li>
      </ol>
    </div>
  </section>`;
}

// ------------------------------------------------------------------ shop
function inventorySection(items) {
  if (!items || !items.length) return "";
  const tiles = items.map((it) => {
    const price = it.minPrice != null ? `from <strong>$${it.minPrice.toFixed(2)}</strong> CAD` : "in stock";
    const inner = `
      ${it.image ? `<img src="${esc(it.image)}" alt="${esc(it.name)}" loading="lazy" width="400" height="400" />` : `<div class="inv-placeholder"><span>${esc(it.name)}</span></div>`}
      <span class="inv-name">${esc(it.name)}</span>
      <span class="inv-price">${price}</span>`;
    return it.slug
      ? `<a class="inv-card" href="/shop/${esc(it.slug)}">${inner}</a>`
      : `<div class="inv-card">${inner}</div>`;
  }).join("");
  return `<section class="inventory" aria-label="All synced products">
    <div class="wrap">
      <div class="ex-head">
        <p class="kicker">In the store</p>
        <h2 class="ex-title">FULL INVENTORY</h2>
        <p class="ex-sub">Every product synced from the Printful store — ${items.length} products, every variant carrying the MAKEMERCH logo. Prices in CAD.</p>
      </div>
      <div class="inv-grid">${tiles}</div>
    </div>
  </section>`;
}

// Synced Printful styles for this product page — display-only honest stock view.
async function stylesSection(slug) {
  let items = [];
  try {
    items = await getInventory();
  } catch {
    return "";
  }
  const matches = (items || []).filter((i) => i.slug === slug);
  if (!matches.length) return "";
  const tiles = matches.map((it) => {
    const price = it.minPrice != null ? `from <strong>$${it.minPrice.toFixed(2)}</strong> CAD` : "in stock";
    const areas = (it.areas && it.areas.length) ? it.areas : [];
    const areaChips = areas.length ? `<span class="tee-area"><span class="tee-area-label">Prints</span>${areas.map((a) => `<span class="tee-area-val">${esc(a.toUpperCase())}</span>`).join("")}</span>` : "";
    const inner = it.image
      ? `<img src="${esc(it.image)}" alt="${esc(it.name)}" loading="lazy" width="400" height="400" />`
      : `<div class="inv-placeholder"><span>${esc(it.name)}</span></div>`;
    return `<div class="inv-card">${inner}<span class="inv-name">${esc(it.name)}</span><span class="inv-price">${price} · ${it.variantCount} variants</span>${areaChips}</div>`;
  }).join("");
  return `<section class="inventory" aria-label="Styles in stock">
    <div class="wrap">
      <div class="ex-head">
        <p class="kicker">In your Printful store</p>
        <h2 class="ex-title">STYLES TO SEE</h2>
        <p class="ex-sub">${matches.length} synced style${matches.length === 1 ? "" : "s"} match this page — names, CAD prices and variant counts straight from the Printful store.</p>
      </div>
      <div class="inv-grid">${tiles}</div>
    </div>
  </section>`;
}

// Print-method filter buckets — honest labels for the method each product prints with.
const METHODS = [
  { key: "vinyl", label: "Vinyl" },
  { key: "apparel", label: "Apparel" },
  { key: "print", label: "Print" },
  { key: "badges", label: "Badges" },
  { key: "packs", label: "Packs" },
];

export async function shop(category, method) {
  const cat = CATEGORIES.find((c) => c.key === category);
  const methodLabel = METHODS.find((m) => m.key === method)?.label;
  const href = (catKey, methodKey) => {
    const q = [];
    if (catKey) q.push(`c=${catKey}`);
    if (methodKey) q.push(`m=${methodKey}`);
    return q.length ? `/shop?${q.join("&")}` : "/shop";
  };
  const list = (category ? PRODUCTS.filter((p) => p.category === category) : PRODUCTS)
    .filter((p) => !p.hidden)
    .filter((p) => !method || p.method === method);
  const inventory = await getInventory();
  return {
    title: cat ? `${cat.label} — MAKEMERCH` : methodLabel ? `${methodLabel} — MAKEMERCH` : "Every format — MAKEMERCH",
    description: cat ? `${cat.label}: ${cat.blurb}` : methodLabel ? `Every format that prints as ${methodLabel.toLowerCase()}.` : "Stickers, apparel, mugs, posters, pins, keychains, cases, labels, magnets and packs for artists.",
    page: "shop",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>${cat ? esc(cat.label) : "Shop"}</span></nav>
      <div class="page-head">
        <span class="tag">${list.length} formats${methodLabel ? ` · ${methodLabel}` : ""}</span>
        <h1 style="margin-top:.7rem">${cat ? esc(cat.label) : methodLabel ? esc(methodLabel.toUpperCase()) : "EVERY FORMAT"}</h1>
        <p>${cat ? esc(cat.blurb) : methodLabel ? `Everything that prints as ${methodLabel.toLowerCase()} — same press, same free proof, same free shipping.` : "Everything prints on the same press, with the same free proof and the same free shipping. Ten-piece minimum on stickers, 250 on roll labels."}</p>
      </div>
      <div class="chip-row" style="margin-bottom:.6rem">
        <span class="chip-label">Category</span>
        <a class="chip" href="${href(null, method)}" ${!category ? 'aria-pressed="true"' : ""} style="text-decoration:none">All</a>
        ${CATEGORIES.map((c) => `<a class="chip" href="${href(c.key, method)}" ${category === c.key ? 'aria-pressed="true"' : ""} style="text-decoration:none">${esc(c.label)}</a>`).join("")}
      </div>
      <div class="chip-row" style="margin-bottom:2rem">
        <span class="chip-label">Print method</span>
        <a class="chip" href="${href(category, null)}" ${!method ? 'aria-pressed="true"' : ""} style="text-decoration:none">All</a>
        ${METHODS.map((m) => `<a class="chip" href="${href(category, m.key)}" ${method === m.key ? 'aria-pressed="true"' : ""} style="text-decoration:none">${esc(m.label)}</a>`).join("")}
      </div>
      <div class="pgrid" style="margin-bottom:4rem">
        ${list.map((p, i) => productCard(p, i)).join("")}
      </div>
    </div>
    ${inventorySection(inventory)}`,
  };
}

// ------------------------------------------------------------------ product
export async function productPage(slug) {
  const p = getProduct(slug);
  if (!p) return null;
  const styles = await stylesSection(p.slug);
  const pub = publicProduct(p);
  const matrix = priceMatrix(p);
  const initial = quote(p, { qty: p.minQty ?? 1 });
  const related = PRODUCTS.filter((x) => x.slug !== p.slug && (x.category === p.category || p.gallery.includes(x.art))).slice(0, 4);
  const isApparel = p.kind === "apparel";
  const isSticker = p.category === "stickers";
  const unitWord = p.unitLabel || (p.category === "stickers" ? "stickers" : "units");

  return {
    title: `${p.name} — MAKEMERCH`,
    description: p.short,
    page: "product",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <a href="/shop">Shop</a> <span>/</span> <a href="/shop?c=${p.category}">${esc(CATEGORIES.find((c) => c.key === p.category)?.label || p.category)}</a> <span>/</span> <span>${esc(p.name)}</span></nav>
    </div>
    <section class="wrap" style="padding-bottom:clamp(2rem,4vw,4rem)">
      <div class="product">
        <div class="product-media">
          <div class="product-stage tilt" data-stage>
            <img src="${mockup(p.slug) || art(p.art)}" alt="${esc(p.name)} with MAKEMERCH logo" data-stage-img />
            <img class="stage-art" data-stage-art hidden alt="Your art on the product" />
            <span class="stage-tag">${mockup(p.slug) ? "Product mock-up" : "Die-cut preview"}</span>
            <span class="stage-size">${isApparel ? "sizes S–2XL · one design" : "actual size: " + esc(p.sizes[0].label)}</span>
          </div>
          <div class="stage-controls" data-stage-controls hidden>
            <label class="stage-ctrl"><span>Size</span><input type="range" min="30" max="200" value="100" data-stage-scale aria-label="Preview size" /></label>
            <label class="stage-ctrl"><span>Rotate</span><input type="range" min="-180" max="180" value="0" data-stage-rotate aria-label="Preview rotation" /></label>
            <button type="button" class="btn btn-paper btn-sm" data-stage-reset>Reset</button>
          </div>
          <p class="stage-note" data-stage-note hidden></p>
          <div class="thumbs" role="group" aria-label="Artwork examples">
            ${p.gallery
              .map(
                (g, i) => `<button class="thumb" data-thumb="${art(g)}" aria-pressed="${i === 0}" aria-label="Design ${i + 1}"><img src="${art(g)}" alt="" /></button>`
              )
              .join("")}
          </div>
          <div class="callout" style="margin-top:.4rem">
            <strong>Upload at checkout.</strong> Vector (AI/EPS/PDF/SVG) or 300 DPI PNG with transparency. We check bleed and cut lines before print.
          </div>
        </div>

        <div class="product-info" data-product-page data-slug="${esc(p.slug)}">
          ${p.badge ? `<span class="tag tag-pink">${esc(p.badge)}</span>` : `<span class="tag">${esc(p.from)}</span>`}
          <h1 style="margin-top:.7rem">${esc(p.name)}</h1>
          <div class="product-rating">${stars(RATINGS.score)} <span>${RATINGS.score} · ${RATINGS.count} reviews</span> <span>·</span> <span>${esc(p.turnaround)}</span></div>
          <p class="product-lede">${esc(p.blurb)}</p>

          <div class="opt-group">
            <div class="opt-label"><h3>1. Size</h3><span class="opt-help" title="Prices scale by printed area. Custom sizes available on request.">How sizes price</span></div>
            <div class="size-chips" data-size-chips>
              ${p.sizes
                .map(
                  (s, i) => `<button class="size-chip" type="button" data-size="${esc(s.key)}" aria-pressed="${i === 0}">${esc(s.label)}</button>`
                )
                .join("")}
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label"><h3>2. Finish</h3><span class="opt-help" title="Finish is applied to the whole run. Holographic and glitter are +22%.">Finish pricing</span></div>
            <div class="finish-chips" data-finish-chips>
              ${(p.finishes || [])
                .map(
                  (f, i) => `<button class="finish-chip" type="button" data-finish="${esc(f.key)}" aria-pressed="${i === 0}">
                    <span class="finish-dot" style="background:${esc(f.swatch)}"></span>${esc(f.label)}
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label"><h3>3. Quantity</h3><span class="opt-help">${isApparel ? "No minimum" : `Minimum ${p.minQty}`}</span></div>
            <div class="matrix-wrap">
              <table class="matrix" data-matrix>
                <caption>Totals in CAD. ${isApparel ? "Sizes S–2XL." : "Every quantity break on one page — pick a cell."}</caption>
                <thead><tr><th scope="col">Qty</th>${matrix.sizes.map((s) => `<th scope="col">${esc(s.label)}</th>`).join("")}</tr></thead>
                <tbody>
                  ${matrix.rows
                    .map(
                      (r) => `<tr><th scope="row">${r.qty.toLocaleString("en-US")}${r.savingsPct > 0 ? `<em>save ${r.savingsPct}%</em>` : ""}</th>
                      ${r.cells
                        .map(
                          (c) => `<td><button type="button" data-size="${esc(c.size)}" data-qty="${r.qty}" aria-pressed="false"><span data-cell-price>${moneyShort(c.total)}</span><small>${moneyShort(Math.round(c.total / r.qty))}/ea</small></button></td>`
                        )
                        .join("")}
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
            <p class="matrix-hint">Swipe the table sideways for larger sizes →</p>
            <div class="qty-custom">
              <input type="number" min="${p.minQty}" max="${p.maxQty}" step="${p.step || 1}" value="${p.minQty}" aria-label="Custom quantity" data-qty-input />
              <button class="btn btn-paper btn-sm" type="button" data-qty-apply>Price it</button>
            </div>
          </div>

          ${artPanel(p)}
          ${isSticker ? designPanel(p.slug) : ""}

          <div class="buy-box">
            <div class="buy-top">
              <div>
                <div class="buy-total" data-buy-total>${money(initial.total)}</div>
                <div class="buy-per"><strong data-buy-per>${money(initial.unit)}</strong> per ${esc(unitWord)}</div>
              </div>
              <div class="buy-save" data-buy-save ${initial.savingsPct ? "" : "hidden"}>Save ${initial.savingsPct}%</div>
            </div>
            <div class="buy-actions">
              <button class="btn btn-primary btn-block btn-lg" type="button" data-add-to-cart>Add to cart</button>
              <a class="btn btn-paper btn-block" href="/samples">Order a $9 sample pack first</a>
            </div>
            <ul class="buy-trust">
              <li>Free human proof in ~4 hours — nothing prints before you approve</li>
              <li>Free worldwide tracked shipping · 4-day production</li>
              <li>Reprint free if our print or cut is off</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
    ${styles}
    <section class="section section-tight" style="background:var(--paper-2); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="two-col">
          <div>
            <p class="kicker">Spec sheet</p>
            <h2 class="display" style="font-size:clamp(1.8rem,4vw,2.8rem); margin:.7rem 0 1.2rem">WHAT YOU’RE ACTUALLY GETTING</h2>
            <dl class="specs">
              ${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
            </dl>
          </div>
          <div>
            <p class="kicker">Why it matters</p>
            <h2 class="display" style="font-size:clamp(1.8rem,4vw,2.8rem); margin:.7rem 0 1.2rem">THE DETAILS</h2>
            <div class="detail-grid" style="grid-template-columns:1fr">
              ${p.details.map(([h, b]) => `<div class="detail"><h4>${esc(h)}</h4><p>${esc(b)}</p></div>`).join("")}
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="section-head"><h2>REVIEWS FOR ${esc(p.name.toUpperCase())}</h2><div class="sh-side">${stars(RATINGS.score)}<p>${RATINGS.score} / 5 · ${RATINGS.count} total reviews · ${RATINGS.wouldOrderAgain}% would order again</p></div></div>
        <div class="rgrid">${REVIEW_DATA.slice(0, 3).map(reviewCard).join("")}</div>
      </div>
    </section>
    <section class="section section-tight" style="border-top:1px solid #e9e5f2">
      <div class="wrap">
        <div class="faq-grid">
          <div><p class="kicker">Before you order</p><h2 class="display" style="font-size:clamp(1.9rem,4vw,2.8rem); margin-top:.7rem">${esc(p.name.toUpperCase())} FAQ</h2></div>
          ${faq(FAQ_DATA.slice(0, 5), "p-faq")}
        </div>
      </div>
    </section>
    <section class="section" style="background:var(--paper-3); border-top:1px solid #e9e5f2">
      <div class="wrap">
        <div class="section-head"><h2>RUNS WITH THIS</h2><div class="sh-side"><a class="link-arrow" href="/shop">All formats →</a></div></div>
        <div class="pgrid">${related.map((r, i) => productCard(r, i)).join("")}</div>
      </div>
    </section>

    <script type="application/json" id="product-data">${json(pub)}</script>
    `,
  };
}

// ------------------------------------------------------------------ cart
export function cart() {
  return {
    title: "Your cart — MAKEMERCH",
    description: "Review your sticker order.",
    page: "cart",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Cart</span></nav>
      <div class="page-head"><h1>YOUR CART</h1><p>Prices are recalculated from the catalog when you check out. Nothing prints until you approve a proof.</p></div>
      <div class="cart-layout" data-cart-page style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <div class="cart-lines" data-cart-lines>
            <div class="empty"><h2>Loading…</h2></div>
          </div>
          <div style="margin-top:1.2rem"><a class="link-arrow" href="/shop">← Keep shopping</a></div>
        </div>
        <aside class="summary" data-cart-summary>
          <h2>Order summary</h2>
          <div class="summary-row"><span>Subtotal</span><span data-sum-subtotal>—</span></div>
          <div class="summary-row discount" data-sum-discount-row hidden><span>Discount</span><span data-sum-discount>—</span></div>
          <div class="summary-row"><span>Shipping</span><span>Free · worldwide</span></div>
          <div class="summary-row total"><span>Total</span><span data-sum-total>—</span></div>
          <form class="promo-form" data-promo-form>
            <input name="promo" placeholder="Promo code" aria-label="Promo code" autocomplete="off" />
            <button class="btn btn-paper btn-sm" type="submit">Apply</button>
          </form>
          <p class="promo-note" data-promo-note role="status"></p>
          <a class="btn btn-primary btn-block btn-lg" href="/checkout" data-checkout-link>Checkout</a>
          <p class="builder-note" style="color:var(--ink-soft)">Stripe or PayPal · free proof after checkout</p>
        </aside>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ checkout
export function checkout({ stripeOn, paypalOn }) {
  const anyLive = stripeOn || paypalOn;
  return {
    title: "Checkout — MAKEMERCH",
    description: "Pay with Stripe or PayPal.",
    page: "checkout",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <a href="/cart">Cart</a> <span>/</span> <span>Checkout</span></nav>
      <div class="page-head"><h1>CHECKOUT</h1><p>Free proof lands in your inbox about 4 hours after you order. Approve it and we print.</p></div>
      <div class="checkout-layout" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <form class="form-card" data-checkout-form novalidate>
          ${anyLive ? "" : `<div class="demo-banner"><strong>DEMO MODE</strong><span>No payment keys in <code>.env</code> yet — orders are recorded and the confirmation page explains what to add. Drop in <code>STRIPE_SECRET_KEY</code> and/or <code>PAYPAL_CLIENT_ID</code> + <code>PAYPAL_SECRET</code> to take real money.</span></div>`}
          <h2>1. Who’s it for</h2>
          <p class="fc-sub">We use this for the proof and the shipping label. No account needed.</p>
          <div class="field-row">
            <div class="field"><label for="co-first">First name</label><input id="co-first" name="firstName" autocomplete="given-name" required /></div>
            <div class="field"><label for="co-last">Last name</label><input id="co-last" name="lastName" autocomplete="family-name" required /></div>
          </div>
          <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" required placeholder="you@studio.com" /></div>
          <div class="field"><label for="co-phone">Phone (optional)</label><input id="co-phone" name="phone" autocomplete="tel" /></div>

          <h2 style="margin-top:1.6rem">2. Where it ships</h2>
          <p class="fc-sub">Free tracked shipping worldwide. We’ll email tracking when it leaves the press.</p>
          <div class="field"><label for="co-address1">Address</label><input id="co-address1" name="address1" autocomplete="address-line1" required /></div>
          <div class="field"><label for="co-address2">Apt, unit, studio (optional)</label><input id="co-address2" name="address2" autocomplete="address-line2" /></div>
          <div class="field-row">
            <div class="field"><label for="co-city">City</label><input id="co-city" name="city" autocomplete="address-level2" required /></div>
            <div class="field"><label for="co-state">State / region</label><input id="co-state" name="state" autocomplete="address-level1" required /></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="co-zip">ZIP / postal</label><input id="co-zip" name="zip" autocomplete="postal-code" required /></div>
            <div class="field"><label for="co-country">Country</label>
              <select id="co-country" name="country" autocomplete="country">
                ${["US", "CA", "GB", "AU", "DE", "FR", "JP", "NL", "SE", "BR", "MX"].map((c) => `<option value="${c}">${c}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field"><label for="co-notes">Notes for the print crew (optional)</label><textarea id="co-notes" name="notes" rows="2" placeholder="PMS color, white ink, ship after the 12th…"></textarea></div>
          <div class="field">
            <label for="co-art">Artwork (optional — you can also email it later)</label>
            <input id="co-art" name="artwork" type="file" accept=".ai,.eps,.pdf,.svg,.png,.tif,.tiff,.jpg,.jpeg,.zip" data-art-input />
            <span class="field-hint">Vector or 300 DPI PNG · up to 8 MB. A human checks it and proofs it before print.</span>
            <span class="field-hint" data-art-status></span>
          </div>

          <h2 style="margin-top:1.6rem">3. How you’re paying</h2>
          <p class="fc-sub">Card payments run through Stripe. PayPal runs through PayPal.</p>
          <div class="pay-methods" data-pay-methods>
            <label class="pay-method" data-active="${stripeOn ? "true" : "false"}">
              <input type="radio" name="method" value="stripe" ${stripeOn || !paypalOn ? "checked" : ""} />
              <span><strong>Card</strong><span>Visa, Mastercard, Amex, Apple Pay · Stripe</span></span>
              <span class="pm-mark">STRIPE</span>
            </label>
            <label class="pay-method">
              <input type="radio" name="method" value="paypal" ${!stripeOn && paypalOn ? "checked" : ""} />
              <span><strong>PayPal</strong><span>Pay with your balance or a linked account · PayPal</span></span>
              <span class="pm-mark">PayPal</span>
            </label>
          </div>
          <div class="card-brands" aria-label="Accepted cards">
            <span class="brand-chip brand-visa">VISA</span>
            <span class="brand-chip brand-mc">Mastercard</span>
            <span class="brand-chip brand-amex">Amex</span>
            <span class="brand-chip brand-apple">Apple Pay</span>
          </div>
          <div class="secure-note" role="note">
            <svg class="secure-lock" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zm-8-3a2 2 0 0 1 4 0v3h-4V7z"/></svg>
            <span><strong>Secure checkout.</strong> We never see your card number — payments are processed by Stripe or PayPal.</span>
          </div>
          <p class="pay-note">By ordering you agree to the reprint policy: if our print or cut is wrong we reprint free; if the file was wrong we reprint at cost. Nothing prints before you approve the proof.</p>
          <p class="promo-note" data-checkout-error role="alert" style="margin-top:.6rem"></p>
        </form>

        <aside class="summary" data-checkout-summary>
          <h2>Your order</h2>
          <div data-mini-lines style="margin-bottom:.6rem"></div>
          <form class="promo-form" data-co-promo-form>
            <input name="promo" placeholder="Promo code" aria-label="Promo code" autocomplete="off" />
            <button class="btn btn-paper btn-sm" type="submit">Apply</button>
          </form>
          <p class="promo-note" data-co-promo-note role="status"></p>
          <div class="summary-row"><span>Subtotal</span><span data-sum-subtotal>—</span></div>
          <div class="summary-row discount" data-sum-discount-row hidden><span>Discount</span><span data-sum-discount>—</span></div>
          <div class="summary-row"><span>Shipping</span><span>Free</span></div>
          <div class="summary-row total"><span>Total</span><span data-sum-total>—</span></div>
          <button class="btn btn-primary btn-block btn-lg" type="button" data-place-order style="margin-top:.8rem">Place order</button>
          <p class="builder-note" style="color:var(--ink-soft); text-align:center">You’ll approve a proof before anything prints.</p>
        </aside>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ order
export function orderPage(order, { justPaid = false, demo = false } = {}) {
  const items = order.items || [];
  return {
    title: `Order ${order.id} — MAKEMERCH`,
    description: "Order confirmation.",
    page: "order",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Order ${esc(order.id)}</span></nav>
      <div class="order-hero">
        <span class="order-stamp">${order.status === "paid" || justPaid ? "Order locked" : "Order received"}</span>
        <h1>${justPaid || order.status === "paid" ? "THAT’S ON THE PRESS." : "WE GOT IT."}</h1>
        <p style="max-width:56ch; color:var(--ink-soft)">Order <strong>${esc(order.id)}</strong> is in the queue. A print tech is checking your artwork now — your proof lands at <strong>${esc(order.email || "your inbox")}</strong> in about 4 hours.</p>
      </div>
      <div class="order-grid" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div class="order-card">
          <h2>What you ordered</h2>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Total</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (i) => `<tr><td>${esc(i.name)}<br><small style="color:var(--ink-soft)">${esc(i.sizeLabel)}${i.finishLabel ? ` · ${esc(i.finishLabel)}` : ""}</small></td><td>${i.qty.toLocaleString("en-US")}</td><td>${money(i.total)}</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
          <div class="summary-row" style="margin-top:.8rem"><span>Subtotal</span><span>${money(order.subtotal || 0)}</span></div>
          ${order.discount ? `<div class="summary-row discount"><span>Discount ${esc(order.promoCode || "")}</span><span>−${money(order.discount)}</span></div>` : ""}
          <div class="summary-row"><span>Shipping</span><span>Free</span></div>
          <div class="summary-row total"><span>Total</span><span>${money(order.total || 0)}</span></div>
          ${demo ? `<p class="builder-note" style="color:var(--ink-soft); margin-top:.7rem">Demo order — no card was charged. Add Stripe or PayPal keys to take live payments.</p>` : ""}
        </div>
        <div>
          <div class="order-card" style="margin-bottom:1rem">
            <h2>What happens next</h2>
            ${order.artwork ? `<p class="builder-note" style="color:var(--green); margin-bottom:.6rem">Artwork on file: <strong>${esc(order.artwork.name)}</strong> (${Math.max(1, Math.round((order.artwork.size || 0) / 1024))} KB)</p>` : ""}
            <div class="next-steps">
              <div class="next-step"><span class="ns-n">1</span><div><strong>Human proof</strong><span>We check bleed, cut line, color and spelling, then email you a proof.</span></div></div>
              <div class="next-step"><span class="ns-n">2</span><div><strong>You approve</strong><span>Request changes until it’s right. Nothing prints until you say go.</span></div></div>
              <div class="next-step"><span class="ns-n">3</span><div><strong>Press & cut</strong><span>Four business days on the press after approval.</span></div></div>
              <div class="next-step"><span class="ns-n">4</span><div><strong>Free tracked shipping</strong><span>Tracking goes to ${esc(order.email || "your email")} the day it ships.</span></div></div>
            </div>
          </div>
          <div class="order-card">
            <h2>Shipping to</h2>
            <p style="font-size:.85rem; color:var(--ink-soft)">
              ${esc([order.customer?.firstName, order.customer?.lastName].filter(Boolean).join(" "))}<br>
              ${esc(order.customer?.address1 || "")}${order.customer?.address2 ? `, ${esc(order.customer.address2)}` : ""}<br>
              ${esc([order.customer?.city, order.customer?.state, order.customer?.zip].filter(Boolean).join(", "))}<br>
              ${esc(order.customer?.country || "")}
            </p>
            <div style="margin-top:1rem"><a class="link-arrow" href="/track?order=${esc(order.id)}">Track this order →</a></div>
          </div>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ help
export function help() {
  return {
    title: "Help center — MAKEMERCH",
    description: "Shipping, files, reprints, terms and answers about custom sticker orders.",
    page: "help",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Help</span></nav>
      <div class="page-head"><h1>HELP CENTER</h1><p>Straight answers. If yours isn’t here, email <a href="mailto:crew@makemerch.ca" style="text-decoration:underline">crew@makemerch.ca</a> — a human answers in about an hour on business days.</p></div>
      <div class="faq-grid" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <p class="kicker">FAQ</p>
          <h2 class="display" style="font-size:clamp(1.9rem,4vw,2.8rem); margin:.7rem 0 1rem">EVERYTHING WE GET ASKED</h2>
          <div class="callout">Fastest answer: <strong>free proofs in 4 hours</strong>, <strong>10-piece minimum</strong>, <strong>free worldwide shipping</strong>, <strong>4-day production</strong> after approval.</div>
          <div style="margin-top:1.2rem"><a class="btn btn-paper" href="/track">Track an order</a></div>
        </div>
        <div>
          ${faq(FAQ_DATA, "help-faq")}
        </div>
      </div>

      <section class="section-tight" id="shipping" style="border-top:1px solid #e9e5f2">
        <div class="two-col">
          <div class="prose">
            <h2 style="margin-top:0">SHIPPING</h2>
            <p>Free tracked shipping worldwide on every order, no minimum spend. Production is four business days after you approve the proof. US orders usually land 2–3 days after shipping; international 5–12 days depending on customs.</p>
            <p>We ship from the US. Duties and VAT are the customer’s responsibility on international orders; we declare accurately and mark packages as printed goods.</p>
            <h3>RUSH</h3>
            <p>Need it faster? Note the date in the order notes or email the crew. Rush production is often possible for a fee and always confirmed before we charge it.</p>
          </div>
          <div class="prose" id="returns">
            <h2 style="margin-top:0">REPRINTS & RETURNS</h2>
            <p>Custom print isn’t returnable in the usual sense — it’s made for you. So we handle it this way:</p>
            <ul>
              <li><strong>Our mistake</strong> (print, cut, color outside tolerance, wrong quantity): free reprint and free shipping. Send a photo within 30 days.</li>
              <li><strong>Artwork mistake</strong> (typo, low resolution, wrong file): reprint at cost, and we tell you exactly what to fix.</li>
              <li><strong>Damaged in transit</strong>: photo of the box and the goods, free replacement.</li>
              <li><strong>Samples and stock packs</strong>: returnable unused within 14 days.</li>
            </ul>
            <h3 id="terms">TERMS</h3>
            <p>You confirm you own or have rights to the artwork you upload. We keep your files and proof on record so reorders skip setup. Prices are in CAD and exclude duties. Nothing prints before proof approval — that approval is the acceptance of the job.</p>
            <h3 id="privacy">PRIVACY</h3>
            <p>We store your name, email, shipping address and order history to fulfil orders. Card details never touch our server — Stripe handles them; PayPal handles PayPal payments. We don’t sell your data. Unsubscribe from the list any time.</p>
          </div>
        </div>
      </section>

      <section class="section-tight" id="files" style="border-top:1px solid #e9e5f2">
        <div class="two-col">
          <div class="prose">
            <h2 style="margin-top:0">FILES</h2>
            <p>Send artwork as PNG, JPG, or PDF with transparent backgrounds. Use 300 dpi at print size — that is the standard we actually check proof against.</p>
            <p>Scale art to the final print size, add a little bleed, and name files in the order they should print. If unsure, send it to the crew — proof fixes are free.</p>
          </div>
          <div class="prose">
            <h2 style="margin-top:0">WHAT WE NEED</h2>
            <ul>
              <li><strong>PNG/JPG/PDF</strong>, 300 dpi at print size</li>
              <li><strong>Transparent background</strong> for stickers and foil</li>
              <li><strong>Bleed</strong> — artwork to the very edge</li>
              <li><strong>Proof approval</strong> before anything prints</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="section-tight" id="reviews" style="border-top:1px solid #e9e5f2">
        <div class="section-head"><h2>REVIEWS</h2><div class="sh-side">${stars(RATINGS.score)}<p>${RATINGS.score} / 5 from ${RATINGS.count} orders. ${RATINGS.wouldOrderAgain}% would order again.</p></div></div>
        <div class="rgrid">${REVIEW_DATA.map(reviewCard).join("")}</div>
      </section>
    </div>`,
  };
}

// ------------------------------------------------------------------ track
export function track(order, error) {
  return {
    title: "Track an order — MAKEMERCH",
    description: "Look up a MAKEMERCH order by number.",
    page: "track",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Track</span></nav>
      <div class="page-head"><h1>TRACK AN ORDER</h1><p>Order numbers start with <strong>SZ-</strong> and are in your confirmation email. No account needed.</p></div>
      <form class="track-form" method="get" action="/track" style="margin-bottom:2rem">
        <input name="order" placeholder="SZ-20260101-AB12" value="${esc(order?.id || "")}" required />
        <button class="btn btn-primary" type="submit">Look it up</button>
      </form>
      ${error ? `<p class="promo-note err" style="color:var(--red); margin-bottom:1rem">${esc(error)}</p>` : ""}
      ${
        order
          ? `<div class="order-grid" style="padding-bottom:4rem">
              <div class="order-card">
                <h2>Order ${esc(order.id)}</h2>
                <div class="summary-row"><span>Placed</span><span>${esc(new Date(order.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }))}</span></div>
                <div class="summary-row"><span>Status</span><span>${esc(order.status || "pending")}</span></div>
                <div class="summary-row"><span>Items</span><span>${(order.items || []).length}</span></div>
                <div class="summary-row total"><span>Total</span><span>${money(order.total || 0)}</span></div>
                <div style="margin-top:1rem"><a class="link-arrow" href="/order/${esc(order.id)}">Open full order →</a></div>
              </div>
              <div class="order-card">
                <h2>Progress</h2>
                <div class="next-steps">
                  <div class="next-step"><span class="ns-n">1</span><div><strong>Proof</strong><span>${order.status === "paid" ? "In review by a print tech" : "Waiting on payment"}</span></div></div>
                  <div class="next-step"><span class="ns-n">2</span><div><strong>Approval</strong><span>You approve by email</span></div></div>
                  <div class="next-step"><span class="ns-n">3</span><div><strong>Press</strong><span>4 business days</span></div></div>
                  <div class="next-step"><span class="ns-n">4</span><div><strong>Ship</strong><span>Free, tracked worldwide</span></div></div>
                </div>
              </div>
            </div>`
          : ""
      }
    </div>`,
  };
}

// ------------------------------------------------------------------ samples
export function samples() {
  const p = getProduct("sample-pack");
  return {
    title: "Sample pack — MAKEMERCH",
    description: "Ten real stickers, $9 shipped, credited back on your first custom order.",
    page: "samples",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Samples</span></nav>
      <div class="two-col" style="padding-block:clamp(1.5rem,4vw,3rem)">
        <div>
          <span class="tag">$9 · credited back</span>
          <h1 class="display" style="font-size:clamp(2.6rem,7vw,4.6rem); margin:.8rem 0 1rem">FEEL THE VINYL<br>BEFORE YOU<br>PRESS 1,000.</h1>
          <p style="font-size:1rem; color:var(--ink-2); max-width:44ch">Ten production stickers from our archive — the same 3.2 mil vinyl, the same laminate, the same cut. Nine bucks shipped, and the nine comes off your first custom order. So it’s free if you come back.</p>
          <ul style="display:grid; gap:.5rem; margin:1.4rem 0; font-weight:600">
            <li>✶ 10 assorted 3" stickers, production quality</li>
            <li>✶ $9 shipped worldwide, ships next day</li>
            <li>✶ $9 credit code on your receipt</li>
            <li>✶ Limit 5 packs per order</li>
          </ul>
          <button class="btn btn-primary btn-lg" type="button" data-sample-add data-slug="sample-pack">Add sample pack — $9</button>
          <p class="builder-note" style="color:var(--ink-soft); margin-top:.7rem">No proof needed — it’s our art, not yours.</p>
        </div>
        <div style="position:relative">
          <div class="product-stage tilt" style="box-shadow:0 12px 28px -16px rgba(23, 18, 39, 0.3)">
            <img src="${art("peel")}" alt="Sample pack stickers" />
            <span class="stage-tag">Ships next day</span>
            <span class="stage-size">9 designs, 1 extra</span>
          </div>
          <div class="thumbs" style="margin-top:.8rem">
            ${["peel", "fresh", "badge", "crown"].map((g, i) => `<div class="thumb" aria-hidden="true" style="${i === 0 ? "background:var(--acid)" : ""}"><img src="${art(g)}" alt="" /></div>`).join("")}
          </div>
        </div>
      </div>
      <div class="section-tight" style="border-top:1px solid #e9e5f2; padding-bottom:3rem">
        <div class="section-head"><h2>WHAT’S IN THE PACK</h2><div class="sh-side"><p>Designs rotate with whatever’s on press. You get the real thing, not a swatch book.</p></div></div>
        <div class="pgrid">
          ${["peel", "boombox", "chain", "crown", "45-rpm", "boom-bap", "advisory", "fresh"].map((g, i) => `<div class="pcard" style="--tilt:${i % 4}deg"><div class="pcard-art"><img src="${art(g)}" alt="" /></div><div class="pcard-body"><h3>Archive design</h3><p>3" die cut · matte laminate · 3.2 mil vinyl</p><div class="pcard-foot"><span class="pcard-price">In the pack</span></div></div></div>`).join("")}
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ crew pass
export function crewPass() {
  return {
    title: "Crew Pass — MAKEMERCH",
    description: "$9 for 30 days of 20% off every run, priority proofs and a free color reprint.",
    page: "crew-pass",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Crew Pass</span></nav>
      <div class="page-head"><span class="tag">30 days · one-time</span><h1 style="margin-top:.7rem">THE CREW PASS</h1><p>Nine dollars. Twenty percent off every order for thirty days. Built for artists in the middle of a rollout who need five formats before the drop date.</p></div>
      <div class="two-col" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div class="prose">
          <h2 style="margin-top:0">WHAT YOU GET</h2>
          <ul>
            <li><strong>20% off every order</strong> for 30 days, unlimited, all formats.</li>
            <li><strong>Priority proofs</strong> — 2 hour target instead of 4.</li>
            <li><strong>Free color reprint</strong> on your first run if it misses the proof.</li>
            <li><strong>Rollout quoting</strong> — send the whole release, get one price.</li>
            <li><strong>Early access</strong> to monthly archive drops.</li>
          </ul>
          <h3>HOW IT WORKS</h3>
          <p>Buy the pass once. Your code is <strong>PRO20</strong> and it applies automatically at checkout for 30 days from purchase. It stacks with quantity breaks, not with other promo codes. The pass is a one-time charge, not a subscription — nothing renews.</p>
          <div class="callout">If you order more than $45 in a month, the pass has already paid for itself.</div>
        </div>
        <div class="order-card" style="box-shadow:0 12px 28px -16px rgba(23, 18, 39, 0.3)">
          <span class="tag">Crew pass</span>
          <div class="buy-total" style="margin:1rem 0 .3rem">$9.00</div>
          <p style="font-size:.8rem; color:var(--ink-soft); margin-bottom:1rem">One-time · 30 days · code PRO20</p>
          <ul class="buy-trust" style="border-top:1px solid #e9e5f2; padding-top:1rem; margin-bottom:1rem">
            <li>20% off unlimited orders</li>
            <li>Priority 2-hour proofs</li>
            <li>Free color reprint on run one</li>
            <li>Nothing auto-renews</li>
          </ul>
          <button class="btn btn-primary btn-block btn-lg" type="button" data-sample-add data-slug="crew-pass">Add the pass — $9</button>
          <p class="builder-note" style="color:var(--ink-soft); text-align:center">Applies at checkout as code PRO20.</p>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ contact
export function contact() {
  return {
    title: "Contact — MAKEMERCH",
    description: "Email the print crew.",
    page: "contact",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Contact</span></nav>
      <div class="page-head"><h1>TALK TO THE CREW</h1><p>Real people, business days, about an hour to answer. No ticket numbers, no phone tree.</p></div>
      <div class="two-col" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <div class="order-card"><h2>Orders & proofs</h2><p style="font-size:.88rem; color:var(--ink-soft)">Proofs, reorders, file checks, shipping dates.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:orders@makemerch.ca">orders@makemerch.ca</a></p></div>
          <div class="order-card" style="margin-top:1rem"><h2>Labels, crews & wholesale</h2><p style="font-size:.88rem; color:var(--ink-soft)">Roll labels, rollout quotes, 5,000+ piece runs.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:crew@makemerch.ca">crew@makemerch.ca</a></p></div>
          <div class="order-card" style="margin-top:1rem"><h2>Art files</h2><p style="font-size:.88rem; color:var(--ink-soft)">Send a Drive or Dropbox link if the file is over 25 MB.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:art@makemerch.ca">art@makemerch.ca</a></p></div>
        </div>
        <div class="form-card">
          <h2>Send a message</h2>
          <p class="fc-sub">Goes to the same inbox. Include your order number if you have one.</p>
          <form data-contact-form>
            <div class="field"><label for="ct-name">Name</label><input id="ct-name" name="name" required /></div>
            <div class="field"><label for="ct-email">Email</label><input id="ct-email" name="email" type="email" required /></div>
            <div class="field"><label for="ct-msg">Message</label><textarea id="ct-msg" name="message" rows="5" required></textarea></div>
            <button class="btn btn-primary btn-block" type="submit">Send it</button>
            <p class="promo-note" data-contact-note role="status" style="margin-top:.6rem"></p>
          </form>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ design studio
// The RushOrderTees-style wizard: pick a product, design it, size the run, review.
// ?p=&s=&f=&q= deep-links the product; the design itself (text/font/color/art) lives
// in localStorage. One page, three steps, the same design system as the rest of the site.
const DESIGN_FEATURED = ["die-cut-stickers", "tour-tees", "hoodies", "mugs"];

function studioCompare(inches) {
  const n = Math.round(inches);
  if (n <= 2) return "smaller than a credit card";
  if (n === 3) return "about the size of a credit card";
  if (n === 4) return "a little bigger than a credit card";
  if (n === 5) return "bigger than a credit card";
  return "about the size of a CD";
}

function studioStage(p, isSticker, state) {
  if (isSticker) {
    const size = p.sizes.find((s) => s.key === state.size) || p.sizes[0];
    return `<div class="studio-stage-inner">
      <div class="studio-sticker" data-studio-sticker style="--sticker-ink:${DESIGN_COLORS[0].hex}">
        <span class="studio-sticker-text" data-studio-text data-placeholder="1" style="font-family:'Anton',sans-serif">YOUR TEXT</span>
        <img class="studio-sticker-img" data-studio-image alt="Your art on the sticker" hidden />
      </div>
      <p class="studio-sticker-note" data-studio-sticker-note>Your sticker is ${esc(size.label)} — ${studioCompare(size.w || 4)}.</p>
    </div>`;
  }
  return `<div class="studio-stage-inner">
    <img class="studio-mockup" data-studio-mockup src="${mockup(p.slug) || art(p.art)}" alt="${esc(p.name)} with the MAKEMERCH logo" />
    <img class="studio-stage-art" data-studio-stage-art alt="Your art on the ${esc(p.name)}" hidden />
    <span class="studio-tag" data-studio-tag>Product mock-up</span>
  </div>
  <div class="studio-stage-controls" data-studio-controls hidden>
    <label class="stage-ctrl"><span>Size</span><input type="range" min="30" max="200" value="100" data-studio-scale aria-label="Preview size" /></label>
    <label class="stage-ctrl"><span>Rotate</span><input type="range" min="-180" max="180" value="0" data-studio-rotate aria-label="Preview rotation" /></label>
    <button type="button" class="btn btn-paper btn-sm" data-studio-reset>Reset</button>
  </div>`;
}

function studioStepBody(p, isSticker, step, state) {
  if (step === 1) {
    if (isSticker) {
      return `<div class="studio-panel-step" data-studio-step-body="1">
        <div class="studio-field">
          <label class="studio-label" for="studio-text">Text</label>
          <input class="studio-input" id="studio-text" data-studio-text-input type="text" maxlength="30" value="" placeholder="YOUR TEXT" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-font-search">Font <span class="studio-count" data-studio-font-count>${DESIGN_FONTS.length}</span></label>
          <input class="studio-input" data-studio-font-search id="studio-font-search" type="search" placeholder="Search fonts…" autocomplete="off" />
          <select class="studio-select" data-studio-font id="studio-font">${DESIGN_FONTS.map((f, i) => `<option value="${esc(f.family)}"${i === 0 ? " selected" : ""} style="font-family:'${cssFontFamily(f.family)}'">${esc(f.label)}</option>`).join("")}</select>
        </div>
        <div class="studio-field">
          <span class="studio-label">Color</span>
          <div class="studio-swatches" data-studio-swatches>${DESIGN_COLORS.map((c, i) => `<button type="button" class="studio-swatch" data-color="${c.hex}" style="--sw:${c.hex}" aria-label="${esc(c.name)}" aria-pressed="${i === 0}"></button>`).join("")}</div>
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-image">Image <span class="studio-hint">optional</span></label>
          <input type="file" id="studio-image" data-studio-image accept="image/png,image/jpeg,image/webp,image/svg+xml" />
          <span class="studio-note" data-studio-image-name>PNG or SVG under 1.5 MB. Leave empty to print text only.</span>
        </div>
        <p class="studio-run-note">Every sticker in this run prints this design — change it and the whole run updates.</p>
      </div>`;
    }
    return `<div class="studio-panel-step" data-studio-step-body="1">
      <p class="studio-step-hint">Upload your art — we render it on a real garment photo instantly.</p>
      <label class="art-drop studio-art-drop">
        <input type="file" data-studio-art-input accept="image/png,image/jpeg,image/webp" />
        <span class="art-note" data-studio-art-note>Choose a PNG, JPEG or WebP, up to 5 MB</span>
      </label>
      <div class="art-status" data-studio-art-status hidden><span class="art-spinner"></span><span data-studio-art-status-text>Generating your mockup…</span></div>
      <p class="art-error" data-studio-art-error hidden></p>
      <p class="studio-note">Hit Next when the mockup lands — the proof comes by email after you order.</p>
    </div>`;
  }
  if (step === 2) {
    const sizeBtn = (s, i) => `<button class="size-chip" type="button" data-studio-size="${esc(s.key)}" aria-pressed="${s.key === state.size}">${esc(s.label)}</button>`;
    const finishBtn = (f, i) => `<button class="finish-chip" type="button" data-studio-finish="${esc(f.key)}" style="--sw:${esc(f.swatch)}" aria-pressed="${f.key === state.finish}"><span class="finish-dot" style="background:${esc(f.swatch)}"></span>${esc(f.label)}</button>`;
    const tiers = [...p.tiers].sort((a, b) => a[0] - b[0]);
    return `<div class="studio-panel-step" data-studio-step-body="2" hidden>
      <div class="studio-field">
        <span class="studio-label">Size</span>
        <div class="size-chips" data-studio-size-chips>${p.sizes.map((s, i) => sizeBtn(s, i)).join("")}</div>
      </div>
      <div class="studio-field">
        <span class="studio-label">Finish</span>
        <div class="finish-chips" data-studio-finish-chips>${(p.finishes || []).map((f, i) => finishBtn(f, i)).join("")}</div>
      </div>
      <div class="studio-field">
        <span class="studio-label">Quantity</span>
        <div class="studio-ladder" data-studio-ladder>${tiers.map(([q]) => {
          const qz = quote(p, { sizeKey: state.size, finishKey: state.finish, qty: q });
          return `<button type="button" class="studio-ladder-row" data-studio-qty="${q}" aria-pressed="${q === state.qty}">
            <span class="studio-ladder-qty">${q.toLocaleString("en-US")}${q === state.qty ? " · current" : ""}</span>
            <strong class="studio-ladder-total">${moneyShort(qz.total)}</strong>
            <small class="studio-ladder-per">${moneyShort(Math.round(qz.total / q))}/ea</small>
          </button>`;
        }).join("")}</div>
        <div class="studio-qty-custom">
          <input type="number" data-studio-qty-input min="${p.minQty}" max="${p.maxQty}" step="${p.step || 1}" value="${state.qty}" aria-label="Custom quantity" />
          <button class="btn btn-paper btn-sm" type="button" data-studio-qty-apply>Price it</button>
        </div>
      </div>
    </div>`;
  }
  const size = p.sizes.find((s) => s.key === state.size) || p.sizes[0];
  const finish = (p.finishes || []).find((f) => f.key === state.finish) || p.finishes?.[0] || null;
  const q = quote(p, { sizeKey: state.size, finishKey: state.finish, qty: state.qty });
  const designText = isSticker ? "Untitled design" : "Your art";
  return `<div class="studio-panel-step" data-studio-step-body="3" hidden>
    <ul class="studio-review" data-studio-review>
      <li><span>Product</span><strong data-studio-review-product>${esc(p.name)}</strong></li>
      <li><span>Size</span><strong data-studio-review-size>${esc(size.label)}</strong></li>
      <li><span>Finish</span><strong data-studio-review-finish>${esc(finish?.label || "—")}</strong></li>
      <li><span>Design</span><strong data-studio-review-design>${esc(designText)}</strong></li>
      <li><span>Quantity</span><strong data-studio-review-qty>${q.qty}</strong></li>
      <li><span>Unit</span><strong data-studio-review-unit>${money(Math.round(q.total / q.qty))}</strong></li>
      <li class="is-total"><span>Total</span><strong data-studio-review-total>${money(q.total)}</strong></li>
    </ul>
    <p class="studio-review-note">Your price includes free worldwide shipping · free human proof in ~4 hours · 100% satisfaction guarantee.</p>
    <button class="btn btn-primary btn-block" type="button" data-studio-add>Add to cart</button>
    <a class="studio-back" href="#" data-studio-back>← Back to design</a>
  </div>`;
}

export function design(searchParams) {
  const initialSlug = searchParams?.get("p") || DESIGN_FEATURED[0];
  const p = getProduct(initialSlug) || getProduct(DESIGN_FEATURED[0]);
  const isSticker = p.category === "stickers";
  const sizeKey = p.sizes.some((s) => s.key === searchParams?.get("s")) ? searchParams.get("s") : p.sizes[0].key;
  const finishKey = p.finishes?.some((f) => f.key === searchParams?.get("f")) ? searchParams.get("f") : p.finishes?.[0]?.key || null;
  const qty = Number(searchParams?.get("q")) || p.minQty || 1;
  const pub = publicProduct(p);
  const quote0 = quote(p, { sizeKey, finishKey, qty });
  const steps = ["DESIGN", "QUANTITY", "REVIEW"];
  const featured = DESIGN_FEATURED.map((s) => ({ pub: publicProduct(getProduct(s)), raw: getProduct(s) }));

  return {
    title: "Design — MAKEMERCH",
    description: "Design custom stickers, tees, hoodies and mugs — no minimums, free human proofs in 4 hours, free worldwide shipping.",
    page: "design",
    body: `
    <section class="studio" data-studio aria-label="Design studio">
      <div class="studio-head">
        <a class="studio-brand" href="/" aria-label="MAKEMERCH home">✶ MAKEMERCH</a>
        <ol class="studio-steps" data-studio-steps aria-label="Design progress">
          ${steps.map((s, i) => `<li class="${i === 0 ? "is-active" : ""}" data-studio-step="${i + 1}"><span>${i + 1}</span>${s}</li>`).join("")}
        </ol>
        <div class="studio-head-actions">
          <button class="btn btn-paper btn-sm" type="button" data-studio-save>Save</button>
          <button class="btn btn-acid btn-sm" type="button" data-studio-next>Next →</button>
        </div>
      </div>
      <div class="studio-body">
        <aside class="studio-rail" aria-label="Design tools">
          <button class="studio-tool is-on" type="button" data-studio-tool="products">Products</button>
          ${isSticker ? `<button class="studio-tool" type="button" data-studio-tool="text">Text</button>` : ""}
          <button class="studio-tool" type="button" data-studio-tool="upload">Art</button>
          <button class="studio-tool" type="button" data-studio-tool="color">Color</button>
          ${isSticker ? `<button class="studio-tool" type="button" data-studio-tool="font">Font</button>` : ""}
          <button class="studio-tool" type="button" data-studio-tool="qty">Quantity</button>
          <button class="studio-tool" type="button" data-studio-tool="review">Review</button>
        </aside>
        <div class="studio-stage" data-studio-stage>${studioStage(p, isSticker, { size: sizeKey, finish: finishKey, qty, isSticker })}</div>
        <aside class="studio-panel" data-studio-panel>
          <div class="studio-panel-head">
            <p class="studio-panel-kicker" data-studio-step-label>STEP 1 OF 3 · DESIGN</p>
            <h1 class="studio-panel-title" data-studio-panel-title>${esc(p.name)}</h1>
            <p class="studio-panel-sub" data-studio-panel-sub>${isSticker ? "Every sticker in this run prints your design." : "Upload your art — we render it on the garment."}</p>
          </div>
          ${studioStepBody(p, isSticker, 1, { size: sizeKey, finish: finishKey, qty, isSticker })}
          ${studioStepBody(p, isSticker, 2, { size: sizeKey, finish: finishKey, qty, isSticker })}
          ${studioStepBody(p, isSticker, 3, { size: sizeKey, finish: finishKey, qty, isSticker })}
          <div class="studio-panel-foot" data-studio-foot>
            <div class="studio-price">
              <span class="studio-price-label">Your total</span>
              <strong class="studio-price-total" data-studio-total>${money(quote0.total)}</strong>
              <span class="studio-price-per" data-studio-per>${money(quote0.unit)}/ea</span>
            </div>
            <span class="studio-save-badge" data-studio-save-pct ${quote0.savingsPct > 0 ? "" : "hidden"}>Save ${quote0.savingsPct}%</span>
          </div>
        </aside>
      </div>
      <div class="studio-popover" data-studio-popover hidden>
        <div class="studio-popover-inner">
          <p class="kicker">PICK YOUR PRODUCT</p>
          <div class="studio-popover-grid">
            ${featured.map(({ pub, raw }) => `<button class="studio-prod-card" type="button" data-studio-product="${esc(pub.slug)}" aria-pressed="${raw.slug === p.slug}">
              <span class="studio-prod-art"><img src="${mockup(raw.slug) || art(raw.art)}" alt="" loading="lazy" /></span>
              <span class="studio-prod-name">${esc(pub.name)}</span>
              <span class="studio-prod-price">${esc(raw.from)}</span>
            </button>`).join("")}
          </div>
          <p class="studio-popover-note">${RATINGS.count} five-star reviews · free proof in ~4 hours · free worldwide shipping</p>
        </div>
      </div>
    </section>
    <script type="application/json" id="studio-data">${json({
      products: featured.map(({ pub, raw }) => ({
        slug: pub.slug,
        name: pub.name,
        kind: pub.kind,
        unitLabel: pub.unitLabel,
        from: raw.from,
        isSticker: raw.category === "stickers",
        minQty: pub.minQty,
        maxQty: pub.maxQty,
        step: pub.step,
        sizes: raw.sizes.map((s) => ({ key: s.key, label: s.label, add: s.add || 0, w: s.w || 0, h: s.h || 0, factor: s.factor || 1 })),
        finishes: (raw.finishes || []).map((f) => ({ key: f.key, label: f.label, mult: f.mult, note: f.note, swatch: f.swatch })),
        tiers: raw.tiers,
        ladder: pub.ladder,
        mockup: mockup(raw.slug) || art(raw.art),
        art: raw.art,
        turnaround: pub.turnaround,
      })),
      featured: DESIGN_FEATURED,
      initial: { slug: p.slug, size: sizeKey, finish: finishKey, qty, isSticker },
    })}</script>`,
  };
}

// ------------------------------------------------------------------ 404
export function notFound() {
  return {
    title: "Page not found — MAKEMERCH",
    description: "That page peeled off.",
    page: "404",
    body: `
    <div class="wrap" style="padding-block:clamp(3rem,8vw,6rem); text-align:center">
      <p class="kicker" style="justify-content:center">404</p>
      <h1 class="display" style="font-size:clamp(3rem,10vw,7rem); margin:1rem 0">THAT ONE<br>PEELED OFF.</h1>
      <p style="max-width:44ch; margin:0 auto 1.6rem; color:var(--ink-soft)">The page isn’t here. The stickers still are.</p>
      <div style="display:flex; gap:.8rem; justify-content:center; flex-wrap:wrap">
        <a class="btn btn-primary" href="/shop">Shop every format</a>
        <a class="btn btn-paper" href="/">Back home</a>
      </div>
    </div>`,
  };
}
// ------------------------------------------------------------------ design panel
// Starter font set. Adding a font = one @font-face in public/css/site.css plus
// one entry here. The admin never edits the preview CSS.
export const DESIGN_FONTS = [
  { family: "Anton", label: "Anton — bold display", category: "classic" },
  { family: "Archivo", label: "Archivo — sans", category: "classic" },
  { family: "Marker", label: "Permanent Marker — hand-drawn", category: "classic" },
  { family: "Bungee", label: "Bungee — chunky", category: "popculture" },
  { family: "Bungee Shade", label: "Bungee Shade — 3D", category: "popculture" },
  { family: "Monoton", label: "Monoton — neon line", category: "classic" },
  { family: "Rock Salt", label: "Rock Salt — splatter", category: "graffiti" },
  { family: "Caveat Brush", label: "Caveat — brush script", category: "classic" },
  { family: "Sedgwick", label: "Sedgwick — retro", category: "classic" },
  { family: "Sedgwick Display", label: "Sedgwick Display — display", category: "classic" },
  { family: "o8 Underground", label: "o8 Underground", category: "graffiti" },
  { family: "5 Cent", label: "5 Cent", category: "graffiti" },
  { family: "aaaiight!", label: "aaaiight!", category: "graffiti" },
  { family: "aaaiight! fat", label: "aaaiight! fat", category: "graffiti" },
  { family: "AQZ Crew", label: "AQZ Crew", category: "graffiti" },
  { family: "B-Boy", label: "B-Boy", category: "graffiti" },
  { family: "BeezWax", label: "BeezWax", category: "graffiti" },
  { family: "Billie Bob", label: "Billie Bob", category: "graffiti" },
  { family: "Billie Bold Hand", label: "Billie Bold Hand", category: "graffiti" },
  { family: "Bob Tag", label: "Bob Tag", category: "graffiti" },
  { family: "Brass Monkey", label: "Brass Monkey", category: "graffiti" },
  { family: "Brooklyn Kid", label: "Brooklyn Kid", category: "graffiti" },
  { family: "Can Control", label: "Can Control", category: "graffiti" },
  { family: "Cap Construct", label: "Cap Construct", category: "graffiti" },
  { family: "Captions", label: "Captions", category: "graffiti" },
  { family: "Distortia", label: "Distortia", category: "graffiti" },
  { family: "El&Font Block", label: "El&Font Block", category: "graffiti" },
  { family: "El&Font Bubble", label: "El&Font Bubble", category: "graffiti" },
  { family: "El&Font Tag", label: "El&Font Tag", category: "graffiti" },
  { family: "FRS Genuino", label: "FRS Genuino", category: "graffiti" },
  { family: "Graffonti 3d Drop", label: "Graffonti 3d Drop", category: "graffiti" },
  { family: "Graffonti Atomic Bomb", label: "Graffonti Atomic Bomb", category: "graffiti" },
  { family: "Graffonti Gradient Fill", label: "Graffonti Gradient Fill", category: "graffiti" },
  { family: "GraffPity", label: "GraffPity", category: "graffiti" },
  { family: "HomeBoy", label: "HomeBoy", category: "graffiti" },
  { family: "Illegal edding", label: "Illegal edding", category: "graffiti" },
  { family: "Kilroy Was Here", label: "Kilroy Was Here", category: "graffiti" },
  { family: "Krash!!", label: "Krash!!", category: "graffiti" },
  { family: "Magik Marker", label: "Magik Marker", category: "graffiti" },
  { family: "Marker Felt", label: "Marker Felt", category: "graffiti" },
  { family: "NoseGrind", label: "NoseGrind", category: "graffiti" },
  { family: "Ozone", label: "Ozone", category: "graffiti" },
  { family: "PaintCans", label: "PaintCans", category: "graffiti" },
  { family: "RapScript", label: "RapScript", category: "graffiti" },
  { family: "Rase Basic", label: "Rase Basic", category: "graffiti" },
  { family: "ReskaGraf", label: "ReskaGraf", category: "graffiti" },
  { family: "Sadoc Wild", label: "Sadoc Wild", category: "graffiti" },
  { family: "Scrawler 3rd", label: "Scrawler 3rd", category: "graffiti" },
  { family: "Searfont", label: "Searfont", category: "graffiti" },
  { family: "Slanger", label: "Slanger", category: "graffiti" },
  { family: "Sprayerz", label: "Sprayerz", category: "graffiti" },
  { family: "StencilFont Damage", label: "StencilFont Damage", category: "graffiti" },
  { family: "Subway", label: "Subway", category: "graffiti" },
  { family: "The Battle Continues", label: "The Battle Continues", category: "graffiti" },
  { family: "Throw Up", label: "Throw Up", category: "graffiti" },
  { family: "ToughGuy Stencil", label: "ToughGuy Stencil", category: "graffiti" },
  { family: "TR909", label: "TR909", category: "graffiti" },
  { family: "Whoa!", label: "Whoa!", category: "graffiti" },
  { family: "Wild Style", label: "Wild Style", category: "graffiti" },
  { family: "Writers 2", label: "Writers 2", category: "graffiti" },
  { family: "Writers 3", label: "Writers 3", category: "graffiti" },
  { family: "Writers Bold", label: "Writers Bold", category: "graffiti" },
  { family: "Writers Condensed", label: "Writers Condensed", category: "graffiti" },
  { family: "Writers Original", label: "Writers Original", category: "graffiti" },
  { family: "Stylin BRK", label: "Stylin BRK", category: "graffiti" },
  { family: "Next Ups Black", label: "Next Ups Black", category: "graffiti" },
  { family: "Aerosoldier Basic", label: "Aerosoldier Basic", category: "graffiti" },
  { family: "Aerosoldier Basic Symbol", label: "Aerosoldier Basic Symbol", category: "graffiti" },
  { family: "Aerosoldier Drip", label: "Aerosoldier Drip", category: "graffiti" },
  { family: "Aerosoldier Drip Symbol", label: "Aerosoldier Drip Symbol", category: "graffiti" },
  { family: "Aerosoldier Spray", label: "Aerosoldier Spray", category: "graffiti" },
  { family: "Aerosoldier Spray Symbol", label: "Aerosoldier Spray Symbol", category: "graffiti" },
  { family: "Aerosoldier Symbol", label: "Aerosoldier Symbol", category: "graffiti" },
  { family: "Most Wasted", label: "Most Wasted", category: "graffiti" },
  { family: "Grime Slime — Dripping", label: "Grime Slime — Dripping", category: "graffiti" },
  { family: "Jraot", label: "Jraot", category: "graffiti" },
  { family: "Jraot Extrude", label: "Jraot Extrude", category: "graffiti" },
  { family: "Jraot Hollow", label: "Jraot Hollow", category: "graffiti" },
  { family: "Jraot Outline", label: "Jraot Outline", category: "graffiti" },
  { family: "Don Graffiti", label: "Don Graffiti", category: "graffiti" },
  { family: "A Dripping Marker", label: "A Dripping Marker", category: "graffiti" },
  { family: "Muro SP", label: "Muro SP", category: "graffiti" },
  { family: "Spartical Graffiti Line", label: "Spartical Graffiti Line", category: "graffiti" },
  { family: "Decipher Symbols", label: "Decipher Symbols", category: "graffiti" },
  { family: "Docallisme On Street", label: "Docallisme On Street", category: "graffiti" },
  { family: "Fat Wandals Alt", label: "Fat Wandals Alt", category: "graffiti" },
  { family: "Fat Wandals Element", label: "Fat Wandals Element", category: "graffiti" },
  { family: "Throw-up Font", label: "Throw-up Font", category: "graffiti" },
  { family: "Another Danger - Demo", label: "Another Danger - Demo", category: "horror" },
  { family: "Another Danger Slanted - Demo", label: "Another Danger Slanted - Demo", category: "horror" },
  { family: "Blood Crow Condensed", label: "Blood Crow Condensed", category: "horror" },
  { family: "Blood Crow Condensed Italic", label: "Blood Crow Condensed Italic", category: "horror" },
  { family: "Blood Crow Expanded", label: "Blood Crow Expanded", category: "horror" },
  { family: "Blood Crow Expanded Italic", label: "Blood Crow Expanded Italic", category: "horror" },
  { family: "Blood Crow Italic", label: "Blood Crow Italic", category: "horror" },
  { family: "Blood Crow Leftalic", label: "Blood Crow Leftalic", category: "horror" },
  { family: "Blood Crow Shadow", label: "Blood Crow Shadow", category: "horror" },
  { family: "Blood Crow Shadow Condensed", label: "Blood Crow Shadow Condensed", category: "horror" },
  { family: "Blood Crow Shadow Condensed Italic", label: "Blood Crow Shadow Condensed Italic", category: "horror" },
  { family: "Blood Crow Shadow Italic", label: "Blood Crow Shadow Italic", category: "horror" },
  { family: "Bonechiller", label: "Bonechiller", category: "horror" },
  { family: "Crimson Horror One", label: "Crimson Horror One", category: "horror" },
  { family: "Crimson Horror Two", label: "Crimson Horror Two", category: "horror" },
  { family: "Crimson Horror Three", label: "Crimson Horror Three", category: "horror" },
  { family: "Friday13", label: "Friday13", category: "horror" },
  { family: "Friday13 Bonus NFI", label: "Friday13 Bonus NFI", category: "horror" },
  { family: "Friday13SH", label: "Friday13SH", category: "horror" },
  { family: "Ghastly Panic", label: "Ghastly Panic", category: "horror" },
  { family: "Help Me", label: "Help Me", category: "horror" },
  { family: "Horror Whisper One", label: "Horror Whisper One", category: "horror" },
  { family: "Horror Whisper Two", label: "Horror Whisper Two", category: "horror" },
  { family: "Horror Whisper Three", label: "Horror Whisper Three", category: "horror" },
  { family: "Horror Whisper Four", label: "Horror Whisper Four", category: "horror" },
  { family: "Modern Thrash Demo", label: "Modern Thrash Demo", category: "horror" },
  { family: "Modern Thrash Slant Demo", label: "Modern Thrash Slant Demo", category: "horror" },
  { family: "Nightcore Demo", label: "Nightcore Demo", category: "horror" },
  { family: "Nothing Inside Flat", label: "Nothing Inside Flat", category: "horror" },
  { family: "Sectar SP", label: "Sectar SP", category: "horror" },
  { family: "Sectar SP Back", label: "Sectar SP Back", category: "horror" },
  { family: "Shadow of the Deads", label: "Shadow of the Deads", category: "horror" },
  { family: "Shadow of the Deads Over", label: "Shadow of the Deads Over", category: "horror" },
  { family: "Shadow of the Deads Under", label: "Shadow of the Deads Under", category: "horror" },
  { family: "Swamp Witch", label: "Swamp Witch", category: "horror" },
  { family: "Bakso Sapi", label: "Bakso Sapi", category: "comic" },
  { family: "Barber Chop", label: "Barber Chop", category: "comic" },
  { family: "Cakecafe", label: "Cakecafe", category: "comic" },
  { family: "Mabook", label: "Mabook", category: "comic" },
  { family: "Amusement Park", label: "Amusement Park", category: "videogame" },
  { family: "Casino", label: "Casino", category: "videogame" },
  { family: "Chess Maya", label: "Chess Maya", category: "videogame" },
  { family: "Invaders from Space", label: "Invaders from Space", category: "videogame" },
  { family: "MarioBros", label: "MarioBros", category: "videogame" },
  { family: "MegaMan", label: "MegaMan", category: "videogame" },
  { family: "Simpledice", label: "Simpledice", category: "videogame" },
  { family: "Sonico", label: "Sonico", category: "videogame" },
  { family: "Video Games", label: "Video Games", category: "videogame" },
  { family: "Anime Attack On Titan Image", label: "Anime Attack On Titan Image", category: "popculture" },
  { family: "Aurebesh AF", label: "Aurebesh AF", category: "popculture" },
  { family: "Bat Fight", label: "Bat Fight", category: "popculture" },
  { family: "Cartoon 1994", label: "Cartoon 1994", category: "popculture" },
  { family: "Disney family 1", label: "Disney family 1", category: "popculture" },
  { family: "Dragon Ball", label: "Dragon Ball", category: "popculture" },
  { family: "Matrix Code NFI", label: "Matrix Code NFI", category: "popculture" },
  { family: "Mickey M TFB", label: "Mickey M TFB", category: "popculture" },
  { family: "Peanuts Gang Dings", label: "Peanuts Gang Dings", category: "popculture" },
  { family: "Robofan Symbol", label: "Robofan Symbol", category: "popculture" },
  { family: "Seven Arts", label: "Seven Arts", category: "popculture" },
  { family: "StarWars Kit", label: "StarWars Kit", category: "popculture" },
  { family: "T.V.", label: "T.V.", category: "popculture" },
  { family: "The Walking Dead", label: "The Walking Dead", category: "popculture" },
  { family: "Vintage Classics Disney", label: "Vintage Classics Disney", category: "popculture" },
  { family: "Crash test dummy", label: "Crash test dummy", category: "graffiti" },
  { family: "Cracked Bold", label: "Cracked Bold", category: "graffiti" },
  { family: "City Burn", label: "City Burn", category: "graffiti" },
  { family: "1 Punk", label: "1 Punk", category: "graffiti" },
  { family: "Hatch", label: "Hatch", category: "graffiti" },
  { family: "Broken 15", label: "Broken 15", category: "graffiti" },
  { family: "Due Date", label: "Due Date", category: "graffiti" },
  { family: "Vaseline Extra", label: "Vaseline Extra", category: "comic" },
  { family: "Komika Text", label: "Komika Text", category: "comic" },
  { family: "Komika Title", label: "Komika Title", category: "comic" },
  { family: "Ngaco", label: "Ngaco", category: "comic" },
  { family: "Next Sunday", label: "Next Sunday", category: "comic" },
  { family: "I hate Comic Sans", label: "I hate Comic Sans", category: "comic" },
  { family: "Les Flos", label: "Les Flos", category: "comic" },
  { family: "Asteroid Blaster", label: "Asteroid Blaster", category: "comic" },
  { family: "Comic Helvetic", label: "Comic Helvetic", category: "comic" },
  { family: "BD Cartoon Shout", label: "BD Cartoon Shout", category: "comic" },
  { family: "Super Comic", label: "Super Comic", category: "comic" },
  { family: "Fontzilla Comic", label: "Fontzilla Comic", category: "comic" },
];

export const DESIGN_COLORS = [
  { name: "Ink", hex: "#12100e" },
  { name: "Acid", hex: "#ffd23f" },
  { name: "Gold", hex: "#e9b23c" },
  { name: "Pink", hex: "#ff3e8f" },
  { name: "Cyan", hex: "#1fd1c7" },
  { name: "White", hex: "#f7f0de" },
];

function cssFontFamily(family) {
  return family.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}


// ---------------------------------------------------------------------- logo examples
// The MAKEMERCH logo is the example printed on every product "on display".
const EXAMPLE_SHAPES = {
  "hoodies": { svg: `<g fill="var(--ink)"><rect x="30" y="34" width="36" height="42" rx="8"/><rect x="16" y="40" width="13" height="24" rx="6" transform="rotate(16 22 52)"/><rect x="67" y="40" width="13" height="24" rx="6" transform="rotate(-16 73 52)"/><path d="M38 34 Q48 24 58 34 L58 28 Q48 21 38 28 Z"/></g>`, logo: { x: 48, y: 60, fs: 6, fill: "#ffffff" } },
  "crewnecks": { svg: `<g fill="var(--ink)"><rect x="32" y="34" width="32" height="42" rx="8"/><rect x="18" y="40" width="13" height="24" rx="6" transform="rotate(16 24 52)"/><rect x="65" y="40" width="13" height="24" rx="6" transform="rotate(-16 72 52)"/><path d="M40 34 Q48 26 56 34 L56 31 Q48 24 40 31 Z" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 60, fs: 6, fill: "#ffffff" } },
  "tour-tees": { svg: `<g fill="var(--ink)"><path d="M34 30 L27 37 L33 48 L35 46 L35 80 L61 80 L61 46 L63 48 L69 37 L62 30 Q48 24 34 30 Z"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "mugs": { svg: `<g fill="var(--ink)"><rect x="28" y="36" width="32" height="38" rx="6"/><path d="M58 42 Q74 42 74 56 Q74 66 58 66" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/></g>`, logo: { x: 44, y: 62, fs: 5, fill: "#ffffff" } },
  "posters": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3"><rect x="28" y="18" width="40" height="58" rx="4"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "caps": { svg: `<g fill="var(--ink)"><path d="M24 54 Q24 32 48 32 Q72 32 72 54 Z"/><rect x="22" y="52" width="52" height="6" rx="3"/></g>`, logo: { x: 48, y: 48, fs: 6, fill: "#ffffff" } },
  "beanies": { svg: `<g fill="var(--ink)"><path d="M28 50 Q28 30 48 30 Q68 30 68 50 Z"/><rect x="26" y="48" width="44" height="10" rx="5"/></g>`, logo: { x: 48, y: 46, fs: 6, fill: "#ffffff" } },
  "phone-cases": { svg: `<g fill="var(--ink)"><rect x="35" y="22" width="26" height="54" rx="8"/></g>`, logo: { x: 48, y: 54, fs: 4.5, fill: "#ffffff" } },
  "enamel-pins": { svg: `<g fill="var(--ink)"><circle cx="48" cy="52" r="22"/><circle cx="48" cy="52" r="14" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 56, fs: 4.5, fill: "var(--ink)" } },
  "keychains": { svg: `<g fill="var(--ink)"><circle cx="48" cy="60" r="16"/><rect x="44" y="26" width="8" height="14" rx="4"/></g>`, logo: { x: 48, y: 64, fs: 4.5, fill: "#ffffff" } },
  "sticker-packs": { svg: `<g fill="var(--ink)"><rect x="28" y="32" width="40" height="40" rx="6"/><rect x="34" y="32" width="28" height="9" rx="3" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "die-cut-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "holographic-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "square-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="26" y="26" width="44" height="44" rx="8"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "var(--ink)" } },
  "sample-pack": { svg: `<g fill="var(--ink)"><rect x="28" y="34" width="40" height="36" rx="6"/><path d="M34 34 L62 34 L62 42 L34 42 Z" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "crew-pass": { svg: `<g fill="var(--ink)"><rect x="24" y="30" width="48" height="30" rx="6"/><rect x="28" y="38" width="18" height="14" rx="3" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "#ffffff" } },
  "roll-labels": { svg: `<g fill="var(--ink)"><rect x="22" y="28" width="52" height="40" rx="6"/><rect x="36" y="14" width="24" height="14" rx="3"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "#ffffff" } },
  "magnets": { svg: `<g fill="var(--ink)"><rect x="30" y="36" width="36" height="28" rx="6"/><rect x="34" y="24" width="28" height="10" rx="3"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "#ffffff" } },
  "buttons": { svg: `<g fill="var(--ink)"><circle cx="48" cy="50" r="22"/><circle cx="40" cy="50" r="4" fill="var(--paper-2)"/><circle cx="56" cy="50" r="4" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 58, fs: 5, fill: "#ffffff" } },
  "bumper-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="30" y="32" width="36" height="36" rx="9"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "var(--ink)" } },
  "circle-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "sticker-sheets": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="24" y="28" width="48" height="44" rx="8"/></g>`, logo: { x: 48, y: 58, fs: 6, fill: "var(--ink)" } },
  "glitter-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "clear-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
};

// One example per product on display, with the MAKEMERCH logo printed as the design.
function logoExample(p) {
  const entry = EXAMPLE_SHAPES[p.slug] || { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } };
  const { logo } = entry;
  return `<svg viewBox="0 0 96 96" class="ex-svg" aria-hidden="true" focusable="false">
    <rect x="4" y="4" width="88" height="88" rx="14" fill="var(--paper-2)" stroke="#e9e5f2" stroke-width="1"/>
    ${entry.svg}
    <text x="${logo.x}" y="${logo.y}" text-anchor="middle" class="ex-logo" font-size="${logo.fs}" fill="${logo.fill}">MAKEMERCH</text>
  </svg>`;
}

// Artwork upload for apparel pages (hoodies/tees/mugs) — the design is
// rendered by Printful's mockup generator onto a real garment photo.
export function artPanel(p) {
  if (!SUPPORTED_SLUGS.has(p.slug)) return "";
  return `
    <div class="opt-group" data-art-panel>
      <div class="opt-label"><h3>4. Your art</h3><span class="opt-help" title="Drop your artwork — we render it on a real garment photo instantly. Printful's generator does the work.">Artwork</span></div>
      <div class="art-upload">
        <label class="art-drop">
          <input type="file" data-art-input accept="image/png,image/jpeg,image/webp" />
          <span class="art-note" data-art-note>Choose a PNG, JPEG or WebP, up to 5 MB</span>
        </label>
        <div class="art-status" data-art-status hidden><span class="art-spinner"></span><span data-art-status-text>Generating your mockup…</span></div>
        <p class="art-error" data-art-error hidden></p>
      </div>
    </div>
  `;
}

export function designPanel(slug, opts = {}) {
  const simple = !!opts.simple;
  return `
    <div class="opt-group" data-design-panel>
      <div class="opt-label"><h3>${simple ? "Your design" : "4. Your design"}</h3><span class="opt-help" title="Every sticker in this run prints with this text, font and color. An optional logo/image can sit above it.">Text, font & color</span></div>
      <div class="design-panel"${simple ? ' data-home="true"' : ''}>
        <div class="design-preview">
          <div class="design-circle" data-design-circle style="--design-ink:#12100e">
            <span class="design-text" data-design-text-preview style="font-family:'Anton',sans-serif">YOUR TEXT</span>
            <span class="design-img-wrap" data-design-image-wrap hidden><img class="design-img" data-design-image-preview alt="" /></span>
          </div>
        </div>
        <div class="design-field">
          <label for="design-text">Text</label>
          <input type="text" id="design-text" data-design-text maxlength="30" placeholder="YOUR TEXT" value="${simple ? "MAKEMERCH" : "MAKEMERCH"}" />
        </div>
        <div class="design-row">
          <div class="design-field">
            <label for="design-font">Font <span class="design-count" data-design-font-count>${DESIGN_FONTS.length}</span></label>
            <input type="search" id="design-font-search" data-design-font-search placeholder="Search fonts…" autocomplete="off" />
            <select id="design-font" data-design-font>
              ${(() => {
                const groups = new Map();
                for (const f of DESIGN_FONTS) {
                  if (!groups.has(f.category)) groups.set(f.category, []);
                  groups.get(f.category).push(f);
                }
                return [...groups.entries()].map(([cat, fonts]) => {
                  const nice = cat.charAt(0).toUpperCase() + cat.slice(1);
                  const opts = fonts.map((f, i) => `<option value="${esc(f.family)}"${f === DESIGN_FONTS[0] ? " selected" : ""} style="font-family:'${cssFontFamily(f.family)}'">${esc(f.label)}</option>`).join("");
                  return `<optgroup label="${nice} · ${fonts.length}">${opts}</optgroup>`;
                }).join("");
              })()}
            </select>
          </div>
          ${simple ? "" : `
          <div class="design-field">
            <label>Color</label>
            <div class="design-colors" data-design-colors>
              ${DESIGN_COLORS.map((c, i) => `<button type="button" class="design-color" data-color="${c.hex}" style="--sw:${c.hex}" aria-label="${esc(c.name)}" aria-pressed="${i === 0}"></button>`).join("")}
            </div>
          </div>`}
        </div>
        ${simple ? "" : `
        <div class="design-field">
          <label for="design-image">Logo or image (optional)</label>
          <input type="file" id="design-image" data-design-image accept="image/png,image/jpeg,image/webp,image/svg+xml" />
          <span class="design-note">PNG or SVG under 1.5 MB. Leave empty to print text only.</span>
        </div>`}
      <p class="design-run-note" data-run-note>Every sticker in this run prints this design — change it and the whole run updates.</p>
      </div>
    </div>
  `;
}
