// MakeMerch — curated catalog.
// Printful products have all been deleted — the 3 fallback hand-authored products
// are kept as a last resort only (they are swapped out when the Printify API
// responds with real products).
// All real products come from the Printify API — see lib/printify.js.

export let products = [
  {
    slug: "canvas-tote-bag",
    name: "Canvas Tote Bag",
    kind: "print",
    supplier: "printify",
    category: "other",
    tag: "Printify",
    badge: null,
    image: "/assets/tote-bag.svg",
    basePrice: 10.00,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.8,
    reviews: null,
    sizes: ["Standard"],
    sizesNote: "Standard 15″ × 15″",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Heavy-duty canvas tote — built for team events, giveaways and groceries.",
    features: ["Heavy-duty canvas", "15″ × 15″", "Sample pricing"],
    sizesSvg: "bag",
    samplePricing: true,
  },
  {
    slug: "wirebound-notebook",
    name: "Wirebound Notebook",
    kind: "print",
    supplier: "printify",
    category: "other",
    tag: "Printify",
    badge: null,
    image: "/assets/notebook.svg",
    basePrice: 8.95,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.7,
    reviews: null,
    sizes: ["A5"],
    sizesNote: "A5",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Custom wirebound notebooks for teams, classes and events — Canadian-made.",
    features: ["A5 blank", "128 pages", "Sample pricing"],
    sizesSvg: "notebook",
    samplePricing: true,
  },
  {
    slug: "insulated-tumbler",
    name: "Insulated Tumbler",
    kind: "print",
    supplier: "printify",
    category: "other",
    tag: "Printify",
    badge: null,
    image: "/assets/tumbler.svg",
    basePrice: 8.50,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.8,
    reviews: null,
    sizes: ["20 oz"],
    sizesNote: "20 oz",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Insulated stainless tumbler for drives, desks and rinks — 20 oz.",
    features: ["Insulated 20 oz", "Leak-proof lid", "Sample pricing"],
    sizesSvg: "tumbler",
    samplePricing: true,
  },
];

export const categories = [
  { key: "apparel", name: "Apparel", blurb: "Tees, polos, hoodies, jerseys, performance gear" },
  { key: "headwear", name: "Headwear", blurb: "Hats, caps, beanies" },
  { key: "stickers", name: "Stickers", blurb: "Die-cut, clear, glitter, holographic, bumper, packs" },
  { key: "other", name: "Other", blurb: "Bags, mugs, pins, buttons, labels, posters, phone cases" },
  { key: "all", name: "All products", blurb: "Every item" },
];

export const suppliers = {
  printful: {
    name: "Printful",
    note: "Apparel & merch — Canadian fulfillment",
    marked: true,
  },
  printify: {
    name: "Printify",
    note: "Promotional merch — sample pricing until token is wired in",
    marked: false,
  },
};

// Replace the hand-authored Printify promo products with the real
// Printify products fetched from the makemerch2 shop. Called once at server
// startup after the API fetch succeeds; the hand-authored list stays as the
// fallback if the API fails.
export function setPrintifyProducts(realProducts) {
  if (!Array.isArray(realProducts) || realProducts.length === 0) return false;
  const handAuthored = new Set(["canvas-tote-bag", "wirebound-notebook", "insulated-tumbler"]);
  const kept = products.filter((p) => !handAuthored.has(p.slug));
  products = [...kept, ...realProducts];
  return true;
}

export function getProduct(slug) {
  return products.find((p) => p.slug === slug) || null;
}

export function productsByCategory(category) {
  if (!category || category === "all") return products;
  return products.filter((p) => p.category === category);
}

export function productPrice(p, qty = 1) {
  const base = p.basePrice;
  const retail = Math.ceil(base * p.margin * 2) / 2; // e.g. ceil to $0.50
  const discount = bulkDiscount(p.bulkTiers, qty);
  const unit = retail * (1 - discount);
  return {
    base,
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
