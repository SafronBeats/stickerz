// MakeMerch — Printify API client.
// Pulls the MakeMerch shop ("makemerch2") and maps the Print Geek products
// (provider 27, Vaughan ON) into the site's product schema. Only provider-27
// products come onto the site — the site is Print Geek-led (the 21 new
// blueprints + the Crewnecks, both Print Geek); the Printful provider is empty
// pending re-curation.
//
// Results are cached in memory for 1 hour. If the token is missing or the API
// fails, the catalog falls back to nothing (existing Printful catalog is kept).

const API = "https://api.printify.com/v1";
const SHOP_ID = process.env.PRINTIFY_SHOP_ID || "29933879"; // makemerch2
const PRINT_GEEK_PROVIDER_ID = 27; // Print Geek (Vaughan, ON)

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

function slugFromTitle(title) {
  return String(title || "product")
    .toLowerCase()
    .replace(/['’]/g, "") // drop apostrophes → "womens", "toddlers"
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function categoryFor(title, tags) {
  const t = String(title || "").toLowerCase();
  if (/sticker|die-?cut/.test(t)) return "stickers";
  if (/\btees?\b|\bcrewneck|\bhoodie|\bsweatshirt|\bt[-\s]?shirt|\bjersey/.test(t)) return "apparel";
  if (/beanie|cap|hat|bucket/.test(t)) return "headwear";
  return "apparel"; // apparel is the only populated category — anything unmatched falls here honestly
}

function sizeList(p) {
  const sizeOption = (p.options || []).find((o) => (o.name || "").toLowerCase().includes("size"));
  if (sizeOption && sizeOption.values && sizeOption.values.length) {
    return { sizes: sizeOption.values.map((v) => v.title), sizesNote: sizeOption.values[0].title };
  }
  return { sizes: ["Standard"], sizesNote: "Standard" };
}

export async function getPrintifyCatalog() {
  if (!process.env.PRINTIFY_API_TOKEN) return [];
  if (cache && Date.now() - cacheAt < CACHE_TTL) return cache;

  try {
    const headers = { Authorization: `Bearer ${process.env.PRINTIFY_API_TOKEN}` };
    const listRes = await fetch(`${API}/shops/${SHOP_ID}/products.json`, { headers });
    if (!listRes.ok) throw new Error(`products list failed (${listRes.status})`);
    const list = await listRes.json();
    // Only the Print Geek products — the site is Print Geek-led (the Printful
    // catalog was removed from the inventory; the Printify shop is the store).
    const items = (list?.data || []).filter((p) => p.print_provider_id === PRINT_GEEK_PROVIDER_ID);

    const details = await Promise.allSettled(
      items.map(async (p) => {
        const res = await fetch(`${API}/shops/${SHOP_ID}/products/${p.id}.json`, { headers });
        if (!res.ok) return null;
        return await res.json();
      })
    );

    const products = [];
    for (const d of details) {
      if (d.status !== "fulfilled" || !d.value) continue;
      const p = d.value;
      const variant = p.variants?.find((v) => v.is_available && v.is_enabled) || p.variants?.[0];
      if (!variant) continue;

      // For the mockup image, prefer a white variant's image (e.g. Solid White)
      // so the site shows a clean white shirt, even though pricing stays on the
      // first available+enabled variant. White variants don't need to be
      // available to feature their mockup — availability affects the cart,
      // not the tile picture.
      const whiteVariant = p.variants?.find((v) => /white/i.test(v.title || ""));
      const imageVariantId = whiteVariant?.id || variant.id;

      // Pick the variant-matched image: the default/available variant's matching
      // mockup, not just the first image. Falls back to images[0].
      const matchedImage = (p.images || []).find((img) => Array.isArray(img.variant_ids) && img.variant_ids.includes(imageVariantId));
      const image = matchedImage?.src || p.images?.[0]?.src || "/assets/placeholder.svg";
      const slug = slugFromTitle(p.title);
      const price = Math.round(((variant.price || 0) / 100) * 100) / 100; // cents -> CAD
      const { sizes, sizesNote } = sizeList(p);
      const rawDescription = cleanDescription(p.description);
      // New products carry placeholder pricing (marked in the description) —
      // keep that honest in the UI too.
      const isPlaceholder = /price placeholder/i.test(rawDescription || "");

      products.push({
        slug,
        name: p.title,
        kind: "print",
        supplier: "printify",
        printifyId: p.id,
        category: categoryFor(p.title, p.tags),
        tag: "Print Geek",
        badge: null,
        image,
        studioImage: image,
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
        description: rawDescription || `${p.title} — a real MakeMerch product, printed and shipped through Print Geek (Printify).`,
        features: ["Real Print Geek product", "CAD pricing", "Canadian fulfillment"],
        sizesSvg: "shirt",
        samplePricing: isPlaceholder,
        printifyVariantId: variant.id,
        printifySku: variant.sku || null,
      });
    }

    cache = products;
    cacheAt = Date.now();
    return products;
  } catch (err) {
    console.error("Printify fetch failed:", err?.message || err);
    return cache || [];
  }
}
