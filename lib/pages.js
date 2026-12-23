// MakeMerch — page bodies. Fresh, Canadian-first, nothing borrowed from the old site.
import { products, categories, suppliers, getProduct, productsByCategory, bulkDiscount, bulkProgress, sizePrice, minSizePrice, designArea, printAreas, supplierName } from "./catalog.js";
import { money, moneyCAD, estimateTax, TAX } from "./pricing.js";
import { esc, nav, footer, paymentBadges, productCard, logo } from "./ui.js";

const SITE_NAME = "MakeMerch";

function moneyFromCad(cad) {
  return `$${cad.toFixed(2)}`;
}

// Shared scrolling bulk-price table — shown on the homepage and on every product page.
function bulkTable(product, retail, label) {
  const bulkLevels = [
    { qty: 1, discount: 0 },
    { qty: 51, discount: 0.05 },
    { qty: 100, discount: 0.10 },
    { qty: 250, discount: 0.20 },
  ];
  const rows = bulkLevels.map(({ qty, discount }) => {
    const unit = retail * (1 - discount);
    const total = unit * qty;
    const savings = retail * discount * qty;
    const qtyLabel = qty === 1 ? "1" : `${qty}+`;
    const discountLabel = discount === 0 ? "—" : `−${(discount * 100).toFixed(0)}%`;
    return `<tr><td>${qtyLabel}</td><td class="bulk-table-pct">${discountLabel}</td><td>${moneyFromCad(unit)}</td><td>${moneyFromCad(total)}</td><td>${discount === 0 ? "—" : moneyFromCad(savings)}</td></tr>`;
  }).join("");
  const labelText = label || `Example: ${product.name} · ${moneyFromCad(retail)} each before bulk`;
  return `<div class="bulk-table-wrap">
      <div class="bulk-table-label">${esc(labelText)}</div>
      <div class="bulk-table-scroll" role="region" aria-label="Bulk pricing table" tabindex="0">
        <table class="bulk-table">
          <thead><tr><th scope="col">Order size</th><th scope="col">Discount</th><th scope="col">Unit price</th><th scope="col">Run total</th><th scope="col">You save</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="bulk-table-foot">Every order gets the automatic discount — no code needed. Larger runs save even more per unit.</p>
    </div>`;
}

export function home(url) {
  const q = url?.searchParams;
  const featured = products.slice(0, 6);
  // The hero shows one tile per item type (t-shirt, stickers, hoodie, cap) —
  // the first product of each, so the homepage always shows the range of what
  // we stock. Slots with no matching product are skipped.
  const HERO_ITEMS = [
    { label: "T-Shirt", match: /t-?shirt|\btee\b/i },
    { label: "Stickers", match: /^die-cut stickers$/i }, // Stickers slot — pinned to the Die-Cut Stickers, since removed from the inventory (slot now renders nothing)
    { label: "Hoodie", match: /three-panel fleece hoodie/i }, // Pin the hoodie slot to the Three-Panel Fleece Hoodie
    { label: "Cap", match: /^low profile baseball cap$/i }, // Pin the cap slot to the Low Profile Baseball Cap (White)
  ];
  const heroRepresentatives = HERO_ITEMS
    .map(({ label, match }) => ({ cat: { key: "apparel", name: label }, product: products.find((p) => match.test(p.name)) }))
    .filter(({ product }) => product);
  // Bulk price table — anchored to the first listed product as a live example.
  const exampleProduct = products[0] || null;
  const exampleRetail = exampleProduct ? minSizePrice(exampleProduct) : 0;
  const exampleLabel = exampleProduct ? `Example: ${exampleProduct.name} · from ${moneyFromCad(exampleRetail)} each before bulk` : "";
  return `<main id="main" class="home">
    <section class="hero">
      <div class="hero-inner">
        <div class="hero-copy">
          <h1 class="hero-h1">Custom merch<br />Available in Canada.</h1>
          <p class="hero-sub">Pick a product, design it, and we print and ship it — automatically, no minimums, no tariffs.</p>
        </div>
        <div class="hero-tiles" aria-label="Products">
          ${heroRepresentatives.map(({ cat, product }) => {
            if (!product) return '';
            const img = product.displayImage || product.heroImage || product.image || '/assets/placeholder.svg';
            const price = product.samplePricing ? 'sample pricing' : ('from $' + minSizePrice(product).toFixed(2) + ' CAD');
            return '<a class="hero-tile" href="/shop/' + product.slug + '" aria-label="' + esc(product.name) + '"><span class="hero-tile-img"><img src="' + img + '" alt="' + esc(product.name) + '" loading="lazy" /><span class="brand-corner" aria-hidden="true"><img class="brand-corner-img" src="/assets/favicon.png" alt="" /></span></span><span class="hero-tile-body"><span class="hero-tile-cat">' + esc(cat.name) + '</span><span class="hero-tile-name">' + esc(product.name) + '</span><span class="hero-tile-price">' + esc(price) + '</span></span></a>';
          }).join('')}
        </div>
        <div class="hero-cta">
          <a href="/shop" class="btn btn-primary">Order Now</a>
          <a href="/design" class="btn btn-ghost">Get Custom Merch →</a>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><strong>No min.</strong><span>quantities</span></div>
          <div class="hero-stat"><strong>CAD</strong><span>pricing</span></div>
        </div>
      </div>
    </section>

    <section class="trust-bar" aria-label="Why MakeMerch">
      <div class="trust-inner">
        <div class="trust-item"><span class="trust-mark">★</span><div><strong>No minimums</strong><span>Order one or a hundred</span></div></div>
        <div class="trust-item"><span class="trust-mark">🇨🇦</span><div><strong>Available in Canada</strong><span>No tariffs — Canada and USA-based suppliers</span></div></div>
        <div class="trust-item"><span class="trust-mark">%</span><div><strong>Bulk savings</strong><span>5–20% off at scale</span></div></div>
        <div class="trust-item"><span class="trust-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="1.05em" height="1.05em" role="img" aria-label="Maple leaf"><path d="M12 2 L14 6.5 L18 4.5 L17.5 9 L21.5 10.5 L17 13.5 L18.5 18.5 L12 15.5 L5.5 18.5 L7 13.5 L2.5 10.5 L6.5 9 L6 4.5 L10 6.5 Z" fill="#d32011"/></svg></span><div><strong>No tariffs</strong><span>Canada-wide shipping, CAD pricing</span></div></div>
      </div>
    </section>

    <section class="section section-reviews" aria-label="Customer reviews">
      <div class="section-head">
        <span class="section-kicker">Reviews</span>
        <h2>Real customers, real orders.</h2>
      </div>
      <div class="reviews-grid">
        <figure class="review-card">
          <blockquote>
            <p>Be the first to leave a review — order today, then tell us what you loved about it. The first real reviews will show up right here.</p>
          </blockquote>
          <figcaption class="review-cta"><a href="/shop" class="btn btn-primary">Shop Now →</a></figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-label="Featured products">
      <div class="section-head section-head-wide">
        <span class="section-kicker">Featured</span>
        <h2 class="heading-one-line">Top items. Available in Canada, no tariffs.</h2>
      </div>
      <div class="card-grid">
        ${featured.map((p) => productCard(p)).join("")}
      </div>
      <div class="section-foot"><a class="btn btn-ghost" href="/shop">See all products →</a></div>
    </section>

    <section class="section section-alt" aria-label="How it works">
      <div class="section-head">
        <span class="section-kicker">How it works</span>
        <h2>Three steps to your run.</h2>
      </div>
      <div class="steps">
        <div class="step"><span class="step-num">1</span><h3>Choose your item</h3><p>Pick from apparel, headwear, cards and more. No minimums.</p></div>
        <div class="step"><span class="step-num">2</span><h3>Customize in the Design Studio</h3><p>Upload artwork, set your text and colours, see it live.</p></div>
        <div class="step"><span class="step-num">3</span><h3>Automated print &amp; ship</h3><p>We print it, pack it, and ship it — no manual order entry.</p></div>
      </div>
    </section>

    <section class="section" aria-label="Bulk pricing">
      <div class="bulk-callout">
        <div class="bulk-left">
          <span class="section-kicker">Bulk pricing</span>
          <h2>Save 5–20% at scale.</h2>
          <p>Orders of 51, 100 and 250+ unlock automatic volume discounts. The more you order, the deeper the cut.</p>
          <a class="btn btn-primary" href="/design">Start a run</a>
        </div>
        ${bulkTable(exampleProduct, exampleRetail, exampleLabel)}
      </div>
    </section>
  </main>`;
}

export function shop(url) {
  const category = url?.searchParams?.get("category") || "all";
  const search = url?.searchParams?.get("q") || "";
  const q = (category === "all" ? products : productsByCategory(category))
    .filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()));
  const activeCat = categories.find((c) => c.key === category) || categories[categories.length - 1];
  return `<main id="main" class="shop">
    <section class="shop-head">
      <span class="section-kicker">${esc(search ? `Search: “${search}”` : "Shop")}</span>
      <h1>${esc(search ? "Search results" : activeCat.name)}</h1>
      ${search ? `<p>${q.length} result${q.length === 1 ? "" : "s"} for “${esc(search)}”</p>` : `<p>${q.length} item${q.length === 1 ? "" : "s"} · ${esc(activeCat.blurb)}</p>`}
    </section>
    <div class="shop-filters">
      <a href="/shop" class="shop-filter${category === "all" ? " is-active" : ""}">All</a>
      ${categories.filter((c) => c.key !== "all").map((c) => `<a href="/shop?category=${c.key}" class="shop-filter${category === c.key ? " is-active" : ""}">${esc(c.name)}</a>`).join("")}
    </div>
    <div class="card-grid">
      ${q.map((p) => productCard(p)).join("")}
    </div>
    ${q.length === 0 ? `<div class="empty-state"><h2>No matches</h2><p>Try a different search or category.</p></div>` : ""}
  </main>`;
}

export function product(url, slug) {
  const p = getProduct(slug);
  if (!p) return notFound();
  const size = url?.searchParams?.get("size") || p.sizes[0];
  const qty = Math.max(p.minQty, Number(url?.searchParams?.get("qty")) || p.minQty);
  const discount = bulkDiscount(p.bulkTiers, qty);
  const retail = sizePrice(p, size);
  const unit = retail * (1 - discount);
  const total = unit * qty;
  const next = bulkProgress(p, qty);
  const img = p.displayImage || p.heroImage || p.image || "/assets/placeholder.svg";
  return `<main id="main" class="product-page">
    <section class="product-hero">
      <div class="product-visual-wrap">
        <div class="product-visual"><img class="product-img" src="${img}" alt="${esc(p.name)}" data-product-name="${esc(p.name)}" /><span class="brand-corner" aria-hidden="true"><img class="brand-corner-img" src="/assets/favicon.png" alt="" /></span></div>
        ${p.gallery && p.gallery.length > 1 ? `<div class="product-gallery" data-gallery>${p.gallery.map((g, i) => `<button type="button" class="pg-thumb${i === 0 ? " is-active" : ""}" data-pg-src="${esc(g.src)}" data-pg-label="${esc(g.label)}" aria-pressed="${i === 0 ? "true" : "false"}" aria-label="View: ${esc(g.label)}"><img src="${esc(g.src)}" alt="" loading="lazy" data-pg-thumb /></button>`).join("")}</div>` : ""}
      </div>
      <div class="product-info">
        <h1 class="product-name">${esc(p.name)}</h1>
        ${p.rating ? `<div class="product-rating" aria-label="Rating"><span class="stars">★★★★★</span><strong>${p.rating.toFixed(1)}</strong></div>` : ""}
        <p class="product-desc">${esc(p.description)}</p>
        <form class="product-form" id="product-form" method="get" action="/shop/${p.slug}">
          <label class="pf-label">Size</label>
          <div class="pf-sizes">
            ${p.sizes.map((s) => `<button type="button" class="pf-size${s === size ? " is-selected" : ""}" data-size="${esc(s)}">${esc(s)}</button>`).join("")}
          </div>
          ${p.colorOptions && p.colorOptions.length ? `<div class="pf-color-wrap" data-pf-color-wrap>
            <span class="pf-label">Color</span>
            <div class="pf-color-row" role="radiogroup" aria-label="Colors">
              ${p.colorOptions.map((c) => `<button type="button" class="pf-swatch${c.id === p.defaultColor ? " is-active" : ""}" role="radio" aria-checked="${c.id === p.defaultColor ? "true" : "false"}" data-pf-color="${esc(c.id)}" aria-label="${esc(c.name)}" title="${esc(c.name)}" style="background:${esc(c.hex)}"></button>`).join("")}
            </div>
            <span class="pf-color-name" data-pf-color-name>${esc((p.colorOptions.find((c) => c.id === p.defaultColor) || {}).name || "")}</span>
          </div>` : ""}
          <label class="pf-label">Quantity</label>
          <div class="pf-qty">
            <button type="button" class="pf-step" data-step="-1" aria-label="Decrease quantity">−</button>
            <input type="number" class="pf-qty-num" id="product-qty" min="${p.minQty}" value="${qty}" aria-label="Quantity" />
            <button type="button" class="pf-step" data-step="1" aria-label="Increase quantity">+</button>
          </div>
          <div class="product-price-card">
            <div class="ppc-row"><span>Unit price</span><strong>${moneyFromCad(unit)} CAD</strong></div>
            <div class="ppc-row"><span>Quantity</span><strong>${qty}</strong></div>
            <div class="ppc-row"><span>Total</span><strong class="ppc-total">${moneyFromCad(total)} CAD</strong></div>
            ${discount > 0 ? `<div class="ppc-saving">You save ${(discount * 100).toFixed(0)}% — bulk discount applied</div>` : ""}
            ${!next.locked ? `<div class="ppc-progress"><div class="ppc-progress-bar"><span style="width:${Math.round(next.pct * 100)}%"></span></div><span>Add ${next.nextQty} more to unlock ${(next.nextDiscount * 100).toFixed(0)}% off</span></div>` : `<div class="ppc-saving">Best bulk tier unlocked</div>`}
          </div>
          <button type="button" class="btn btn-primary product-add" id="product-add" data-slug="${p.slug}">Add to cart — ${moneyFromCad(total)} CAD</button>
          <a href="/design?product=${p.slug}" class="product-design-link">Open in Design Studio →</a>
        </form>
        <p class="product-ship">Canada-wide shipping · GST/HST/PST calculated at checkout · ${supplierName(p)} fulfillment</p>
      </div>
    </section>
    <section class="section" aria-label="Bulk pricing">
      <div class="bulk-callout">
        <div class="bulk-left">
          <span class="section-kicker">Bulk pricing</span>
          <h2>Bulk order, save more.</h2>
          <p>Automatic volume discounts — no code needed. Larger runs save even more per unit.</p>
        </div>
        ${bulkTable(p, retail, `${p.name} · Size ${esc(size)} · ${moneyFromCad(retail)} each before bulk`)}
      </div>
    </section>
    <section class="section" aria-label="Details">
      <div class="section-head"><span class="section-kicker">Details</span><h2>Everything you need to know.</h2></div>
      <div class="detail-grid">
        <div class="detail-col"><h3>Product details</h3><ul><li>Supplier: ${supplierName(p)}</li><li>Category: ${esc(p.category)}</li><li>Size: ${esc(p.sizesNote)}</li><li>${p.samplePricing ? "Sample pricing — retail confirmed at checkout" : "Real " + supplierName(p) + " base pricing"}</li></ul></div>
        <div class="detail-col"><h3>Print &amp; quality</h3><ul><li>Vector art preferred (AI/EPS/PDF/SVG)</li><li>300 DPI PNG or higher</li><li>One design per run, printed on every item</li><li>Free human proof before shipping</li></ul></div>
      </div>
    </section>
    <section class="section section-alt" aria-label="How it ships">
      <div class="section-head"><span class="section-kicker">Shipping</span><h2>Shipped to you in Canada.</h2></div>
      <div class="ship-grid">
        <div class="ship-item"><strong>Ships Canada-wide</strong><span>Canada-wide shipping, 2–5 business days</span></div>
        <div class="ship-item"><strong>2–5 business days</strong><span>Standard fulfillment from Canada and USA suppliers</span></div>
        <div class="ship-item"><strong>No duties</strong><span>Ships from Canada and the USA — no surprise customs fees</span></div>
      </div>
    </section>
  </main>`;
}

export function studio(url) {
  const explicitId = url?.searchParams?.get("product") || null;
  // With no explicit product the studio opens on the hero-featured tee —
  // a blank catalog product the customer can design right away. A product
  // passed via ?product= always wins, and an explicit URL is recorded as
  // explicit so the saved design does not re-apply the previous product.
  const p = explicitId
    ? getProduct(explicitId) || null
    : (products.find((pp) => /t-?shirt|\btee\b/i.test(pp.name)) || products[0] || null);
  return `<main id="main" class="studio" data-studio>
    <header class="studio-topbar">
      <div class="studio-topbar-brand">${logo(22)}<span class="studio-topbar-app">Design Studio</span></div>
      <div class="studio-topbar-product">
        <label class="studio-topbar-label" for="studio-product-pick">Product</label>
        <select id="studio-product-pick" class="studio-select" data-studio-product aria-label="Select product">
          ${p ? "" : '<option value="" selected>Choose a product</option>'}
          ${products.map((pp) => `<option value="${pp.slug}"${pp.slug === (explicitId || (p ? p.slug : "")) ? " selected" : ""}>${esc(pp.name)}</option>`).join("")}
        </select>
      </div>
      <span class="studio-badge" title="Print technique — DTG direct-to-garment">DTG</span>
      <div class="studio-seg" role="group" aria-label="Print area" data-studio-area-group>
        ${p ? printAreas(p).map((a, i) => `<button type="button" data-studio-area="${a.key}" class="${i === 0 ? "is-active" : ""}" aria-pressed="${i === 0}">${esc(a.label)}</button>`).join("") : '<span class="studio-area-placeholder">Pick a product</span>'}
      </div>
      <div class="studio-seg" role="group" aria-label="View mode">
        <button type="button" data-studio-view="mockup" class="is-active" aria-pressed="true">Mockup</button>
        <button type="button" data-studio-view="flat" aria-pressed="false">2D flat</button>
      </div>
      <span class="studio-topbar-spacer"></span>
      <button type="button" class="studio-topbar-icon" data-studio-undo title="Undo" aria-label="Undo" disabled>↶</button>
      <button type="button" class="studio-topbar-icon" data-studio-redo title="Redo" aria-label="Redo" disabled>↷</button>
      <button type="button" class="studio-btn studio-btn-ghost" data-studio-save>Save template</button>
      <button type="button" class="studio-btn studio-btn-primary" data-studio-publish>Publish design</button>
    </header>
    <div class="studio-workspace">
      <aside class="studio-rail" aria-label="Design tools">
        <button type="button" class="studio-rail-btn is-lit" data-studio-tool="uploads" title="Uploads — PN/JPG artwork">
          <span class="rail-glyph" aria-hidden="true">↑</span><span class="rail-label">Uploads</span>
        </button>
        <button type="button" class="studio-rail-btn" data-studio-tool="text" title="Text — add text to the design">
          <span class="rail-glyph" aria-hidden="true">T</span><span class="rail-label">Text</span>
        </button>
        <button type="button" class="studio-rail-btn" data-studio-tool="quick" title="Quick designs — ready-made text badges">
          <span class="rail-glyph" aria-hidden="true">✦</span><span class="rail-label">Quick</span>
        </button>
        <button type="button" class="studio-rail-btn" data-studio-tool="patterns" title="Patterns — click to browse">
          <span class="rail-glyph" aria-hidden="true">▦</span><span class="rail-label">Patterns</span>
        </button>
        <button type="button" class="studio-rail-btn" data-studio-tool="clipart" title="Clipart — click to browse">
          <span class="rail-glyph" aria-hidden="true">◆</span><span class="rail-label">Clipart</span>
        </button>
        <button type="button" class="studio-rail-btn" data-studio-tool="stock" title="Stock assets — click to browse">
          <span class="rail-glyph" aria-hidden="true">★</span><span class="rail-label">Stock</span>
        </button>
      </aside>
      <section class="studio-stage" data-studio-stage aria-label="Design preview">
        <div class="studio-stage-shell">
          <div class="studio-mockup-wrap" data-studio-stage-wrap id="studio-stage-wrap">
            <img class="studio-mockup" data-studio-mockup src="${p ? (p.displayImage || p.studioImage || p.image) : ""}" alt="${p ? esc(p.name) : ""}" ${p ? "" : "hidden"} />
            <span class="studio-grid" data-studio-grid aria-hidden="true"></span>
            <span class="studio-safe-zone" data-studio-safe-zone aria-hidden="true" hidden></span>
            <div class="studio-dropzone" data-studio-dropzone hidden>
              <div class="dz-inner"><strong>Drop PNG/JPG here</strong><em>or pick a tool on the left</em></div>
            </div>
            <div class="studio-dpi-badge" data-studio-dpi hidden></div>
            <div class="studio-handles" data-studio-handles hidden>
              <span class="studio-handle-line" aria-hidden="true"></span>
              <button type="button" class="studio-handle studio-handle-rotate" data-studio-handle-rotate aria-label="Rotate — drag to rotate" title="Drag to rotate">⟳</button>
              <button type="button" class="studio-handle studio-handle-scale" data-studio-handle-scale aria-label="Resize — drag to scale" title="Drag to resize">↘</button>
            </div>
          </div>
          <span class="studio-stage-tag" data-studio-tag>${p ? `Design area · ${supplierName(p)}` : "Pick a product to begin"}</span>
          <div class="studio-quick-pop" data-studio-quick-pop hidden>
            <span class="studio-quick-title">Quick designs</span>
            <button type="button" class="studio-quick-chip" data-quick-preset="100% ORGANIC" data-preset-font="Impact, fantasy" data-preset-spacing="0.08em">100% ORGANIC</button>
            <button type="button" class="studio-quick-chip" data-quick-preset="AVAILABLE IN CANADA" data-preset-font="Arial, Helvetica, sans-serif" data-preset-spacing="0.06em">AVAILABLE IN CANADA</button>
            <button type="button" class="studio-quick-chip" data-quick-preset="THANK YOU" data-preset-font="Georgia, serif" data-preset-spacing="0.06em">THANK YOU</button>
            <button type="button" class="studio-quick-chip" data-quick-preset="★ GREAT JOB" data-preset-font="Impact, fantasy" data-preset-spacing="0.04em">★ GREAT JOB</button>
            <button type="button" class="studio-quick-chip" data-quick-preset="YOU ARE A STAR" data-preset-font="'Courier New', Courier, monospace" data-preset-spacing="0.03em">YOU ARE A STAR</button>
          </div>
          <div class="studio-inspector" data-studio-inspector hidden>
            <button type="button" class="studio-inspector-btn" data-studio-flip-h title="Flip horizontally">⇄ Flip H</button>
            <button type="button" class="studio-inspector-btn" data-studio-flip-v title="Flip vertically">⇅ Flip V</button>
            <button type="button" class="studio-inspector-btn" data-studio-align title="Center the design on the print area">Center</button>
            <button type="button" class="studio-inspector-btn" data-studio-replace title="Replace the uploaded artwork">Replace</button>
            <button type="button" class="studio-inspector-btn" data-studio-key aria-pressed="true" disabled>Remove background</button>
          </div>
          <div class="studio-controls" data-studio-controls aria-label="Design controls">
            <label class="studio-ctrl"><span class="studio-ctrl-label">Size</span><input type="range" data-studio-scale min="0.4" max="2.4" step="0.05" value="1" aria-label="Design size" /></label>
            <label class="studio-ctrl"><span class="studio-ctrl-label">Rotate</span><input type="range" data-studio-rotate min="0" max="360" step="5" value="0" aria-label="Design rotation" /></label>
            <span class="studio-ctrl-group">
              <button type="button" class="studio-ctrl-btn" data-studio-grid-toggle aria-pressed="false" title="Show grid and snap the design to the grid (hold Shift to bypass)">Grid</button>
              <button type="button" class="studio-ctrl-btn" data-studio-preview>Preview mockups</button>
              <button type="button" class="studio-ctrl-btn" data-studio-safe-toggle aria-pressed="false">Safe zone</button>
              <button type="button" class="studio-ctrl-btn studio-ctrl-clear" data-studio-clear>Clear</button>
            </span>
          </div>
        </div>
      </section>
      <aside class="studio-panel" data-studio-panel aria-label="Design details">
        <nav class="studio-steps" data-studio-steps aria-label="Checkout steps">
          <button type="button" data-studio-step="1" class="is-active"><span>1</span>Design</button>
          <button type="button" data-studio-step="2"><span>2</span>Quantity</button>
          <button type="button" data-studio-step="3"><span>3</span>Proof</button>
          <button type="button" data-studio-step="4"><span>4</span>Review</button>
        </nav>
        <p class="studio-panel-kicker" data-studio-kicker>Step 1 of 4 · Design</p>
        <h1 class="studio-panel-title" data-studio-title>${p ? `Design your ${esc(p.name)}` : "Pick a product"}</h1>
        <p class="studio-panel-sub" data-studio-sub>Pick a product, then upload artwork or add text.</p>
        <div class="studio-panel-step" data-studio-step-body="1">
          <div class="studio-field">
            <label class="studio-label" for="studio-text">Text</label>
            <input type="text" class="studio-input" id="studio-text" data-studio-text placeholder="YOUR TEXT" maxlength="30" />
          </div>
          <div class="studio-field studio-field-font" data-studio-font-field>
            <label class="studio-label" for="studio-font">Font</label>
            <select id="studio-font" class="studio-select" data-studio-font>
              <option value="Arial, Helvetica, sans-serif" selected>Arial</option>
              <option value="Georgia, serif">Georgia — serif</option>
              <option value="'Times New Roman', Times, serif">Times New Roman</option>
              <option value="Verdana, Geneva, sans-serif">Verdana</option>
              <option value="'Courier New', Courier, monospace">Courier New — typewriter</option>
              <option value="Impact, fantasy">Impact — bold</option>
            </select>
          </div>
          <div class="studio-field studio-field-combos" data-studio-combo-field>
            <span class="studio-label">Font styles</span>
            <div class="studio-combo-row" role="radiogroup" aria-label="Font styles">
              <button type="button" class="studio-combo" data-studio-font-combo data-font="Impact, fantasy" data-spacing="0.05em" role="radio" aria-checked="false"><span class="studio-combo-a" style="font-family:Impact,fantasy">Ag</span><span class="studio-combo-name">Bold display</span></button>
              <button type="button" class="studio-combo" data-studio-font-combo data-font="Georgia, serif" data-spacing="0.06em" role="radio" aria-checked="false"><span class="studio-combo-a" style="font-family:Georgia,serif">Ag</span><span class="studio-combo-name">Elegant serif</span></button>
              <button type="button" class="studio-combo" data-studio-font-combo data-font="'Courier New', Courier, monospace" data-spacing="0.02em" role="radio" aria-checked="false"><span class="studio-combo-a" style="font-family:'Courier New',Courier,monospace">Ag</span><span class="studio-combo-name">Typewriter</span></button>
              <button type="button" class="studio-combo" data-studio-font-combo data-font="Arial, Helvetica, sans-serif" data-spacing="0.08em" role="radio" aria-checked="false"><span class="studio-combo-a" style="font-family:Arial,Helvetica,sans-serif">Ag</span><span class="studio-combo-name">Clean sans</span></button>
            </div>
          </div>
          <div class="studio-field studio-field-text-color" data-studio-text-color-field>
            <span class="studio-label">Text color</span>
            <div class="studio-text-color-row" role="radiogroup" aria-label="Text color">
              <button type="button" class="studio-text-color-swatch is-active" data-studio-text-color-swatch role="radio" aria-checked="true" data-color="#ffffff" data-name="White" aria-label="White text" title="White" style="background:#ffffff;border-color:#d9d9d9"></button>
              <button type="button" class="studio-text-color-swatch" data-studio-text-color-swatch role="radio" aria-checked="false" data-color="#1f3a5f" data-name="Navy" aria-label="Navy text" title="Navy" style="background:#1f3a5f"></button>
              <button type="button" class="studio-text-color-swatch" data-studio-text-color-swatch role="radio" aria-checked="false" data-color="#ff6b2c" data-name="Orange" aria-label="Orange text" title="Orange" style="background:#ff6b2c"></button>
              <button type="button" class="studio-text-color-swatch" data-studio-text-color-swatch role="radio" aria-checked="false" data-color="#111111" data-name="Black" aria-label="Black text" title="Black" style="background:#111111"></button>
            </div>
          </div>
          <div class="studio-field">
            <label class="studio-label" for="studio-art">Artwork</label>
            <button type="button" class="studio-upload-btn" data-studio-upload-trigger aria-label="Upload artwork — choose a file">
              <span class="upload-glyph" aria-hidden="true">↑</span>
              <span class="upload-copy">Choose a file<em>or drag &amp; drop onto the stage</em></span>
            </button>
            <input type="file" class="studio-input" id="studio-art" data-studio-art accept="image/png,image/jpeg,image/svg+xml" hidden />
            <p class="studio-art-name" data-studio-art-name hidden></p>
            <p class="studio-hint">PNG/SVG under 1.5 MB · 300 DPI preferred</p>
          </div>
          <div class="studio-field">
            <label class="studio-label" for="studio-size-pick">Size</label>
            <select id="studio-size-pick" class="studio-select" data-studio-size ${p ? "" : "disabled"}>
              ${p ? p.sizes.map((s, i) => `<option value="${esc(s)}"${i === 0 ? " selected" : ""}>${esc(s)}</option>`).join("") : '<option value="">Pick a product</option>'}
            </select>
          </div>
          ${p && p.colorOptions ? `<div class="studio-field studio-field-color" data-studio-color-field>
            <span class="studio-label">Color</span>
            <div class="studio-color-row" data-studio-color role="radiogroup" aria-label="Color — swap the knit color to preview the design">
              ${p.colorOptions.map((c) => `<button type="button" class="studio-color-swatch${c.id === p.defaultColor ? " is-active" : ""}" role="radio" aria-checked="${c.id === p.defaultColor}" aria-label="${esc(c.name)}" title="${esc(c.name)}" data-studio-color-id="${esc(c.id)}" style="background:${esc(c.hex)}"></button>`).join("")}
            </div>
            <p class="studio-color-name" data-studio-color-name>${esc((p.colorOptions.find((c) => c.id === p.defaultColor) || {}).name || "")}</p>
          </div>` : ""}
          <div class="studio-field">
            <span class="studio-label">Layers</span>
            <ul class="studio-layer-list" data-studio-layer-list aria-label="Layers"></ul>
          </div>
        </div>
        <div class="studio-panel-step" data-studio-step-body="2" hidden>
          <span class="studio-field-label">Quantity</span>
          <div class="studio-qty">
            <button type="button" class="pf-step" data-studio-qty-minus>−</button>
            <input type="number" class="studio-qty-num" data-studio-qty min="1" value="1" />
            <button type="button" class="pf-step" data-studio-qty-plus>+</button>
          </div>
          <div class="studio-bulk" data-studio-bulk></div>
        </div>
        <div class="studio-panel-step" data-studio-step-body="3" hidden>
          <span class="studio-field-label">Proof — free preview</span>
          <div class="studio-proof" data-studio-proof>
            <div class="studio-proof-canvas-wrap" data-studio-proof-wrap>
              <img class="studio-proof-img" data-studio-proof-img alt="Your proof — design on the product" hidden />
              <div class="studio-proof-empty" data-studio-proof-empty>
                <span class="studio-proof-glyph" aria-hidden="true">✓</span>
                <strong>No proof yet</strong>
                <em>The proof renders automatically as soon as you reach this step — or hit Generate.</em>
              </div>
            </div>
            <div class="studio-proof-actions">
              <button type="button" class="studio-btn studio-btn-primary" data-studio-proof-regen>Regenerate</button>
              <a class="studio-btn studio-btn-ghost" data-studio-proof-download href="#" download="makemerch-proof.png" hidden>Download proof</a>
            </div>
            <p class="studio-proof-note" data-studio-proof-status>Rendering your design as a flat preview — same garment, same color, same font. Free — no charge.</p>
          </div>
        </div>
        <div class="studio-panel-step" data-studio-step-body="4" hidden>
          <div class="studio-review-proof" data-studio-review-proof hidden>
            <img data-studio-review-proof-img alt="Your free proof" />
            <div class="studio-review-proof-copy">
              <strong>Free proof</strong>
              <a href="#" data-studio-review-proof-link download="makemerch-proof.png">Download</a>
            </div>
          </div>
          <ul class="studio-review" data-studio-review>
            <li><span>Product</span><strong data-studio-review-product>${p ? esc(p.name) : "—"}</strong></li>
            <li><span>Size</span><strong data-studio-review-size>${p ? esc(p.sizes[0]) : "—"}</strong></li>
            <li><span>Design</span><strong data-studio-review-design>Untitled design</strong></li>
            <li><span>Quantity</span><strong data-studio-review-qty>1</strong></li>
            <li><span>Unit</span><strong data-studio-review-unit>$0.00</strong></li>
            <li><span>Total</span><strong data-studio-review-total>$0.00</strong></li>
          </ul>
        </div>
        <div class="studio-panel-foot">
          <span class="studio-save-status" data-studio-save-status role="status">Auto-saves as you edit</span>
          <span class="studio-total-label">Your total</span>
          <strong class="studio-total" data-studio-total>$0.00</strong>
          <span class="studio-per" data-studio-per>$0.00 / unit</span>
          <button type="button" class="studio-btn studio-btn-primary studio-panel-cta" data-studio-next>Next →</button>
        </div>
      </aside>
    </div>
    <script type="application/json" id="studio-data">${JSON.stringify({
      products: products.map((p) => ({
        slug: p.slug, name: p.name, category: p.category, supplier: p.supplier, tag: p.tag, image: p.image, displayImage: p.displayImage || null, studioImage: p.studioImage || p.image,
        blankStudio: p.blankStudio === true,
        colorOptions: p.colorOptions || null, defaultColor: p.defaultColor || null,
        basePrice: p.basePrice, margin: p.margin, minQty: p.minQty, sizes: p.sizes, sizesNote: p.sizesNote,
        bulkTiers: p.bulkTiers, description: p.description, designArea: designArea(p),
        printAreas: printAreas(p),
      })),
      initial: { slug: p ? p.slug : null, explicit: explicitId !== null },
    }).replace(/</g, "\\u003c")}</script>
  </main>`;
}

export function cart(url) {
  const q = url?.searchParams;
  const promo = q?.get("promo");
  return `<main id="main" class="cart-page">
    <section class="cart-head">
      <h1>Your cart</h1>
      <p>Canada-wide shipping · GST/HST/PST calculated at checkout · CAD pricing</p>
    </section>
    <div class="cart-layout">
      <div class="cart-lines" id="cart-lines" aria-live="polite"></div>
      <aside class="cart-summary">
        <h2>Order summary</h2>
        <div class="summary-row"><span>Subtotal</span><strong id="cart-subtotal">$0.00</strong></div>
        <div class="summary-row"><span>Bulk discount</span><strong id="cart-discount">−$0.00</strong></div>
                <div class="summary-row summary-est"><span>Tax estimate (GST/HST/PST)</span><strong id="cart-tax">$0.00</strong></div>
        <div class="summary-total"><span>Estimated total</span><strong id="cart-total">$0.00 CAD</strong></div>
        <p class="cart-tax-note">${esc(TAX.note)}</p>
        <form class="promo-form" id="promo-form">
          <label for="promo-input">Promo code</label>
          <div class="promo-row">
            <input type="text" id="promo-input" name="promo" placeholder="e.g. WELCOME10" value="${esc(promo || "")}" />
            <button type="submit">Apply</button>
          </div>
          <p class="promo-hint" id="promo-hint">${promo ? "Code applied" : "Try WELCOME10 for 10% off your first order"}</p>
        </form>
        <a href="/checkout" class="btn btn-primary cart-checkout" id="cart-checkout">Checkout →</a>
        <a href="/shop" class="cart-continue">← Continue shopping</a>
      </aside>
    </div>
  </main>`;
}

export function checkout(url) {
  const stripeOn = Boolean(process.env.STRIPE_SECRET_KEY);
  return `<main id="main" class="checkout-page">
    <section class="checkout-head">
      <span class="section-kicker">Checkout</span>
      <h1>Secure checkout</h1>
      <p>Pay by Stripe or PayPal. Canada-wide shipping, no surprise duties.</p>
    </section>
    <form class="checkout-form" id="checkout-form">
      <div class="checkout-grid">
        <div class="checkout-col">
          <h2>Contact</h2>
          <div class="field"><label for="co-email">Email</label><input type="email" id="co-email" name="email" required autocomplete="email" inputmode="email" placeholder="you@email.ca" /></div>
          <h2>Shipping</h2>
          <div class="field split">
            <div><label for="co-first">First name</label><input type="text" id="co-first" name="firstName" required autocomplete="given-name" /></div>
            <div><label for="co-last">Last name</label><input type="text" id="co-last" name="lastName" required autocomplete="family-name" /></div>
          </div>
          <div class="field"><label for="co-address">Address</label><input type="text" id="co-address" name="address1" required autocomplete="address-line1" placeholder="Street, Unit" /></div>
          <div class="field split">
            <div><label for="co-city">City</label><input type="text" id="co-city" name="city" required autocomplete="address-level2" placeholder="Toronto" /></div>
            <div><label for="co-province">Province</label><select id="co-province" name="province" required autocomplete="address-level1">${provinceListHtml()}</select></div>
          </div>
          <div class="field split">
            <div><label for="co-zip">Postal code</label><input type="text" id="co-zip" name="zip" required autocomplete="postal-code" inputmode="text" placeholder="M5V 1A1" /></div>
            <div><label for="co-phone">Phone (optional)</label><input type="tel" id="co-phone" name="phone" autocomplete="tel" inputmode="tel" /></div>
          </div>
          <h2>Payment</h2>
          <label class="pay-method"><input type="radio" name="method" value="stripe" ${stripeOn ? "checked" : ""} /><span class="pay-info"><strong>Card</strong><small>Stripe · Cards</small></span><span class="pay-mark">STRIPE</span></label>
          <label class="pay-method"><input type="radio" name="method" value="paypal" ${!stripeOn ? "checked" : ""} /><span class="pay-info"><strong>PayPal</strong><small>Secure · PayPal</small></span><span class="pay-mark">PayPal</span></label>
        </div>
        <aside class="checkout-summary">
          <h2>Order</h2>
          <div id="checkout-lines"></div>
          <div class="summary-row"><span>Subtotal</span><strong id="co-subtotal">$0.00</strong></div>
          <div class="summary-row summary-est"><span>Tax estimate</span><strong id="co-tax">$0.00</strong></div>
          <div class="summary-total"><span>Estimated total</span><strong id="co-total">$0.00 CAD</strong></div>
          <button type="submit" class="btn btn-primary checkout-submit" id="checkout-submit">Pay securely →</button>
          <p class="checkout-secure">🔒 Secured by Stripe · Nothing charges until you confirm</p>
          ${stripeOn ? "" : `<div class="demo-banner"><strong>Demo mode</strong><span>Add STRIPE_SECRET_KEY to .env to take real payments.</span></div>`}
        </aside>
      </div>
    </form>
  </main>`;
}

function provinceListHtml() {
  const list = ["Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia", "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"];
  return list.map((p) => `<option value="${p}">${p}</option>`).join("");
}

export function order(url, record) {
  const id = url?.searchParams?.get("id");
  const paid = url?.searchParams?.get("paid") === "1";
  const method = record?.method || "stripe";
  const methodLabel = method === "paypal" ? "PayPal" : "Stripe";
  const subtotal = record ? Math.round((record.subtotal || 0) * 100) / 100 : 0;
  const total = record ? Math.round((record.total || 0) * 100) / 100 : 0;
  return `<main id="main" class="order-page">
    <section class="order-head">
      <span class="order-check">✓</span>
      <h1>${paid ? "Payment received" : "Order confirmed"}</h1>
      <p>Thank you — your custom merch is on the way.</p>
      ${id ? `<p class="order-id">Order <strong>${esc(id)}</strong> · ${esc(methodLabel)}</p>` : ""}
    </section>
    ${record ? `<section class="section" aria-label="Order details"><div class="order-card order-card-items">
      <h2>Order summary</h2>
      <ul class="order-items">${(record.items || []).map((i) => `<li>${i.designImagePath ? `<img class="order-line-design" src="${esc(i.designImagePath)}" alt="" loading="lazy" />` : ""}<span>${esc(i.name || "Order line")} ×${i.qty}${i.design ? ` · <em>${esc(i.design)}</em>` : ""}${i.colorName ? ` · ${esc(i.colorName)}` : ""}${i.size ? ` · Size ${esc(i.size)}` : ""}</span><strong>${moneyFromCad(i.total || 0)} CAD</strong></li>`).join("")}</ul>
      ${(record.items || []).some((i) => i.proofImagePath) ? `<div class="order-proof"><h3>Free proof</h3><ul class="order-proof-list">${(record.items || []).filter((i) => i.proofImagePath).map((i) => `<li><img src="${esc(i.proofImagePath)}" alt="Proof for ${esc(i.name || "order line")}" loading="lazy" /><span>${esc(i.name || "Order line")}</span></li>`).join("")}</ul><p class="order-proof-note">Generated in the Design Studio — free, no charge.</p></div>` : ""}
      <div class="summary-row"><span>Subtotal</span><strong>${moneyFromCad(subtotal)} CAD</strong></div>
      <div class="summary-row summary-est"><span>Status</span><strong>${record.status === "demo" ? "Demo order" : record.status}</strong></div>
      <div class="summary-total"><span>Total</span><strong>${moneyFromCad(total)} CAD</strong></div>
      <p class="order-meta">Estimated tax included where required · Final tax is confirmed at checkout.</p>
    </div></section>` : ""}
    <section class="section" aria-label="Order details">
      <div class="order-card">
        <h2>What happens next</h2>
        <ol class="order-steps">
          <li><strong>Print &amp; proof</strong><span>Your design gets printed and proofed.</span></li>
          <li><strong>Pack &amp; ship</strong><span>Ships Canada-wide in 2–5 business days.</span></li>
          <li><strong>Track</strong><span>You can track your order from the Track page.</span></li>
        </ol>
        <a href="/track" class="btn btn-primary">Track your order</a>
      </div>
    </section>
  </main>`;
}

export function help() {
  return `<main id="main" class="help-page">
    <section class="help-head">
      <span class="section-kicker">Help</span>
      <h1>FAQ &amp; support</h1>
      <p>Answers to the questions we hear most often.</p>
    </section>
    <section class="section">
      <div class="faq-group" id="shipping">
        <h2>Shipping</h2>
        <div class="faq-item"><button class="faq-q">How long does shipping take?</button><div class="faq-a">2–5 business days, Canada-wide.</div></div>
        <div class="faq-item"><button class="faq-q">Do I have to pay duties or taxes?</button><div class="faq-a">No tariffs — shipping from Canada, no surprise customs or duties. GST/HST/PST is estimated at checkout and confirmed on the order.</div></div>
      </div>
      <div class="faq-group" id="tax">
        <h2>Tax (GST/HST/PST)</h2>
        <div class="faq-item"><button class="faq-q">How is tax calculated?</button><div class="faq-a">The site shows a GST/HST/PST estimate at checkout. The exact rate depends on your province and the item — it is confirmed on the order page.</div></div>
        <div class="faq-item"><button class="faq-q">Do you charge GST on everything?</button><div class="faq-a">Canada-wide orders are charged based on your province. Canadian orders are tax-inclusive where required — the final amount is confirmed at checkout.</div></div>
      </div>
      <div class="faq-group" id="design">
        <h2>Design &amp; artwork</h2>
        <div class="faq-item"><button class="faq-q">What file format do you need?</button><div class="faq-a">Vector art preferred (AI, EPS, PDF, SVG). 300 DPI PNG or higher.</div></div>
        <div class="faq-item"><button class="faq-q">What if my design is missing?</button><div class="faq-a">Upload it in the Design Studio, or we flag it before ordering — no silent failures.</div></div>
      </div>
      <div class="faq-group" id="orders">
        <h2>Orders</h2>
        <div class="faq-item"><button class="faq-q">Do I need a minimum quantity?</button><div class="faq-a">No — no minimums. Order one item or a hundred.</div></div>
        <div class="faq-item"><button class="faq-q">How do I track my order?</button><div class="faq-a">Use the Track page with your order number. We send you a tracking update after printing.</div></div>
      </div>
      <div class="faq-group" id="payment">
        <h2>Payment</h2>
        <div class="faq-item"><button class="faq-q">What payment methods do you accept?</button><div class="faq-a">Stripe (cards) and PayPal. That's it — no other methods.</div></div>
        <div class="faq-item"><button class="faq-q">Do you charge CAD?</button><div class="faq-a">Yes — every price is CAD, no tariffs, no surprises.</div></div>
      </div>
    </section>
  </main>`;
}

export function contact() {
  return `<main id="main" class="contact-page">
    <section class="contact-head">
      <span class="section-kicker">Contact</span>
      <h1>Talk to us</h1>
      <p>Questions about an order, a design, or a bulk run? We&rsquo;re here.</p>
    </section>
    <section class="section">
      <form class="contact-form" id="contact-form">
        <div class="field split">
          <div><label for="cf-first">First name</label><input type="text" id="cf-first" required autocomplete="given-name" placeholder="First" /></div>
          <div><label for="cf-last">Last name</label><input type="text" id="cf-last" required autocomplete="family-name" placeholder="Last" /></div>
        </div>
        <div class="field"><label for="cf-email">Email</label><input type="email" id="cf-email" required autocomplete="email" inputmode="email" placeholder="you@email.ca" /></div>
        <div class="field"><label for="cf-subject">Subject</label><input type="text" id="cf-subject" required placeholder="Order, design, or something else" /></div>
        <div class="field"><label for="cf-message">Message</label><textarea id="cf-message" required placeholder="Tell us what you need…"></textarea></div>
        <button type="submit" class="btn btn-primary">Send message →</button>
      </form>
    </section>
  </main>`;
}

export function track(url) {
  return `<main id="main" class="track-page">
    <section class="track-head">
      <span class="section-kicker">Track</span>
      <h1>Track your order</h1>
      <p>Enter your order number to see status.</p>
    </section>
    <section class="section">
      <form class="track-form" id="track-form">
        <input type="text" id="track-input" placeholder="MM-20261217-ABC1" required autocomplete="off" />
        <button type="submit" class="btn btn-primary">Track</button>
      </form>
      <div class="track-result" id="track-result" hidden></div>
    </section>
  </main>`;
}

export function notFound() {
  return `<main id="main" class="notfound">
    <h1>404</h1>
    <p>That page doesn&rsquo;t exist.</p>
    <a href="/" class="btn btn-primary">Back to the homepage</a>
  </main>`;
}
