// Stripe Checkout over the plain REST API — no SDK dependency.
// Set STRIPE_SECRET_KEY to go live. Without it the store runs in demo mode and
// the checkout page explains exactly what to add.
import crypto from "node:crypto";

const API = "https://api.stripe.com/v1";

function key() {
  const k = process.env.STRIPE_SECRET_KEY;
  return k && k.startsWith("sk_") ? k : null;
}

export const stripeEnabled = () => Boolean(key());

export async function createCheckoutSession({ order, items, baseUrl }) {
  const params = [];
  const push = (k, v) => params.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  push("mode", "payment");
  push("success_url", `${baseUrl}/order/${order.id}?paid=1`);
  push("cancel_url", `${baseUrl}/cart?canceled=1`);
  if (order.email) push("customer_email", order.email);
  push("client_reference_id", order.id);
  push("metadata[order_id]", order.id);
  push("metadata[brand]", "STICKERZ");
  ["US", "CA", "GB", "AU", "DE", "FR", "JP", "NL", "SE", "BR", "MX"].forEach((c, i) =>
    push(`shipping_address_collection[allowed_countries][${i}]`, c)
  );
  items.forEach((i, idx) => {
    push(`line_items[${idx}][quantity]`, i.qty);
    push(`line_items[${idx}][price_data][currency]`, "usd");
    push(`line_items[${idx}][price_data][unit_amount]`, Math.round(i.unit));
    push(`line_items[${idx}][price_data][product_data][name]`, `${i.name} — ${i.sizeLabel}`);
    if (i.finishLabel) push(`line_items[${idx}][price_data][product_data][description]`, `${i.finishLabel} · ${i.qty} ${i.unitLabel || "units"}`);
    push(`line_items[${idx}][price_data][product_data][metadata][slug]`, i.slug);
    push(`line_items[${idx}][price_data][product_data][metadata][size]`, i.size);
    push(`line_items[${idx}][price_data][product_data][metadata][finish]`, i.finish || "");
  });
  if (order.discount > 0) {
    // Stripe needs a coupon for a negative line; simplest reliable path is a
    // one-off coupon created inline.
    push("discounts[0][coupon]", order.promoCode || "STICKERZ");
  }

  const res = await fetch(`${API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": order.id,
    },
    body: params.join("&"),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || "Stripe checkout failed");
  return json;
}

export async function createCoupon({ code, pct, orderId }) {
  const params = new URLSearchParams({
    id: `${code}-${orderId}`.slice(0, 40),
    percent_off: String(pct),
    duration: "once",
    name: `${code} · ${pct}% off`,
  });
  const res = await fetch(`${API}/coupons`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  const json = await res.json();
  if (!res.ok && json.error?.code !== "resource_already_exists") {
    throw new Error(json.error?.message || "Stripe coupon failed");
  }
  return params.get("id");
}

export function verifyWebhook(rawBody, signatureHeader, secret) {
  if (!secret) return null;
  const parts = Object.fromEntries(
    String(signatureHeader || "")
      .split(",")
      .map((p) => p.split("="))
      .filter((p) => p.length === 2)
  );
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const ok = parts.v1 && expected.length === parts.v1.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
  if (!ok) return null;
  return JSON.parse(rawBody.toString("utf8"));
}
