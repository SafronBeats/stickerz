// MakeMerch — curated catalog.
// Printful products carry real ids/images/base prices pulled from the Printful API
// (CAD). Printify promo items are hand-authored samples until the Printify token
// is wired in — their prices are marked as sample pricing in the UI.

export let products = [
  {
    slug: "performance-tee",
    name: "Performance Tee",
    kind: "print",
    supplier: "printful",
    printfulId: 679,
    category: "apparel",
    tag: "Best seller",
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/e2/e239b78e54f77c63f3ec3bcda3be8e62_l",
    basePrice: 25.50,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.9,
    reviews: null,
    sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL"],
    sizesNote: "Unisex S–4XL",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Moisture-wicking performance crew tee built for Canadian weather and full-out movement. "
      + "Odor resistance, stain release, and a smooth drape — one design, sharp silhouette.",
    features: ["Moisture-wicking fabric", "Odor resistance & stain release", "Unisex S–4XL"],
    sizesSvg: "shirt",
  },
  {
    slug: "quarter-zip",
    name: "Quarter-Zip Pullover",
    kind: "print",
    supplier: "printful",
    printfulId: 531,
    category: "apparel",
    tag: "Popular",
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/26/2693766afb61273a00cd50e1e3295cd6_l",
    basePrice: 89.75,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.8,
    reviews: null,
    sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL"],
    sizesNote: "Men's S–4XL",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Lightweight eco-friendly quarter-zip pullover built to move with you through work and play. "
      + "A clean fit, a soft feel, and a Canadian-printable canvas.",
    features: ["Eco-friendly lightweight fabric", "Unisex S–4XL", "Canadian fulfillment"],
    sizesSvg: "hoodie",
  },
  {
    slug: "premium-polo",
    name: "Premium Polo",
    kind: "print",
    supplier: "printful",
    printfulId: 655,
    category: "apparel",
    tag: "New",
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/23/236eb3fe48ea255da5f34db0bf1c5a28_l",
    basePrice: 56.75,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.9,
    reviews: null,
    sizes: ["S", "M", "L", "XL", "2XL"],
    sizesNote: "Unisex S–2XL",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "A premium unisex polo with a clean collar and sharp silhouette — dressed for every Canadian "
      + "team, school and event.",
    features: ["Premium collar", "Unisex S–2XL", "Canadian fulfillment"],
    sizesSvg: "polo",
  },
  {
    slug: "dad-hat",
    name: "Dad Hat",
    kind: "print",
    supplier: "printful",
    printfulId: 638,
    category: "headwear",
    tag: null,
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/c4/c45ba3c882b8ecb672b30ac5c1041955_l",
    basePrice: 44.75,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.8,
    reviews: null,
    sizes: ["One size"],
    sizesNote: "Adjustable, one size",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "A timeless dad hat with an adjustable snapback closure and flexible material — "
      + "a Canadian-printable classic that pairs with any wardrobe.",
    features: ["Adjustable snapback", "Flexible material", "One size"],
    sizesSvg: "hat",
  },
  {
    slug: "alliance-cap",
    name: "Alliance Cap",
    kind: "print",
    supplier: "printful",
    printfulId: 1586,
    category: "headwear",
    tag: null,
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/c4/c44a8740ac632ba550d1d3bf728db44c_l",
    basePrice: 50.25,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.7,
    reviews: null,
    sizes: ["One size"],
    sizesNote: "One size, 4 colourways",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "Structured, one-size cap with a classic silhouette and four colourways — "
      + "built for teams, schools and events.",
    features: ["Structured fit", "4 colourways", "One size"],
    sizesSvg: "cap",
  },
  {
    slug: "drawstring-bag",
    name: "All-Over Drawstring Bag",
    kind: "print",
    supplier: "printful",
    printfulId: 262,
    category: "other",
    tag: null,
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/0f/0f04d73474287ef01d6f5541c3a63de2_l",
    basePrice: 22.50,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.8,
    reviews: null,
    sizes: ["15″ × 17″"],
    sizesNote: "15″ × 17″",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "All-over print drawstring bag — 15″ × 17″ — for team gear, giveaways and events. "
      + "Printed edge-to-edge with no minimum.",
    features: ["15″ × 17″", "All-over print", "One size"],
    sizesSvg: "bag",
  },
  {
    slug: "football-jersey",
    name: "Football Jersey",
    kind: "print",
    supplier: "printful",
    printfulId: 918,
    category: "apparel",
    tag: null,
    badge: null,
    image: "https://files.cdn.printful.com/o/upload/product-catalog-img/d0/d05ae634a9736063dfb1edd1df2c4ad6_l",
    basePrice: 52.75,
    currency: "CAD",
    fulfillment: "canadian",
    rating: 4.7,
    reviews: null,
    sizes: ["2XS", "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"],
    sizesNote: "Unisex 2XS–4XL",
    minQty: 1,
    margin: 2,
    bulkTiers: [
      { minQty: 25, discount: 0.10 },
      { minQty: 50, discount: 0.15 },
      { minQty: 100, discount: 0.20 },
    ],
    description: "All-over print American football jersey — team gear with a clean, sharp silhouette "
      + "built for the field.",
    features: ["All-over print", "Unisex 2XS–4XL", "Canadian fulfillment"],
    sizesSvg: "shirt",
  },
  // --- Printify promo items (sample pricing — pending Printify token) ----------
  {
    slug: "canvas-tote-bag",
    name: "Canvas Tote Bag",
    kind: "print",
    supplier: "printify",
    category: "bags",
    tag: "Printify",
    badge: null,
    image: "/assets/tote-bag.svg",
    basePrice: 11.95,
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
    category: "office",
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
    category: "drinkware",
    tag: "Printify",
    badge: null,
    image: "/assets/tumbler.svg",
    basePrice: 16.95,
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
  { key: "drinkware", name: "Drinkware", blurb: "Tumblers, mugs, bottles" },
  { key: "office", name: "Promo", blurb: "Notebooks, pens, keychains — promo items" },
  { key: "other", name: "Other", blurb: "Bags, pins, buttons, labels, posters, phone cases" },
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
