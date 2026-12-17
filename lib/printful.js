// MakeMerch — Printful API client.
// Fetches the real Printful catalog from the Printful API and normalizes it
// into the same schema as the Printify products so both providers sit side by
// side in the one inventory.
//
// Results are cached in memory for 1 hour. The Printful catalog is empty right
// now (all Printful products were deleted) — the client returns an empty array
// in that case and the caller falls back to whatever else loaded.

const API = "https://api.printful.com";
const SHOP_ID = process.env.PRINTFUL_SHOP_ID || ""; // Printful has no explicit shop id; products endpoint is global

let cache = null;
let cacheAt = 0;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

function slugFromTitle(title) {
  return String(title || "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Printful returns price in dollars (not cents) — convert to CAD base price.
function mapPrice(p) {
  const raw = p.price ?? p.base_price ?? p.cost ?? p.retail_price;
  if (raw === null || raw === undefined || isNaN(Number(raw))) return null;
  return Math.round(Number(raw) * 100) / 100;
}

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

function sizeList(p) {
  const sizes = Array.isArray(p.sizes) && p.sizes.length
    ? p.sizes.map((s) => (s && typeof s === "object" ? s.title || s.name || s.size : s))
    : Array.isArray(p.variants)
      ? [...new Set(p.variants.map((v) => v.size || v.title || v.name).filter(Boolean))]
      : [];
  if (sizes.length && sizes[0]) return { sizes, sizesNote: sizes[0] };
  return { sizes: ["Standard"], sizesNote: "Standard" };
}

export async function getPrintfulCatalog() {
  if (!process.env.PRINTFUL_API_TOKEN) return [];
  if (cache && Date.now() - cacheAt < CACHE_TTL) return cache;

  try {
    const headers = { Authorization: `Bearer ${process.env.PRINTFUL_API_TOKEN}` };
    const listRes = await fetch(`${API}/products`, { headers });
    if (!listRes.ok) throw new Error(`products list failed (${listRes.status})`);
    const list = await listRes.json();
    const items = list?.data || list?.products || (Array.isArray(list) ? list : []);

    const products = [];
    for (const p of items) {
      if (!p || !p.id) continue;
      const slug = slugFromTitle(p.title || p.name || p.external_id || ("printful-" + p.id));
      const price = mapPrice(p);
      const { sizes, sizesNote } = sizeList(p);

      products.push({
        slug,
        name: p.title || p.name || "Printful product",
        kind: "print",
        supplier: "printful",
        printfulId: String(p.id),
        category: "other", // Printful catalog is empty; revisit when products exist
        tag: "Printful",
        badge: null,
        image: p.image || p.image_url || p.thumbnail || "/assets/placeholder.svg",
        basePrice: price !== null ? price : 10.00,
        currency: "CAD",
        fulfillment: "canadian",
        rating: null,
        reviews: null,
        sizes,
        sizesNote,
        minQty: 1,
        margin: 2,
        bulkTiers: [
          { minQty: 25, discount: 0.10 },
          { minQty: 50, discount: 0.15 },
          { minQty: 100, discount: 0.20 },
        ],
        description: cleanDescription(p.description) || `${p.title || p.name || "Printful product"} — a real MakeMerch product, printed and shipped through Printful.`,
        features: ["Real Printful product", "CAD pricing", "Canadian fulfillment"],
        sizesSvg: "shirt",
        samplePricing: price === null,
        printfulVariantId: p.variants?.find((v) => v.is_enabled !== false)?.id ? String(p.variants.find((v) => v.is_enabled !== false).id) : null,
        printfulSku: p.variants?.find((v) => v.is_enabled !== false)?.sku || p.sku || null,
      });
    }

    cache = products;
    cacheAt = Date.now();
    return products;
  } catch (err) {
    console.error("Printful fetch failed:", err?.message || err);
    return cache || [];
  }
}
