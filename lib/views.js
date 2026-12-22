// MakeMerch — view facade: wraps page bodies in the HTML shell (SEO, nav, footer).
import { statSync } from "node:fs";
import { esc, nav, footer } from "./ui.js";
import { home, shop, product, studio, cart, checkout, order, help, contact, track, notFound } from "./pages.js";
import { products, SIZE_PRICES } from "./catalog.js";

// Cache-busting asset version — changes on every deploy, so browsers never
// serve a stale site.js/site.css after an update.
const ASSET_VERSION = (() => {
  try {
    const mtime = Math.max(statSync("public/js/site.js").mtimeMs, statSync("public/css/site.css").mtimeMs);
    return String(Math.floor(mtime));
  } catch { return ""; }
})();

// Computed per-request (not import-time) so the injected JSON reflects the
// live catalog — including real Print Geek products merged in at startup.
function catalogData() {
  return JSON.stringify(products.map((p) => ({
    slug: p.slug, name: p.name, category: p.category, supplier: p.supplier, image: p.image,
    basePrice: p.basePrice, margin: p.margin, minQty: p.minQty, sizes: p.sizes, sizesNote: p.sizesNote,
    bulkTiers: p.bulkTiers, description: p.description, samplePricing: p.samplePricing || false,
    sizePrices: SIZE_PRICES[p.slug] || null, colorOptions: p.colorOptions || null, defaultColor: p.defaultColor || null,
  }))).replace(/</g, "\\u003c");
}

export const views = {
  home, shop, product, studio, cart, checkout, order, help, contact, track,
};

export { home, shop, product, studio, cart, checkout, order, help, contact, track, notFound };

export function render(body, { title = "MakeMerch — Custom apparel & promotional merchandise", description = "Canada's hands-off custom apparel and promotional merchandise. Available in Canada, no tariffs, no minimums.", canonical = "/" } = {}) {
  const base = process.env.BASE_URL || "https://makemerch.ca";
  const url = new URL(canonical, base);
  const origin = url.origin;
  const path = url.pathname + url.search;
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(url.href)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="MakeMerch" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(url.href)}" />
  <meta property="og:image" content="${esc(origin + "/assets/og.png")}" />
  <meta property="og:image:alt" content="MakeMerch — custom, available-in-Canada apparel and merch. Available in Canada, no tariffs." />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(origin + "/assets/og.png")}" />
  <link rel="icon" href="/assets/favicon.png" type="image/png" />
  <meta name="theme-color" content="#1d2b4a" />
  <meta property="article:published_time" content="2026-12-17" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="stylesheet" href="/css/site.css?v=${ASSET_VERSION}" />
  <script>window.__MM_CATALOG__ = ${catalogData()};</script>
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "MakeMerch",
    "url": "https://makemerch.ca",
    "description": "Canada's hands-off custom apparel and promotional merchandise. Available in Canada, no tariffs.",
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "CA",
    },
  }).replace(/</g, "\\u003c")}</script>
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "MakeMerch",
    "url": "https://makemerch.ca",
  }).replace(/</g, "\\u003c")}</script>
</head>
<body class="site-body">
  ${nav(path.startsWith("/shop") ? (new URL("https://makemerch.ca" + path).searchParams.get("category") || "all") : "")}
  ${body}
  ${footer()}
  <script src="/js/site.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}
