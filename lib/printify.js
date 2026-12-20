// MakeMerch — Printify API client.
// RETIRED: the inventory is now Printful-only (the Printful catalog is
// filtered to Canadian-available, unbranded products — see lib/printful.js).
// This file is kept for reference; nothing imports it anymore.
// Pulls the real MakeMerch shop catalog (shop "makemerch2") so the site renders
// real products, real prices and real images instead of hand-authored samples.
//
// Results are cached in memory for 1 hour. If the token is missing or the API
// fails, the catalog falls back to the hand-authored products.

const API = "https://api.printify.com/v1";
const SHOP_ID = process.env.PRINTIFY_SHOP_ID || "29933879"; // makemerch2

// Market-adjusted retail prices: set the supplier base price so the retail
// (from-price) is 1% above the average of real Canadian competitor prices for
// the same product type. The fetched Printify price is used for everything else.
const PRICE_OVERRIDES = {
  "holographic-die-cut-stickers": 10.00, // avg $19.99 holographic sticker benchmark x1.01
  "makemerch-phone-cases": 6.50,        // avg ~$13 phone case benchmark x1.01
  "makemerch-beanies": 14.75,           // avg $28.99 Carhartt beanie benchmark x1.01
  "makemerch-enamel-pins": 5.50,        // avg ~$11 enamel pin benchmark x1.01
  "makemerch-pin-buttons": 5.50,        // badges, same family as enamel pins
  "makemerch-crewnecks": 12.75,         // avg $25.55 crewneck benchmark x1.01
  "makemerch-sticker-packs": 4.00,      // avg $8.08 sticker pack benchmark x1.01
  "makemerch-holographic-stickers": 10.00, // avg $20.19 holographic sticker benchmark x1.01
  "makemerch-posters": 15.00,           // avg $30.29 poster benchmark x1.01
  "makemerch-caps": 7.25,               // avg $14.43 cap benchmark x1.01
  "makemerch-mugs": 8.50,               // avg $17.16 mug benchmark x1.01
  "makemerch-hoodies": 12.75,           // avg $25.55 hoodie benchmark x1.01
  "makemerch-bumper-stickers": 10.00,    // sticker benchmark (category estimate)
  "makemerch-clear-stickers": 10.00,     // sticker benchmark (category estimate)
  "makemerch-glitter-stickers": 10.00,   // sticker benchmark (category estimate)
  "makemerch-square-stickers": 10.00,    // sticker benchmark (category estimate)
  "makemerch-circle-stickers": 10.00,    // sticker benchmark (category estimate)
  "makemerch-die-cut-stickers": 10.00,   // sticker benchmark (category estimate)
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

function slugFromTitle(title) {
  return String(title || "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function categoryFor(title, tags) {
  const t = String(title || "").toLowerCase();
  if (/sticker|die-?cut/.test(t)) return "stickers";
  if (/\btees?\b|\bcrewneck|\bhoodie|\bsweatshirt|\bt[-\s]?shirt|\bjersey/.test(t)) return "apparel";
  if (/beanie|cap|hat|bucket/.test(t)) return "headwear";
  return "other"; // bags, pins, buttons, labels, posters, phone cases, mugs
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
      const price = PRICE_OVERRIDES[slug] !== undefined ? PRICE_OVERRIDES[slug] : Math.round(((variant.price || 0) / 100) * 100) / 100; // cents -> CAD
      const { sizes, sizesNote } = sizeList(p);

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
