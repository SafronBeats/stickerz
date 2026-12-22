// MakeMerch — shared UI helpers: esc, brand, nav, footer, payment badges.
import { sizePrice, minSizePrice } from "./catalog.js";

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function logo(size = 20) {
  return `<span class="brand" aria-label="MakeMerch"><img class="brand-icon" src="/assets/favicon.png" width="${size}" height="${size}" alt="" /><span class="brand-word">Make<em>Merch</em></span></span>`;
}

export function nav(active = "") {
  const cat = [
    { key: "apparel", name: "Apparel" },
    { key: "headwear", name: "Headwear" },
    { key: "stickers", name: "Stickers" },
  ];
  return `<header class="site-header">
    <div class="promo-bar"><span class="promo-text">Canada's premier place to get product · Available in Canada, no tariffs</span><span class="promo-link"><a href="/help">See shipping &amp; tax</a></span></div>
    <div class="nav-shell">
      <a href="/" class="nav-logo" aria-label="MakeMerch home">${logo(22)}</a>
      <div class="nav-cats">
        ${cat.map((c) => `<a href="/shop?category=${c.key}" class="nav-cat${active === c.key ? " is-active" : ""}">${c.name}</a>`).join("")}
        <a href="/shop" class="nav-cat${active === "all" ? " is-active" : ""}">All Products</a>
      </div>
      <div class="nav-actions">
        <button class="nav-search" type="button" aria-label="Search" data-nav-search>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.8 15.8 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>
        <a href="/design" class="nav-cta">Start Designing</a>
        <a href="/cart" class="nav-cart" aria-label="Cart">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2.4l2.4 11.4h11.4l2.2-8.4H7.2"/><circle cx="10" cy="19.5" r="1.6" fill="currentColor"/><circle cx="17" cy="19.5" r="1.6" fill="currentColor"/></svg>
          <span class="cart-count" data-cart-count>0</span>
        </a>
        <button class="nav-hamburger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-drawer" data-nav-hamburger>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
        </button>
      </div>
    </div>
    <div class="nav-drawer" id="nav-drawer" data-nav-drawer hidden>
      <nav class="nav-drawer-inner" aria-label="Mobile menu">
        <form class="nav-drawer-search" action="/shop" method="get" role="search">
          <input type="search" name="q" placeholder="Search products…" aria-label="Search products" autocomplete="off" data-drawer-search />
          <button type="submit">Search</button>
        </form>
        ${cat.map((c) => `<a href="/shop?category=${c.key}" class="nav-cat nav-drawer-cat${active === c.key ? " is-active" : ""}">${c.name}</a>`).join("")}
        <a href="/shop" class="nav-cat nav-drawer-cat${active === "all" ? " is-active" : ""}">All Products</a>
        <a href="/design" class="btn btn-primary nav-drawer-cta">Start Designing</a>
      </nav>
    </div>
    <div class="nav-search-row" data-nav-search-row hidden>
      <form action="/shop" method="get" class="nav-search-form">
        <input type="search" name="q" placeholder="Search products…" aria-label="Search products" autocomplete="off" data-search-input />
        <button type="submit">Search</button>
      </form>
    </div>
  </header>`;
}

export function paymentBadges() {
  return `<div class="pay-badges" aria-label="Payment methods">
    <span class="pay-badge pay-stripe">STRIPE</span>
    <span class="pay-badge pay-paypal">PayPal</span>
    <span class="pay-badge pay-apple">Apple Pay</span>
    <span class="pay-badge pay-google">Google Pay</span>
    <span class="pay-badge pay-klarna">Klarna</span>
    <span class="pay-badge pay-link">Link</span>
  </div>`;
}

function footerNewsletter() {
  return `<div class="footer-news">
      <h3>Get 10% off your first order</h3>
      <p>Join the list — Available in Canada, no tariffs. No spam.</p>
      <form action="/api/newsletter" method="post" class="footer-news-form">
        <input type="email" name="email" placeholder="you@email.ca" aria-label="Email" required />
        <button type="submit">Sign up</button>
      </form>
    </div>`;
}

export function footer() {
  return `<footer class="site-footer">
    <div class="footer-grid">
      <div class="footer-col">
        <a href="/" class="brand brand-footer">${logo(20)}</a>
        <p class="footer-blurb">Canada&rsquo;s premier place to get product. Available in Canada, no tariffs — no minimums, no surprises.</p>
        <p class="footer-addr">Toronto, Ontario, Canada</p>
      </div>
      <div class="footer-col">
        <h4>Shop</h4>
        <a href="/shop">All products</a>
        <a href="/shop?category=apparel">Apparel</a>
        <a href="/shop?category=headwear">Headwear</a>
        <a href="/shop?category=stickers">Stickers</a>
        <a href="/shop?category=cards">Cards</a>
        <a href="/shop?category=other">Other</a>
      </div>
      <div class="footer-col">
        <h4>Support</h4>
        <a href="/help">FAQ</a>
        <a href="/track">Track order</a>
        <a href="/contact">Contact</a>
        <a href="/help#shipping">Shipping</a>
        <a href="/help#tax">Tax (GST/HST/PST)</a>
      </div>
      <div class="footer-col">
        <h4>Studio</h4>
        <a href="/design">Design Studio</a>
        <a href="/cart">Cart</a>
        <a href="/checkout">Checkout</a>
        <a href="/help">No minimums</a>
      </div>
      ${footerNewsletter()}
    </div>
    <div class="footer-bottom">
      <div class="footer-bottom-inner">
        <div class="secure-badge"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M6 10V8a6 6 0 1 1 12 0v2"/><rect x="4" y="10" width="16" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/></svg><span>Secure checkout · 256-bit SSL encryption</span></div>
        ${paymentBadges()}
        <div class="footer-bottom-right">
          <p class="footer-copy">© ${new Date().getFullYear()} MakeMerch · All rights reserved · <a href="/help">Terms</a> · <a href="/help">Privacy</a></p>
          <p class="footer-std">Canada-wide shipping · CAD pricing · GST/HST/PST calculated at checkout</p>
        </div>
      </div>
    </div>
  </footer>`;
}

export function productCard(p) {
  const price = productRetail(p);
  const img = p.image || "/assets/placeholder.svg";
  return `<a href="/shop/${p.slug}" class="card" aria-label="${esc(p.name)}">
    <div class="card-img-wrap">
      <img class="card-img" src="${img}" alt="${esc(p.name)}" loading="lazy" />
      ${p.photoHasLogo ? "" : `<span class="brand-watermark" aria-hidden="true"><img class="brand-watermark-img" src="/assets/logo-hexagon.png" alt="" /></span>`}
      ${p.samplePricing ? `<span class="card-tag card-tag-info">Sample pricing</span>` : ""}
    </div>
    <div class="card-body">
      <h3 class="card-name">${esc(p.name)}</h3>
      <p class="card-note">${esc(p.sizesNote || "")}</p>
      <div class="card-row">
        <span class="card-price">from ${price}</span>
        <span class="card-badge">No minimum</span>
      </div>
    </div>
  </a>`;
}

function productRetail(p) {
  const retail = minSizePrice(p);
  return `$${retail.toFixed(2)} CAD`;
}

export function productHero(p) {
  const price = productRetail(p);
  return `<img src="${p.image || "/assets/placeholder.svg"}" alt="${esc(p.name)}" class="product-hero-img" />`;
}
