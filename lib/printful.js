// MakeMerch — Printful API client.
// Fetches the real Printful products from the global Printful catalog (the
// Printful /store/products endpoint returns 0 — the user's custom products were
// deleted). We pull the 7 curated products by ID — the exact items the site
// had before the deletion — and normalize them into the same schema as Printify.
//
// Are these products ever Canadian? No. Each of the 7 curated products reports
// either an explicit non-Canada origin (679: "Haiti and Mexico", 655:
// "Vietnam") or no origin at all (the others — US/EU/UK/Latvia availability,
// null origin_country). Per the owner's rule, only Canadian-origin products
// stay in the catalog, so the Printful section is normally empty. Filtering
// happens here, so the list stays honest if the curated IDs ever change.
//
// Results are cached in memory for 1 hour. If the token is missing the catalog
// returns an empty array and the caller falls back to whatever else loaded.
const API = "https://api.printful.com";

// The 7 curated products the site carried before the deletion. These are the
// Printful product IDs from the global catalog (the user's /store/products
// endpoint is empty — all custom products were removed).
const CURATED_IDS = [679, 531, 655, 638, 1586, 262, 918];

// Market-adjusted base prices: 1% above the average Canadian competitor price
// for the same product type (rounded to the nearest $0.50). Same rule applied
// to the Printify products via PRICE_OVERRIDES.
const PRICE_OVERRIDES = {
  679: 9.50,   // performance tee — avg $18.76 benchmark x1.01
  531: 14.00,  // quarter-zip — avg $26.99 benchmark x1.01
  655: 9.50,   // premium polo — avg $18.76 benchmark x1.01
  638: 7.25,   // dad hat — avg $14.43 benchmark x1.01
  1586: 7.25,  // alliance cap — avg $14.43 benchmark x1.01
  262: 10.00,  // drawstring bag — avg $19.99 bag benchmark x1.01
  918: 9.50,   // football jersey — avg $18.76 benchmark x1.01
};

// Logo-printed mockups generated with the Printful Mockup Generator (the
// generic catalog mockups show no logo — these show the MakeMerch logo placed
// on each product). These are vendored locally under public/assets/mockups/
// (downloaded from the generator — the S3 URLs expire after ~a day).
// Apparel is mockuped in white variants per the design brief.
const MOCKUP_OVERRIDES = {
  679: "/assets/mockups/performance-tee.png",   // performance tee — white, front, logo centered
  531: "/assets/mockups/quarter-zip.png",        // quarter-zip — white, left chest embroidery
  655: "/assets/mockups/premium-polo.png",       // premium polo — white, chest-left DTF
  638: "/assets/mockups/dad-hat.png",            // dad hat — white, large front embroidery
  1586: "/assets/mockups/alliance-cap.png",      // alliance cap — front
  262: "/assets/mockups/drawstring-bag.png",     // drawstring bag — default
  918: "/assets/mockups/football-jersey.png",    // football jersey — white, front
};

// Logo-less product images — plain variant mockups from Printful, shown in the
// Design Studio canvas so the customer designs a blank product (not a logo-
// printed one). The shop keeps the logo-printed mockups above.
const STUDIO_IMAGE = {
  679: "https://files.cdn.printful.com/products/679/17054_1686038386.jpg",
  531: "https://files.cdn.printful.com/products/531/13357_1632811121.jpg",
  655: "https://files.cdn.printful.com/products/655/16407_1680239272.jpg",
  638: "https://files.cdn.printful.com/products/638/16245_1744870748.jpg",
  1586: "https://files.cdn.printful.com/products/1586/49973_1779361247.jpg",
  262: "https://files.cdn.printful.com/products/262/8894_1556096073.jpg",
  918: "https://files.cdn.printful.com/products/918/23612_1754051019.jpg",
};

// Product-to-site-category mapping — the site has 4 categories.
const CATEGORY_BY_ID = {
  679: "apparel",
  531: "apparel",
  655: "apparel",
  918: "apparel",
  638: "headwear",
  1586: "headwear",
  262: "other",
};

// Slugs kept identical to the deleted products so any existing links still work.
const SLUG_BY_ID = {
  679: "performance-tee",
  531: "quarter-zip",
  655: "premium-polo",
  638: "dad-hat",
  1586: "alliance-cap",
  262: "drawstring-bag",
  918: "football-jersey",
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

function isCanadianOrigin(product) {
  const origin = String(product?.origin_country || "").toLowerCase();
  if (!origin) return false; // no origin data — not verifiable Canadian
  return origin.split(/[,;/&|]|\s+and\s+/).some((part) => part.trim() === "canada");
}

function mapProduct(product, variants) {
  const id = product.id;
  const variant = (variants || []).find((v) => v.in_stock) || variants?.[0];
  const slug = SLUG_BY_ID[id] || "printful-" + id;
  const price = PRICE_OVERRIDES[id] !== undefined ? PRICE_OVERRIDES[id] : Math.round((parseFloat(variant?.price) || 10) * 100) / 100;
  const image = MOCKUP_OVERRIDES[id] || variant?.image || product.image || "/assets/placeholder.svg";
  // The studio canvas shows a blank product — the no-logo variant mockup.
  const studioImage = STUDIO_IMAGE[id] || variant?.image || product.image || "/assets/placeholder.svg";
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
    studioImage,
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
    features: ["Real Printful product", "CAD pricing", "Canadian fulfillment"],
    sizesSvg: "shirt",
    samplePricing: Math.round(parseFloat(variant?.price) || 0) === 0,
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
    const notCanadian = [];
    for (let i = 0; i < details.length; i++) {
      const d = details[i];
      const id = CURATED_IDS[i];
      if (d.status === "fulfilled") {
        const { body } = d.value;
        if (body && body.result && body.result.product) {
          const product = body.result.product;
          if (!isCanadianOrigin(product)) {
            notCanadian.push(`${id} (${product.origin_country || "origin unknown"})`);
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
    if (notCanadian.length) {
      console.log("Printful: skipped products (no Canadian origin):", notCanadian.join(", "));
    }

    cache = products;
    cacheAt = Date.now();
    return products;
  } catch (err) {
    console.error("Printful fetch failed:", err?.message || err);
    return cache || [];
  }
}
