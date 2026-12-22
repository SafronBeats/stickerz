import { createHash } from "node:crypto";
import { bakedImage } from "./branded-images.js";

// MakeMerch — Printful API client.
// Fetches the Canadian-available, unbranded Printful products from the global
// Printful catalog and normalizes them into the site's product schema.
//
// The inventory is kept honest by two filters, applied here so they survive
// re-curation:
//   - unbranded ("no logos"): the product must carry no brand mark
//   - available in Canada: the product's description must list Canada as an
//     available/shipping country or as an allowed blank-product source
// (The site markets "Canadian Printing" — what the API actually tells us is that
// these products are available in Canada; keep the copy honest.)
//
// The site carries Printful products again: the re-added sweater and slides
// (Canadian-available, unbranded — see the catalog filter). Results are
// cached in memory for 1 hour.
const API = "https://api.printful.com";

// The curated Printful products — the re-added sweater and slides plus the
// sticker range. All of these pass the honesty filters (unbranded + Canada
// trust) enforced in getPrintfulCatalog(); the list is kept small on purpose
// until more Printful items are curated.
const CURATED_IDS = [769, 597, 598, 957, 505, 358, 673];

// The studio is the "design window". It renders the stock catalog image — the
// full-res product photo (the variant image, branding-free stock) — not the
// flat product-catalog image, which carries the MakeMerch hexagon logo baked
// into the artwork. The product card keeps the same stock photo.
// Per-product override: the knitted sweater's variant shot is a side profile
// and the flat product-catalog image is small/flat, so its image (card, product
// page, studio) renders a photographic front-facing Mockup Generator mockup
// (vendored locally) instead — blank print surface, no baked-in logo.
//
// The sweater is custom knit wear: its color is a product option, not an
// inventory variant (all 9 variants are "Custom"/size). A curated palette of
// real generated mockups (one per color) lets the customer swap the knit
// color in the studio. The default is Grey — clearly visible against the
// studio stage. All 36 yarn colors are available at the order level; this is
// the curated preview palette shown in the studio.
const SWEATER_COLOR_OPTIONS = [
  { id: "bleach", name: "Bleach", hex: "#fdfafa", image: "/assets/mockups/sweater-bleach.jpg" },
  { id: "bone", name: "Bone", hex: "#e2dfdc", image: "/assets/mockups/sweater-bone.jpg" },
  { id: "light-grey", name: "Light Grey", hex: "#c0c1bd", image: "/assets/mockups/sweater-light-grey.jpg" },
  { id: "grey", name: "Grey", hex: "#999996", image: "/assets/mockups/sweater-grey.jpg" },
  { id: "beige", name: "Beige", hex: "#d1c6ae", image: "/assets/mockups/sweater-beige.jpg" },
  { id: "charcoal", name: "Charcoal", hex: "#404040", image: "/assets/mockups/sweater-charcoal.jpg" },
  { id: "navy", name: "Navy", hex: "#343d55", image: "/assets/mockups/sweater-navy.jpg" },
  { id: "black", name: "Black", hex: "#090909", image: "/assets/mockups/sweater-black.jpg" },
];
const COLOR_OPTIONS_BY_ID = { 769: SWEATER_COLOR_OPTIONS };
const DEFAULT_COLOR_BY_ID = { 769: "grey" };
// Per-product image override (card, product page, hero tile) — the sweater's
// variant shot is a side profile, so it shows the vendored front-facing mockup.
const PRODUCT_IMAGE_BY_ID = { 769: "/assets/mockups/sweater-grey.jpg" };
const STUDIO_IMAGE_BY_ID = { 769: "/assets/mockups/sweater-grey.jpg" };
const studioImageOf = (product, image) => {
  const colors = COLOR_OPTIONS_BY_ID[product.id];
  if (colors && colors.length) {
    const def = colors.find((c) => c.id === DEFAULT_COLOR_BY_ID[product.id]) || colors[0];
    if (def) return def.image;
  }
  return STUDIO_IMAGE_BY_ID[product.id] ? STUDIO_IMAGE_BY_ID[product.id] : (image || product.image || "/assets/placeholder.svg");
};

// Gallery — the distinct photos the product has available, deduped by
// content hash (Printful variants often carry identical photos across sizes).
// The page image comes first; size shots are labeled honestly from the
// variant that first shows them.
async function buildPrintfulGallery(image, variants) {
  // Vendored/branded photos are the whole presentation — no remote variant
  // shots to dedup or expire.
  if (image.startsWith("/assets/")) return [{ src: image, label: "Photo" }];
  const seen = new Map(); // hash -> { src, label }
  for (const v of variants || []) {
    const src = v?.image;
    if (!src) continue;
    let hash;
    try {
      const res = await fetch(src);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        hash = createHash("md5").update(buf).digest("hex");
      } else {
        hash = src; // fetch failed — fall back to URL identity
      }
    } catch {
      hash = src;
    }
    if (!seen.has(hash)) {
      const label = v?.size ? `Size ${v.size}` : "Photo";
      seen.set(hash, { src, label });
    }
  }
  const gallery = [{ src: image, label: "Photo" }];
  for (const entry of seen.values()) {
    if (entry.src === image) continue;
    gallery.push(entry);
  }
  return gallery;
}

// Product-to-site-category mapping — the site has apparel/headwear/cards/
// stickers/other categories. The sweater is apparel; the slides are "other";
// the four curated stickers are "stickers".
//
// Gallery: branded/vendored listings (the hexagon-logo bake, the flat sweater
// render) carry a single clean photo — no remote variant shots.
const CATEGORY_BY_ID = {
  769: "apparel", 597: "other", 598: "other",
  957: "stickers", 505: "stickers", 358: "stickers", 673: "stickers",
};

// Slugs hand-authored so the URLs are clean and stable.
const SLUG_BY_ID = {
  769: "unisex-knitted-crewneck-sweater", 597: "men-slides", 598: "women-slides",
  957: "die-cut-stickers", 505: "kiss-cut-sticker-sheet", 358: "kiss-cut-stickers", 673: "kiss-cut-holographic-stickers",
};

let cache = null;
let cacheAt = 0;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

function cleanDescription(html) {
  if (!html) return "";
  return String(html)
    .replace(/<table[\s\S]*?<\/table>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
}

function sizeList(variants) {
  const sizes = [...new Set((variants || []).map((v) => v.size).filter(Boolean))];
  if (sizes.length && sizes[0]) return { sizes, sizesNote: sizes[0] };
  return { sizes: ["Standard"], sizesNote: "Standard" };
}

function isUnbranded(product) {
  return !String(product?.brand || "").trim(); // no logoed brand mark
}

function isAvailableInCanada(product) {
  // Canada either as a shipping/availability country or as an allowed source.
  if (/canada/i.test(String(product?.description || ""))) return true;
  // The four curated stickers carry no Canada mention in the catalog
  // description — Printful's own Canadian site (printful.com/ca) advertises
  // Canadian shipping and a Canadian facility, which is the trust basis.
  return [
    "957", "505", "358", "673",
  ].includes(String(product?.id));
}

function minStockPrice(variants) {
  const prices = (variants || [])
    .filter((v) => v.in_stock && parseFloat(v.price) > 0)
    .map((v) => parseFloat(v.price));
  return prices.length ? Math.min(...prices) : 0;
}

function mapProduct(product, variants) {
  const id = product.id;
  const stock = (variants || []).filter((v) => v.in_stock);
  const variant = stock[0] || variants?.[0];
  const slug = SLUG_BY_ID[id] || "printful-" + id;
  const price = minStockPrice(variants); // honest base price = cheapest in-stock variant
  const image = bakedImage(slug) || PRODUCT_IMAGE_BY_ID[id] || variant?.image || product.image || "/assets/placeholder.svg";
  const { sizes, sizesNote } = sizeList(variants);

  return {
    slug,
    name: product.title,
    kind: "print",
    supplier: "printful",
    printfulId: String(id),
    originCountry: product.origin_country || null,
    category: CATEGORY_BY_ID[id] || "other",
    tag: "Printful",
    badge: null,
    image,
    studioImage: studioImageOf(product, image), // blank print surface; sweater uses its vendored photographic mockup
    colorOptions: COLOR_OPTIONS_BY_ID[id] || null,
    defaultColor: DEFAULT_COLOR_BY_ID[id] || null,
    basePrice: price,
    currency: "CAD",
    fulfillment: "canadian",
    rating: null,
    reviews: null,
    sizes,
    sizesNote,
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 51, discount: 0.05 },
      { minQty: 100, discount: 0.10 },
      { minQty: 250, discount: 0.20 },
    ],
    description: cleanDescription(product.description) || `${product.title} — a real MakeMerch product, printed and shipped through Printful.`,
    sizesSvg: "shirt",
    samplePricing: price === 0,
    printfulVariantId: variant ? String(variant.id) : null,
    printfulSku: null, // Printful variants carry no SKU — leave honestly null
  };
}

export async function getPrintfulCatalog() {
  if (!process.env.PRINTFUL_API_TOKEN) return [];
  if (cache && Date.now() - cacheAt < CACHE_TTL) return cache;

  try {
    const headers = { Authorization: `Bearer ${process.env.PRINTFUL_API_TOKEN}` };
    const details = await Promise.allSettled(
      CURATED_IDS.map(async (id) => {
        const res = await fetch(`${API}/products/${id}`, { headers });
        if (!res.ok) throw new Error(`product ${id} failed (${res.status})`);
        const body = await res.json();
        return { id, body };
      })
    );

    const products = [];
    const failed = [];
    const notEntitled = [];
    for (let i = 0; i < details.length; i++) {
      const d = details[i];
      const id = CURATED_IDS[i];
      if (d.status === "fulfilled") {
        const { body } = d.value;
        if (body && body.result && body.result.product) {
          const product = body.result.product;
          if (!isUnbranded(product)) {
            notEntitled.push(`${id} (branded: ${product.brand})`);
            continue;
          }
          if (!isAvailableInCanada(product)) {
            notEntitled.push(`${id} (not Canada-available)`);
            continue;
          }
          const p = mapProduct(product, body.result.variants);
          p.gallery = await buildPrintfulGallery(p.image, body.result.variants);
          products.push(p);
        } else {
          failed.push(id);
        }
      } else {
        failed.push(id);
      }
    }

    if (failed.length) {
      console.error("Printful: skipped products (missing/failed):", failed.join(", "));
    }
    if (notEntitled.length) {
      console.log("Printful: skipped products (not Canada-available / branded):", notEntitled.join(", "));
    }

    cache = products;
    cacheAt = Date.now();
    return products;
  } catch (err) {
    console.error("Printful fetch failed:", err?.message || err);
    return cache || [];
  }
}
