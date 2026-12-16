// MAKEMERCH pricing engine. Every number the customer sees is produced here, and
// every order is re-priced from the catalog at checkout — the client only ever
// sends {slug, size, finish, qty}, never a price.
//
// Tiers in the catalog are wholesale-style quantity breaks expressed as a TOTAL
// price in cents at the product's base size. A specific size scales that total by
// its `factor`, a finish by its `mult`, and apparel sizes can add a per-unit upcharge.

import { PRODUCTS, PROMOS, getProduct } from "./catalog.js";

const TICK = 50; // prices land on $0.50 boundaries, like a real print shop quote
const round = (cents) => Math.max(0, Math.round(cents / TICK) * TICK);

// Customer sticker design, sanitized on the way into the cart so it survives a
// round trip. The client sends {text, font, color, image} — never a price.
export function sanitizeDesign(raw) {
  if (!raw || typeof raw !== "object") return null;
  const text = String(raw.text || "").trim().slice(0, 30);
  const font = String(raw.font || "").trim().slice(0, 40);
  const color = String(raw.color || "").trim().slice(0, 20);
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return null;
  const image = typeof raw.image === "string" && raw.image.startsWith("data:image/") ? raw.image : null;
  if (image && image.length > 2_200_000) return null;
  if (!text && !image) return null;
  return { text, font: font || null, color, image, imageName: raw.imageName ? String(raw.imageName).slice(0, 80) : null };
}

export const money = (cents) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format((cents || 0) / 100);

export const moneyShort = (cents) =>
  cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;

export function clampQty(product, qty) {
  const min = product.minQty ?? 1;
  const max = product.maxQty ?? 5000;
  const step = product.step || 1;
  const n = Math.round((Number(qty) || min) / step) * step;
  return Math.max(min, Math.min(max, n));
}

// Total at base size for an arbitrary quantity, interpolating the per-unit rate
// between the two surrounding tiers. Extrapolates past the top tier at its rate.
export function baseTotal(product, qty) {
  const tiers = [...product.tiers].sort((a, b) => a[0] - b[0]);
  if (!tiers.length) return 0;
  const q = clampQty(product, qty);
  if (q <= tiers[0][0]) return tiers[0][1];

  for (let i = 0; i < tiers.length - 1; i++) {
    const [qa, pa] = tiers[i];
    const [qb, pb] = tiers[i + 1];
    if (q >= qa && q <= qb) {
      const rateA = pa / qa;
      const rateB = pb / qb;
      const t = (q - qa) / (qb - qa);
      return round((rateA + (rateB - rateA) * t) * q);
    }
  }
  const [ql, pl] = tiers[tiers.length - 1];
  return round((pl / ql) * q);
}

export function resolveSize(product, sizeKey) {
  return product.sizes.find((s) => s.key === sizeKey) || product.sizes[0];
}

export function resolveFinish(product, finishKey) {
  const list = product.finishes || [];
  return list.find((f) => f.key === finishKey) || list[0] || null;
}

// Full quote for one line item.
export function quote(product, { sizeKey, finishKey, qty } = {}) {
  if (!product) return null;
  const size = resolveSize(product, sizeKey);
  const finish = resolveFinish(product, finishKey);
  const q = clampQty(product, qty ?? product.minQty ?? 1);

  // Size-scaled base for this quantity, before finish and upcharges. The client
  // gets the same ladder so its live total matches this to the cent.
  const sized = round(baseTotal(product, q) * (size.factor || 1));
  const total = round(sized * (finish?.mult || 1) + (size.add || 0) * q);

  // Reference rate: the smallest run at this exact configuration.
  const refQty = product.minQty ?? 1;
  const refSized = round(baseTotal(product, refQty) * (size.factor || 1));
  const refTotal = round(refSized * (finish?.mult || 1) + (size.add || 0) * refQty);
  const refUnit = refTotal / refQty;
  const unit = total / q;
  const savingsPct = refUnit > 0 ? Math.max(0, Math.round((1 - unit / refUnit) * 100)) : 0;

  return {
    slug: product.slug,
    name: product.name,
    kind: product.kind || "print",
    size: size.key,
    sizeLabel: size.label,
    finish: finish?.key || null,
    finishLabel: finish?.label || null,
    qty: q,
    unit,
    total,
    savingsPct,
    turnaround: product.turnaround,
  };
}

// Price matrix for the product page: rows are quantities, columns are sizes,
// values are the finishing-less base totals. This is the StickerMule-style grid.
export function priceMatrix(product) {
  const tiers = [...product.tiers].sort((a, b) => a[0] - b[0]);
  const rows = tiers.map(([qty]) => {
    const cells = product.sizes.map((size) => ({
      size: size.key,
      total: round(baseTotal(product, qty) * (size.factor || 1) + (size.add || 0) * qty),
    }));
    const first = cells[0]?.total || 0;
    return {
      qty,
      cells,
      unit: first / qty,
      savingsPct: (() => {
        const minQty = product.minQty ?? 1;
        const ref = round(baseTotal(product, minQty) * (product.sizes[0].factor || 1) + (product.sizes[0].add || 0) * minQty) / minQty;
        return ref > 0 ? Math.max(0, Math.round((1 - first / qty / ref) * 100)) : 0;
      })(),
    };
  });
  return { sizes: product.sizes, rows };
}

// Per-size ladder of every valid quantity -> total before finish. Embedded in the
// page so the client configurator shows exactly what the server will charge.
export function priceLadder(product) {
  const out = {};
  const step = product.step || 1;
  const min = product.minQty ?? 1;
  const max = product.maxQty ?? 5000;
  for (const size of product.sizes) {
    const rows = {};
    for (let q = min; q <= max; q += step) {
      rows[q] = round(baseTotal(product, q) * (size.factor || 1));
    }
    out[size.key] = rows;
  }
  return out;
}

export function publicProduct(product) {
  return {
    slug: product.slug,
    name: product.name,
    kind: product.kind || "print",
    unitLabel: product.unitLabel || (product.category === "stickers" ? "stickers" : null),
    minQty: product.minQty ?? 1,
    maxQty: product.maxQty ?? 5000,
    step: product.step || 1,
    sizes: product.sizes.map((s) => ({ key: s.key, label: s.label, add: s.add || 0 })),
    finishes: (product.finishes || []).map((f) => ({ key: f.key, label: f.label, mult: f.mult, note: f.note })),
    ladder: priceLadder(product),
    turnaround: product.turnaround,
  };
}

// ------------------------------------------------------------------ promos
export function applyPromo(code, subtotal) {
  const key = String(code || "").trim().toUpperCase();
  const promo = PROMOS[key];
  if (!promo) return { ok: false, error: "That code didn't land. Try MAKEMERCH10." };
  if (subtotal < promo.min) {
    return { ok: false, error: `${key} needs a $${Math.round(promo.min / 100)} subtotal.` };
  }
  const discount = Math.round(subtotal * (promo.pct / 100));
  return { ok: true, code: key, pct: promo.pct, label: promo.label, discount };
}

// ------------------------------------------------------------------ cart
export const MAX_LINES = 40;
export const MAX_QTY_PER_LINE = 25000;
export const FREE_OVER = 0; // every run ships free — it's in the product specs

export function priceCart(rawItems, promoCode) {
  const items = [];
  const errors = [];
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: [], errors: ["Your cart is empty."], subtotal: 0, discount: 0, shipping: 0, total: 0, count: 0 };
  }
  for (const raw of rawItems.slice(0, MAX_LINES)) {
    const product = getProduct(String(raw?.slug || ""));
    if (!product) {
      errors.push(`Unknown product: ${raw?.slug}`);
      continue;
    }
    const qty = Number(raw.qty);
    if (!Number.isFinite(qty) || qty <= 0) {
      errors.push(`${product.name}: pick a quantity.`);
      continue;
    }
    const q = quote(product, { sizeKey: raw.size, finishKey: raw.finish, qty });
    if (!q) continue;
    const design = sanitizeDesign(raw.design);
    const designKey = design ? `${design.text}|${design.font}|${design.color}` : "";
    items.push({
      ...q,
      lineId: `${product.slug}:${q.size}:${q.finish}:${q.qty}:${designKey}`,
      art: product.art,
      design,
      line: q.total,
    });
  }
  const subtotal = items.reduce((n, i) => n + i.line, 0);
  const promo = promoCode ? applyPromo(promoCode, subtotal) : { ok: false };
  const discount = promo.ok ? promo.discount : 0;
  const shipping = 0;
  const count = items.reduce((n, i) => n + i.qty, 0);
  return {
    items,
    errors,
    subtotal,
    discount,
    promo: promo.ok ? { code: promo.code, pct: promo.pct, label: promo.label } : null,
    promoError: promoCode && !promo.ok ? promo.error : null,
    shipping,
    total: Math.max(0, subtotal - discount) + shipping,
    count,
  };
}

export function newOrderId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SZ-${stamp}-${rand}`;
}

export { PRODUCTS, PROMOS, getProduct };
