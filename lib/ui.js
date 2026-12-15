// Shared chrome and small presentational helpers.
import { PRODUCTS, CATEGORIES, RATINGS } from "./catalog.js";
import { money } from "./pricing.js";
import { mockup } from "./mockups.js";

export const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const art = (name) => `/assets/stickers/${esc(name)}.svg`;

const NAV_PRODUCTS = [
  { cat: "stickers", label: "Stickers", items: PRODUCTS.filter((p) => p.category === "stickers") },
  { cat: "apparel", label: "Apparel", items: PRODUCTS.filter((p) => p.category === "apparel") },
  { cat: "drinkware", label: "Mugs", items: PRODUCTS.filter((p) => p.category === "drinkware") },
  { cat: "prints", label: "Posters", items: PRODUCTS.filter((p) => p.category === "prints") },
  { cat: "pins", label: "Pins", items: PRODUCTS.filter((p) => p.category === "pins") },
  { cat: "keychains", label: "Keychains", items: PRODUCTS.filter((p) => p.category === "keychains") },
];

export const stars = (rating = RATINGS.score, cls = "") => {
  const full = Math.round(rating);
  return `<span class="stars ${cls}" aria-label="${rating} out of 5">${"★".repeat(full)}<span class="stars-off">${"★".repeat(5 - full)}</span></span>`;
};

export function logo(size = "") {
  return `<a class="logo ${size}" href="/" aria-label="MAKEMERCH home">
    <span class="logo-plate">
      <span class="logo-star">✶</span><span class="logo-word">MAKEMERCH</span>
    </span>
    <span class="logo-sub">CUSTOM PRINT · EST. GOLD ERA</span>
  </a>`;
}

export function marquee(items, cls = "") {
  const run = items.map((t) => `<span class="mq-item">${t}</span><span class="mq-dot">✶</span>`).join("");
  return `<div class="marquee ${cls}" aria-hidden="true"><div class="marquee-track">${run}${run}</div></div>`;
}

export function nav() {
  const shopMenu = NAV_PRODUCTS.filter((g) => g.items.length)
    .map(
      (g) => `<div class="menu-col">
        <a class="menu-head" href="/shop?c=${g.cat}">${g.label}</a>
        ${g.items
          .slice(0, 6)
          .map((p) => {
            // Tees: a plain hyperlink to the selection — no price in the menu.
            if (p.slug === "tour-tees") return `<a class="menu-item" href="/tees"><span>Tees</span></a>`;
            return `<a class="menu-item" href="/shop/${p.slug}"><span>${esc(p.nav)}</span><em>${esc(p.from)}</em></a>`;
          })
          .join("")}
      </div>`
    )
    .join("");

  return `<header class="nav" id="nav">
    <div class="nav-inner">
      ${logo()}
      <nav class="nav-links" aria-label="Main">
        <div class="nav-shop">
          <button class="nav-link nav-link-shop" aria-expanded="false" aria-controls="shop-menu">Shop <span class="chev">▾</span></button>
          <div class="menu" id="shop-menu">
            <div class="menu-grid">${shopMenu}</div>
            <div class="menu-foot">
              <span class="menu-note">Free proofs, free shipping, 10-piece minimum.</span>
              <a class="link-arrow" href="/shop">See every format →</a>
            </div>
          </div>
        </div>
        <a class="nav-link" href="/design">Design</a>
        <a class="nav-link" href="/samples">Samples</a>
        <a class="nav-link" href="/help">Help</a>
      </nav>
      <div class="nav-actions">
        <a class="nav-ghost" href="/track">Track order</a>
        <a class="cart-btn" href="/cart" aria-label="Cart">
          <span class="cart-icon" aria-hidden="true">▣</span>
          <span class="cart-label">Cart</span>
          <span class="cart-count" data-cart-count>0</span>
        </a>
        <a class="btn btn-primary btn-sm nav-cta" href="/shop/die-cut-stickers">Start your run →</a>
      </div>
      <button class="nav-burger" aria-label="Menu" aria-expanded="false" data-burger>
        <span></span><span></span><span></span>
      </button>
    </div>
    <div class="nav-mobile" data-mobile-menu>
      ${NAV_PRODUCTS.map((g) => `<a href="/shop?c=${g.cat}">${g.label}</a>`).join("")}
      <a href="/design">Design</a>
      <a href="/samples">Samples</a>
      <a href="/help">Help</a>
      <a href="/track">Track order</a>
    </div>
  </header>`;
}

const FOOT_COLS = [
  {
    h: "Shop",
    links: [
      ["/shop", "All products"],
      ["/shop/hoodies", "Hoodies"],
      ["/tees", "Tees"],
      ["/shop/caps", "Caps"],
      ["/shop/mugs", "Mugs"],
      ["/shop/posters", "Posters"],
    ],
  },
  {
    h: "Merch",
    links: [
      ["/samples", "Sample pack"],
      ["/shop/sticker-packs", "Retail packs"],
      ["/shop/roll-labels", "Roll labels"],
      ["/crew-pass", "Crew pass"],
      ["/design", "Design studio"],
    ],
  },
  {
    h: "Help",
    links: [
      ["/help", "Help center"],
      ["/help#files", "File setup"],
      ["/help#shipping", "Shipping"],
      ["/help#returns", "Returns & reprints"],
      ["/track", "Track an order"],
      ["/contact", "Contact"],
    ],
  },
  {
    h: "Wholesale",
    links: [
      ["/#wholesale", "Wholesale & your run size"],
      ["/contact", "Email the crew"],
      ["mailto:crew@makemerch.ca", "crew@makemerch.ca"],
    ],
  },
];

export function footer() {
  return `<footer class="footer">
    <div class="footer-marquee">${marquee([
      "FREE WORLDWIDE SHIPPING",
      "HUMAN PROOFS IN 4 HOURS",
      "4-DAY TURNAROUND",
      "NO SETUP FEES",
      "PRINTED IN CANADA",
    ])}</div>
    <div class="footer-main">
      <div class="footer-brand">
        ${logo("logo-lg")}
        <p class="footer-blurb">Custom stickers, labels and merch for people who make records. Gold-era print quality, modern turnaround.</p>
        <div class="footer-badges">
          <span class="pay-badge pay-badge-alt">Payments by Stripe</span>
          <span class="pay-badge pay-badge-alt">PayPal</span>
        </div>
      </div>
      <div class="footer-cols">
        ${FOOT_COLS.map(
          (c) => `<div class="footer-col"><h4>${c.h}</h4>${c.links
            .map(([href, label]) => `<a href="${href}">${label}</a>`)
            .join("")}</div>`
        ).join("")}
        <div class="footer-col footer-col-news">
          <h4>Get on the list</h4>
          <p class="footer-news-copy">Drop dates, restocks and one discount code a month. No spam, no skips.</p>
          <form class="news-form" data-newsletter>
            <input type="email" name="email" placeholder="you@studio.com" aria-label="Email address" required />
            <button class="btn btn-acid btn-sm" type="submit">Join</button>
          </form>
          <p class="news-note" data-news-note role="status"></p>
        </div>
      </div>
    </div>
    <div class="footer-legal">
      <span>© ${new Date().getFullYear()} MAKEMERCH — makemerch.ca</span>
      <span class="footer-legal-links">
        <a href="/help#terms">Terms</a><a href="/help#privacy">Privacy</a><a href="/help#returns">Reprints</a>
      </span>
      <span class="footer-made">Printed loud in Canada <span class="dot">•</span> Ships worldwide</span>
    </div>
  </footer>`;
}

const SITE_URL = "https://makemerch.ca";
const SITE_NAME = "MAKEMERCH";
const SITE_DESC = "Custom stickers, hoodies and merch for people who make records.";
const SITE_OGPIC = SITE_URL + "/assets/mockups/die-cut-stickers.jpg";

export function layout({ title, description = "", body = "", page = "", path = "/" }) {
  const canonicalPath = (path && path.startsWith("/") ? path : "/").replace(/\/$/, "") || "/";
  const canonicalUrl = `${SITE_URL}${canonicalPath === "/" ? "/" : canonicalPath}`;
  const jsonLd = JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": SITE_NAME,
      "url": SITE_URL,
      "logo": SITE_URL + "/favicon.svg",
      "description": SITE_DESC,
      "slogan": "Made for people who make records",
      "contactPoint": { "@type": "ContactPoint", "contactType": "customer service", "availableLanguage": ["English"] },
    },
    { "@context": "https://schema.org", "@type": "WebSite", "name": SITE_NAME, "url": SITE_URL },
  ]).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="theme-color" content="#12100E" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="preload" href="/assets/fonts/anton-400.woff2" as="font" type="font/woff2" crossorigin />
${canonicalPath === "/" ? `<link rel="preload" href="/assets/mockups/die-cut-stickers.jpg" as="image" fetchpriority="high" />` : ""}
<link rel="stylesheet" href="/css/site.css" />
<link rel="canonical" href="${canonicalUrl}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:url" content="${canonicalUrl}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${SITE_OGPIC}" />
<meta property="og:image:width" content="1024" />
<meta property="og:image:height" content="1024" />
<meta property="og:image:alt" content="MAKEMERCH — custom stickers and merch for people who make records" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${SITE_OGPIC}" />
<script type="application/ld+json">${jsonLd}</script>
</head>
<body class="page-${esc(page)}">
  <a class="skip" href="#main">Skip to content</a>
  <div class="grain" aria-hidden="true"></div>
  ${nav()}
  <main id="main">${body}</main>
  ${footer()}
  <div class="sticky-cta" data-sticky-cta>
    <a class="sticky-cta-main" href="/shop/die-cut-stickers"><strong>Start your run</strong><span>die cut stickers · from $14 / 10</span></a>
    <a class="sticky-cta-cart" href="/cart" aria-label="Cart"><span class="sticky-cta-label">Cart</span><span class="sticky-cta-count" data-cart-count>0</span></a>
  </div>
  <div class="toast" data-toast role="status" aria-live="polite"></div>
  <script>window.__SITE__ = { paypal: ${JSON.stringify(process.env.PAYPAL_CLIENT_ID ? "live" : "demo")} };</script>
  <script type="module" src="/js/site.js"></script>
</body>
</html>`;
}

// Ties the tees link to the selection page; the curated buy page stays at /shop/tour-tees.
export function productUrl(slug) {
  return slug === "tour-tees" ? "/tees" : `/shop/${esc(slug)}`;
}

export function productCard(p, i = 0) {
  const tilt = [-2.2, 1.6, -1.2, 2.4, -1.8, 1.1][i % 6];
  return `<a class="pcard" href="${productUrl(p.slug)}" style="--tilt:${tilt}deg">
    <div class="pcard-art">
      ${p.badge ? `<span class="pcard-badge">${esc(p.badge)}</span>` : ""}
      <img src="${mockup(p.slug) || art(p.art)}" alt="${esc(p.name)} with MAKEMERCH logo" loading="lazy" width="400" height="400" />
    </div>
    <div class="pcard-body">
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.short)}</p>
      <div class="pcard-foot">
        <span class="pcard-price">${esc(p.from)}</span>
        <span class="pcard-go">Shop →</span>
      </div>
    </div>
  </a>`;
}

export const REVIEW_DATA = [
  { name: "Marco Vex", role: "Artist · Atlanta", text: "Ordered 500 die cuts for a tape release. Proof came back in three hours with the bleed fixed. Sold out the run at the show.", stars: 5 },
  { name: "DJ Sable", role: "DJ · Chicago", text: "The glitter laminate is unreal. No shedding in the record bag, and it catches every light in the booth.", stars: 5 },
  { name: "Rell", role: "Producer · Queens", text: "Ten sticker minimum is the whole reason I f* with these guys. Test a design before you press 1,000.", stars: 5 },
  { name: "Nesto", role: "Label owner · LA", text: "We run every release through makemerch now. Roll labels for the vinyl sleeves, die cuts for the promo packs.", stars: 5 },
  { name: "Ada Miles", role: "Tour manager", text: "Bumper stickers held through a 34-city run on the van. Rain, sun, truck stops. Still on there.", stars: 5 },
  { name: "Big Lou", role: "Merch · Detroit", text: "Sticker packs at $39 for 50 is the best margin on my table. Sell them for $15 and they're gone by the second song.", stars: 5 },
  { name: "Priya K.", role: "Designer", text: "The proof team actually knows print. They caught a white-ink problem on my clear stickers before I paid for it.", stars: 5 },
  { name: "T. Boone", role: "Manager · Houston", text: "Free shipping on a 25 piece order is ridiculous. Turnaround was four days like it says.", stars: 5 },
  { name: "K. Rowe", role: "Singer · Toronto", text: "Ordered the sample pack on a Sunday, had it Wednesday. Ordered 250 a week later and matched the color exactly.", stars: 5 },
];

export function reviewCard(r) {
  const initials = r.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return `<figure class="review">
    <div class="review-top">${stars(r.stars)}<span class="review-verified">VERIFIED ORDER</span></div>
    <blockquote>“${esc(r.text)}”</blockquote>
    <figcaption><span class="review-avatar" aria-hidden="true">${esc(initials)}</span><span><strong>${esc(r.name)}</strong><em>${esc(r.role)}</em></span></figcaption>
  </figure>`;
}

export const FAQ_DATA = [
  {
    q: "What is a die cut sticker?",
    a: "A die cut is cut through the vinyl and the backing to the exact outline of your art, so there's no border around it. Ours print on 3.2 mil white vinyl with a UV laminate and hold up outdoors for 4+ years.",
  },
  {
    q: "How do proofs work?",
    a: "Upload your file at checkout and a human checks bleed, cut lines, color and spelling. You get a digital proof by email within about 4 hours, and we revise it until you approve. Nothing prints before you say go.",
  },
  {
    q: "What's the smallest order?",
    a: "Stickers start at 10 per design. Labels at 250 and pin buttons/enamel pins at 25. Apparel, mugs, posters, caps, beanies, phone cases, keychains and sample packs have no minimum. Prices drop at every quantity break, and the matrix on each product page shows the exact number.",
  },
  {
    q: "How fast is turnaround and shipping?",
    a: "Production is 4 business days after you approve the proof. Shipping is free worldwide and tracked. Most US orders land 2–3 days after they ship.",
  },
  {
    q: "What file should I send?",
    a: "Vector (AI, EPS, PDF or SVG) with fonts outlined is ideal. 300 DPI PNG with a transparent background works for most art. Add 1/8\" bleed and keep important details 1/8\" from the cut line.",
  },
  {
    q: "Can I reorder the exact same stickers?",
    a: "Yes. Your proof and print file stay on your order, so reorders skip setup and go straight to press. Use the reorder link on your order page.",
  },
  {
    q: "Do you do wholesale for labels and crews?",
    a: "Yes — roll labels, retail sticker packs and tour bundles all price at wholesale at volume. Email the crew with your run size and we'll quote it.",
  },
  {
    q: "What if something arrives wrong?",
    a: "Send a photo within 30 days. If it's our print or our cut, we reprint and reship it free. If the art was the problem, we'll reprint at cost and tell you exactly what to change.",
  },
];

export function faq(items = FAQ_DATA, idPrefix = "faq") {
  return `<div class="faq" data-faq>
    ${items
      .map(
        (f, i) => `<div class="faq-item">
      <button class="faq-q" aria-expanded="false" aria-controls="${idPrefix}-${i}">
        <span>${esc(f.q)}</span><span class="faq-plus" aria-hidden="true">+</span>
      </button>
      <div class="faq-a" id="${idPrefix}-${i}" hidden><p>${esc(f.a)}</p></div>
    </div>`
      )
      .join("")}
  </div>`;
}

export function trustStrip() {
  return `<section class="trust" aria-label="Store promises">
    <div class="trust-item"><span class="trust-num">${RATINGS.score}</span><div><strong>${RATINGS.count} reviews</strong><span>${RATINGS.wouldOrderAgain}% would order again</span></div></div>
    <div class="trust-item"><span class="trust-num">4</span><div><strong>day turnaround</strong><span>after proof approval</span></div></div>
    <div class="trust-item"><span class="trust-num">$0</span><div><strong>shipping, worldwide</strong><span>tracked, no minimum</span></div></div>
    <div class="trust-item"><span class="trust-num">10</span><div><strong>piece minimum</strong><span>test before you press</span></div></div>
  </section>`;
}

export { NAV_PRODUCTS, CATEGORIES, money };
