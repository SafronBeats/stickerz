// Stripe Checkout Sessions over the plain REST API — no SDK dependency.
// Set STRIPE_SECRET_KEY to go live. Without it the store runs in demo mode.
//
// Checkout is a redirect: the session is created server-side with the order's
// total already computed (server-authoritative), the customer pays on the
// hosted Stripe page, and the success URL lands back at the order page with
// ?paid=1 to flip the order to paid.
import crypto from "node:crypto";

const API = "https://api.stripe.com/v1";

function key() {
  const k = process.env.STRIPE_SECRET_KEY;
  return k ? k.trim() : null;
}

export const stripeEnabled = () => Boolean(key());

export async function createCheckoutSession({ order, items, baseUrl }) {
  // Stripe accepts form-encoded bodies. One line item carrying the order
  // total — the server is the source of truth for the number.
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", `${baseUrl}/order/${order.id}?paid=1`);
  body.set("cancel_url", `${baseUrl}/checkout`);
  body.set("line_items[0][price_data][currency]", "usd");
  body.set("line_items[0][price_data][unit_amount]", String(order.total));
  body.set("line_items[0][price_data][product_data][name]", `MAKEMERCH order ${order.id}`);
  body.set("line_items[0][quantity]", "1");
  if (order.email) body.set("customer_email", order.email);
  body.set("metadata[order_id]", order.id);
  body.set("metadata[promo_code]", order.promoCode || "");

  const res = await fetch(`${API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0",
    },
    body: body.toString(),
    signal: AbortSignal.timeout(20_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `Stripe checkout failed (${res.status})`);
  }
  const session = json || {};
  return { id: session.id, url: session.url };
}

// -- Webhook signature verification ------------------------------------------
// Stripe signs the payload with: t=<timestamp>,v1=<hash> — the hash is
// HMAC-SHA256(webhook_secret, `${t}.${rawBody}`) — base64-encoded.
export function verifyWebhook(rawBody, signatureHeader, signatureKey) {
  if (!signatureKey || !signatureHeader) return null;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const i = p.indexOf("=");
      return i === -1 ? [p, ""] : [p.slice(0, i), p.slice(i + 1)];
    })
  );
  const timestamp = parts.t;
  const signatures = [parts.v1].filter(Boolean);
  if (!timestamp || !signatures.length) return null;
  const signed = `${timestamp}.${rawBody.toString("utf8")}`;
  const keyBuf = Buffer.from(signatureKey, "utf8");
  for (const sig of signatures) {
    const expected = crypto.createHmac("sha256", keyBuf).update(signed).digest("base64");
    if (expected.length !== sig.length) continue;
    const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
    if (ok) {
      try {
        return JSON.parse(rawBody.toString("utf8"));
      } catch {
        return null;
      }
    }
  }
  return null;
}
