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
// The site no longer carries any Printful products — the whole Printful
// inventory was removed (the "other" category and the knitted crewneck
// sweater). Results are cached in memory for 1 hour.
const API = "https://api.printful.com";

// The 10 Canadian-available, unbranded products from the global Printful
// catalog. All 10 were removed from the MakeMerch inventory (the "other"
// category and the knitted crewneck sweater) — the list is intentionally
// empty so the provider returns nothing until products are re-curated.
const CURATED_IDS = [];

// The studio is the "design window". It renders the stock catalog image — the
// full-res product photo (the variant image, branding-free stock) — not the
// flat product-catalog image, which carries the MakeMerch hexagon logo baked
// into the artwork. The product card keeps the same stock photo.
const studioImageOf = (product, image) => image || product.image || "/assets/placeholder.svg";

// Product-to-site-category mapping — the site has 3 categories (apparel,
// headwear, stickers). All products were removed, so this is empty.
const CATEGORY_BY_ID = {};

// Slugs hand-authored so the URLs are clean and stable.
const SLUG_BY_ID = {};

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
  return /canada/i.test(String(product?.description || ""));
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
  const image = variant?.image || product.image || "/assets/placeholder.svg";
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
    studioImage: studioImageOf(product, image), // unbranded product — flat front-facing shot in the studio, blank print surface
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
    features: ["Real Printful product", "CAD pricing", "Available in Canada"],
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
          products.push(mapProduct(product, body.result.variants));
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
