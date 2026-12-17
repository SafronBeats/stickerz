// MakeMerch — Printify API client.
// Pulls the real MakeMerch shop catalog (shop "makemerch2") so the site renders
// real products, real prices and real images instead of hand-authored samples.
//
// Results are cached in memory for 1 hour. If the token is missing or the API
// fails, the catalog falls back to the hand-authored products.

const API = "https://api.printify.com/v1";
const SHOP_ID = process.env.PRINTIFY_SHOP_ID || "29933879"; // makemerch2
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
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function categoryFor(title, tags) {
  const t = String(title || "").toLowerCase();
  const tagsStr = (tags || []).join(" ").toLowerCase();
  const hay = `${t} ${tagsStr}`;
  if (/tee|t-shirt|crewneck|hoodie|sweatshirt/.test(hay)) return "apparel";
  if (/beanie|cap|hat|bucket/.test(hay)) return "headwear";
  if (/mug|tumbler|bottle|drinkware/.test(hay)) return "drinkware";
  return "merch"; // stickers, pins, buttons, keychains, phone cases, posters, labels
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
    const items = list?.data || [];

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

      const image = p.images?.[0]?.src || "/assets/placeholder.svg";
      const price = Math.round(((variant.price || 0) / 100) * 100) / 100; // cents -> CAD
      const { sizes, sizesNote } = sizeList(p);
      const slug = slugFromTitle(p.title);

      products.push({
        slug,
        name: p.title,
        kind: "print",
        supplier: "printify",
        printifyId: p.id,
        category: categoryFor(p.title, p.tags),
        tag: "Printify",
        badge: null,
        image,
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
          { minQty: 25, discount: 0.10 },
          { minQty: 50, discount: 0.15 },
          { minQty: 100, discount: 0.20 },
        ],
        description: cleanDescription(p.description) || `${p.title} — a real MakeMerch product, printed and shipped through Printify.`,
        features: ["Real Printify product", "CAD pricing", "Canadian fulfillment"],
        sizesSvg: "shirt",
        samplePricing: false,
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
