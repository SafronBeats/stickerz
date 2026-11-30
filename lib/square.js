// Square Checkout Links over the plain REST API — no SDK dependency.
// Set SQUARE_ACCESS_TOKEN to go live. Without it the store runs in demo mode.
//
// The store prices in USD, but the Square location only processes CAD. We
// convert at checkout time using a live USD→CAD rate (cached for 1 hour with
// a static fallback). Display prices stay in USD; the Square checkout link
// charges in CAD.
import crypto from "node:crypto";

const API = "https://connect.squareup.com/v2";

function key() {
  const k = process.env.SQUARE_ACCESS_TOKEN;
  return k ? k.trim() : null;
}

export const squareEnabled = () => Boolean(key());

// -- USD→CAD conversion ------------------------------------------------------
const RATE_TTL = 60 * 60 * 1000; // 1 hour
let rateCache = null;

async function usdToCadRate() {
  const now = Date.now();
  if (rateCache && now - rateCache.at < RATE_TTL) return rateCache.rate;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(12_000),
    });
    if (res.ok) {
      const json = await res.json();
      const rate = json?.rates?.CAD;
      if (typeof rate === "number" && rate > 0) {
        rateCache = { at: now, rate };
        return rate;
      }
    }
  } catch {
    // fall through to fallback
  }
  return 1.42; // last-resort estimate when the rate fetch fails
}

const toCad = (usdCents, rate) => Math.round(usdCents * rate);

// -- Location + order line items ----------------------------------------------
let locationCache = null;

async function getLocation() {
  if (locationCache) return locationCache;
  const res = await fetch(`${API}/locations`, {
    headers: {
      Authorization: `Bearer ${key()}`,
      "Square-Version": "2026-11-18",
      "User-Agent": "Mozilla/5.0",
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Square locations failed (${res.status})`);
  const json = await res.json();
  const loc = (json.locations || [])[0];
  if (!loc) throw new Error("No Square location found on this account");
  locationCache = loc;
  return loc;
}

export async function createCheckoutSession({ order, items, baseUrl }) {
  const loc = await getLocation();
  const rate = await usdToCadRate();
  const totalCents = toCad(order.total, rate);
  const qty = (order.items || []).reduce((s, i) => s + i.qty, 0) || 1;
  const firstName = (order.items || [])[0]?.name || "MAKEMERCH";

  const body = {
    idempotency_key: `${order.id}-${Date.now()}`,
    order: {
      location_id: loc.id,
      name: `MAKEMERCH order ${order.id}`,
      line_items: [
        {
          name: `${firstName} × ${qty}`,
          quantity: "1",
          base_price_money: { amount: totalCents, currency: "CAD" },
        },
      ],
    },
    checkout_options: { allow_tipping: false },
  };
  if (order.email) body.pre_populated_data = { buyer_email: order.email };

  const doPost = (b) =>
    fetch(`${API}/online-checkout/payment-links`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key()}`,
        "Square-Version": "2026-11-18",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0",
      },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(20_000),
    });

  let res = await doPost(body);
  let json = await res.json().catch(() => ({}));

  // Square rejects reserved placeholder addresses (e.g. example.com). Retry
  // without the pre-filled email so the checkout still completes.
  if (!res.ok && json.errors?.some((e) => e.code === "INVALID_EMAIL_ADDRESS") && body.pre_populated_data) {
    const fallback = { ...body };
    delete fallback.pre_populated_data;
    res = await doPost(fallback);
    json = await res.json().catch(() => ({}));
  }

  if (!res.ok) throw new Error(json.errors?.[0]?.detail || `Square checkout failed (${res.status})`);
  const link = json.payment_link || {};
  return { id: link.id, url: link.url };
}

// -- Coupons: Square has no Stripe-style coupons. The discount is already
// computed server-side and included in the order total, so we record the
// code and move on.
export async function createCoupon({ code, pct, orderId }) {
  return `${code}-${orderId}`.slice(0, 40);
}

// -- Webhook signature verification -------------------------------------------
// Square signs: HMAC-SHA256(signature_key, notification_url + raw_body),
// base64-encoded, sent as x-square-hmacsha256-signature.
export function verifyWebhook(rawBody, signatureHeader, signatureKey, notificationUrl) {
  if (!signatureKey || !signatureHeader) return null;
  const base = `${notificationUrl || ""}`;
  const expected = crypto.createHmac("sha256", signatureKey).update(base + rawBody.toString("utf8")).digest("base64");
  if (expected.length !== signatureHeader.length) return null;
  const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  if (!ok) return null;
  return JSON.parse(rawBody.toString("utf8"));
}
