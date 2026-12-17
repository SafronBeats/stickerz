// MakeMerch — Stripe Checkout Sessions over the plain REST API (no SDK).
// Demo mode: with no key in .env, checkout records the order without charging.
const API = "https://api.stripe.com/v1";

function key() {
  return process.env.STRIPE_SECRET_KEY || "";
}

export const stripeEnabled = () => Boolean(key());

export async function createCheckoutSession({ items, orderId, email, customer, cartTotal }) {
  const k = key();
  if (!k) return null; // demo mode

  const amount = Math.round((cartTotal || 0) * 100); // cents
  const body = new URLSearchParams();
  body.append("mode", "payment");
  body.append("currency", "cad");
  body.append("customer_email", email);
  body.append("success_url", `${process.env.BASE_URL || "https://makemerch.ca"}/order?paid=1&id=${orderId}&session_id={CHECKOUT_SESSION_ID}`);
  body.append("cancel_url", `${process.env.BASE_URL || "https://makemerch.ca"}/checkout`);
  body.append("metadata[order_id]", orderId);
  body.append("metadata[email]", email);

  // Stripe requires STRIPE checkout line items — build a single line carrying the whole order.
  body.append("line_items[0][price_data][currency]", "cad");
  body.append("line_items[0][price_data][product_data][name]", `MakeMerch order ${orderId}`);
  body.append("line_items[0][price_data][unit_amount]", String(amount));
  body.append("line_items[0][quantity]", "1");

  const res = await fetch(`${API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${k}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || `Stripe checkout failed (${res.status})`);
  }
  return json;
}

export async function verifyWebhook(body, signature, secret) {
  if (!secret) return false;
  const parts = new Map(signature.split(",").map((kv) => kv.split("=", 2)));
  const timestamp = parts.get("t");
  const expected = parts.get("v1");
  const payload = `${timestamp}.${body}`;

  // HMAC-SHA256 of the payload, using the webhook secret.
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === expected;
}
