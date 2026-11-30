// PayPal Orders v2 over REST. Set PAYPAL_CLIENT_ID + PAYPAL_SECRET to go live.
// PAYPAL_ENV=live switches from sandbox to production.
const base = () =>
  process.env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

export const paypalEnabled = () => Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_SECRET);

async function token() {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`).toString("base64");
  const res = await fetch(`${base()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error_description || "PayPal auth failed");
  return json.access_token;
}

const usd = (cents) => (cents / 100).toFixed(2);

export async function createOrder({ order, items, baseUrl }) {
  const access = await token();
  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: order.id,
        description: `MAKEMERCH order ${order.id}`.slice(0, 127),
        custom_id: order.id,
        amount: {
          currency_code: "USD",
          value: usd(order.total),
          breakdown: {
            item_total: { currency_code: "USD", value: usd(order.subtotal) },
            discount: { currency_code: "USD", value: usd(order.discount || 0) },
          },
        },
        items: items.map((i) => ({
          name: `${i.name} — ${i.sizeLabel}`.slice(0, 127),
          sku: `${i.slug}-${i.size}`.slice(0, 127),
          quantity: String(i.qty),
          unit_amount: { currency_code: "USD", value: usd(i.unit) },
          category: "PHYSICAL_GOODS",
        })),
      },
    ],
    application_context: {
      brand_name: "MAKEMERCH",
      landing_page: "NO_PREFERENCE",
      user_action: "PAY_NOW",
      shipping_preference: "GET_FROM_FILE",
      return_url: `${baseUrl}/checkout/paypal/return?order=${encodeURIComponent(order.id)}`,
      cancel_url: `${baseUrl}/cart?canceled=1`,
    },
  };
  const res = await fetch(`${base()}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "PayPal order failed");
  const approve = (json.links || []).find((l) => l.rel === "approve" || l.rel === "payer-action");
  return { id: json.id, approveUrl: approve?.href };
}

export async function captureOrder(paypalOrderId) {
  const access = await token();
  const res = await fetch(`${base()}/v2/checkout/orders/${paypalOrderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "PayPal capture failed");
  return json;
}
