// MakeMerch — curated catalog.
// No hand-authored fallbacks — the site renders empty if both providers fail.
// All real products come from the Printful API (lib/printful.js) and the
// Printify shop (lib/printify.js), merged at startup.

export let products = [];

// Size-specific retail prices (CAD) for products the owner prices per size.
// Keyed by product slug → { "<size>": number }. Falls back to the flat
// basePrice × margin × 2 formula for any size or product not listed.
export const SIZE_PRICES = {
  // Garment-Dyed T-shirt: set by owner at 48.95 CAD/unit (all sizes) —
  // local-made positioning during the trade war, accept a thin margin.
  // Production cost is 30.33 USD.
  "unisex-garment-dyed-t-shirt": { S: 48.95, M: 48.95, L: 48.95, XL: 48.95, "2XL": 48.95, "3XL": 48.95, "4XL": 48.95 },
};

export function sizePrice(product, size) {
  if (!product) return 0;
  const map = SIZE_PRICES[product.slug];
  if (map) {
    if (size && map[size] !== undefined) return map[size];
    // Unknown size in a priced product — use the cheapest available size price.
    return Math.min(...Object.values(map));
  }
  // The retail price comes straight from Printify now (all variants priced
  // at a 10.7% margin). The old 2x-base-cost formula only made sense when the
  // Printify base was a placeholder — it would double-count the real retail.
  return product.basePrice;
}

export function minSizePrice(product) {
  if (!product) return 0;
  const map = SIZE_PRICES[product.slug];
  if (map) return Math.min(...Object.values(map));
  return product.basePrice;
}

export const categories = [
  { key: "apparel", name: "Apparel", blurb: "Tees, polos, hoodies, jerseys, performance gear" },
  { key: "headwear", name: "Headwear", blurb: "Hats, caps, beanies" },
  { key: "cards", name: "Cards", blurb: "Greeting cards and postcards" },
  { key: "stickers", name: "Stickers", blurb: "Die-cut, clear, glitter, holographic, bumper, roll labels, packs" },
  { key: "other", name: "Other", blurb: "Shoes and other items" },
  { key: "all", name: "All products", blurb: "Every item" },
];

export const suppliers = {
  printful: {
    name: "Printful",
    note: "Canadian-available, unbranded products — real products from the global Printful catalog",
    marked: false,
  },
  printify: {
    name: "MakeMerch Printify",
    note: "Canada (Print Geek, Duplium) + USA (Printify Choice, SPOKE, Fulfill Engine) — real products from the MakeMerch Printify shop",
    marked: false,
  },
};

export function supplierName(product) {
  // Prefer the product's own provider tag (set by the API clients, provider-aware).
  if (product?.tag) return product.tag;
  const key = product?.supplier;
  return (key && suppliers[key] && suppliers[key].name) || "Supplier";
}

// Replace the catalog with the real products loaded from the provider APIs.
// Called once at server startup after the API fetches succeed. Falls back to an
// empty catalog if every provider returns nothing.
export function setRealProducts({ printful = [], printify = [] } = {}) {
  const real = [...printful, ...printify];
  if (!Array.isArray(real) || real.length === 0) return false;
  products = real;
  return true;
}

// Back-compat alias for the old single-provider helper.
export function setPrintfulProducts(realProducts) {
  return setRealProducts({ printful: realProducts });
}

// Flag products that look like the same item across providers (same normalized
// name, different suppliers) — they are kept (both are real, distinct items)
// but flagged for manual review so the catalog team can merge or re-tag them.
export function findDuplicates(list) {
  const byName = new Map();
  for (const p of list) {
    const key = String(p.name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/^\s|\s$/g, "").replace(/\s+/g, " ");
    if (!key) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(p);
  }
  const duplicates = [];
  for (const [name, group] of byName) {
    if (group.length > 1) duplicates.push({ name, products: group });
  }
  return duplicates;
}

export function getProduct(slug) {
  return products.find((p) => p.slug === slug) || null;
}

// ---- Design-area configuration ------------------------------------------
// The printable/design area per product, as a bounding box in % of the
// studio mockup frame (left/top/width/height). Product-specific overrides
// first, category fallback, then a generic centered area.
//
// These are curated ESTIMATES — tune per product once the real mockup
// images are checked against the stage.
export const DEFAULT_DESIGN_AREA = { left: 18, top: 18, width: 64, height: 64 };

const DESIGN_AREAS_BY_CATEGORY = {
  apparel:  { left: 24, top: 20, width: 52, height: 48 },  // chest, slightly above centre
  headwear: { left: 28, top: 28, width: 44, height: 40 },  // cap front / beanie face
  stickers: { left: 30, top: 26, width: 40, height: 46 },  // sticker face
};

const DESIGN_AREAS_BY_SLUG = {};

export function designArea(p) {
  if (!p) return DEFAULT_DESIGN_AREA;
  return DESIGN_AREAS_BY_SLUG[p.slug] || DESIGN_AREAS_BY_CATEGORY[p.category] || DEFAULT_DESIGN_AREA;
}

// ---- Per-area print areas ────────────────────────────────────────────────
// Some products offer more than one print area (e.g. front, back, left/right
// sleeve, inside neck). Printful and Printify do not expose per-area regions,
// so the boxes below are curated hand-drawn estimates over the flat mockup
// frame — start from a garment mockup and tune per product once a real
// mockup is checked against the stage.
const PRINT_AREA_LABELS = {
  front: "Front",
  back: "Back",
  "left-sleeve": "Left Sleeve",
  "right-sleeve": "Right Sleeve",
  "inside-neck": "Inside Neck",
};

// Hand-drawn boxes per category — % of the studio mockup frame.
const PRINT_AREA_BOXES = {
  apparel: {
    front:         { left: 28, top: 24, width: 44, height: 44 },
    back:          { left: 28, top: 24, width: 44, height: 44 },
    "left-sleeve":  { left: 64, top: 24, width: 11, height: 32 },
    "right-sleeve": { left: 25, top: 24, width: 11, height: 32 },
    "inside-neck":  { left: 44, top: 17, width: 12, height: 6 },
  },
};

// Products verified to offer multiple print areas — extend here as the
// situation is confirmed with the supplier.
const PRINT_AREAS_BY_SLUG = {
  // The Print Geek Crewnecks (blueprint 49) offers the same 5 areas.
  "crewnecks": ["front", "back", "left-sleeve", "right-sleeve", "inside-neck"],
};

export function printAreas(p) {
  if (!p) return [{ key: "front", label: "Front", box: DEFAULT_DESIGN_AREA }];
  const keys = PRINT_AREAS_BY_SLUG[p.slug];
  if (!keys) return [{ key: "front", label: "Front", box: designArea(p) }];
  const boxes = PRINT_AREA_BOXES[p.category] || {};
  return keys.map((key) => ({
    key,
    label: PRINT_AREA_LABELS[key] || key,
    box: boxes[key] || designArea(p),
  }));
}

export function productsByCategory(category) {
  if (!category || category === "all") return products;
  return products.filter((p) => p.category === category);
}

export function productPrice(p, qty = 1, size = null) {
  const retail = sizePrice(p, size);
  const discount = bulkDiscount(p.bulkTiers, qty);
  const unit = retail * (1 - discount);
  return {
    base: p.basePrice,
    retail,
    discount,
    unit,
    total: unit * qty,
    perUnit: unit,
    currency: "CAD",
  };
}

export function bulkDiscount(tiers, qty) {
  if (!tiers || !qty) return 0;
  let best = 0;
  for (const t of tiers) {
    if (qty >= t.minQty && t.discount > best) best = t.discount;
  }
  return best;
}

export function bulkProgress(p, qty) {
  const tiers = p.bulkTiers || [];
  const next = tiers.find((t) => qty < t.minQty);
  if (!next) return { locked: true, pct: 1, nextQty: null, nextDiscount: 0, min: 0 };
  const prevMin = tiers.filter((t) => t.minQty <= qty).map((t) => t.minQty).pop() || 0;
  const span = next.minQty - prevMin;
  const progress = span > 0 ? Math.min(1, (qty - prevMin) / span) : 1;
  return {
    locked: false,
    pct: progress,
    nextQty: next.minQty - qty,
    nextDiscount: next.discount,
    min: next.minQty,
  };
}
