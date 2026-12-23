// MakeMerch — send a paid order to Printify as a print+ship order.
//
// The checkout flow records the order locally and hands off to Stripe.
// Printify only receives orders through this module — without it, a paid
// order is charged but never printed or shipped (the customer never gets
// their product and the order silently dies). Wired into the Stripe webhook
// when an order transitions to "paid".
//
// Idempotency: an order is only synced once — the record carries
// `printifySyncId` once sent, so repeated webhook deliveries skip it.

const API = "https://api.printify.com/v1";

async function fetchOrder(order, getProduct) {
  const SHOP_ID = process.env.PRINTIFY_SHOP_ID || "29933879";
  const TOKEN = process.env.PRINTIFY_API_TOKEN;
  if (!TOKEN) {
    console.error("Printify sync skipped: PRINTIFY_API_TOKEN missing");
    return null;
  }
  const items = (order.items || []).filter((i) => i && i.slug);
  if (items.length === 0) {
    console.error(`Printify sync: order ${order.id} has no items — skipped`);
    return null;
  }
  const lineItems = [];
  for (const item of items) {
    const p = getProduct(item.slug);
    if (!p) {
      // Unknown slug — don't drop the whole order, but log it honestly.
      console.error(`Printify sync: unknown slug "${item.slug}" in order ${order.id} — skipped`);
      continue;
    }
    if (!p.printifyId) {
      console.error(`Printify sync: product "${item.slug}" has no printifyId — skipped`);
      continue;
    }
    // Design-carrying items: use the blueprint form, which is the only
    // line-item form that accepts print_areas. The design image is fetched
    // by Printify from the public URL stored on the order.
    const designUrl = item.designImageUrl || null;
    if (designUrl && p.blueprintId && p.printProviderId && p.printifyVariantId) {
      lineItems.push({
        blueprint_id: p.blueprintId,
        print_provider_id: p.printProviderId,
        variant_id: p.printifyVariantId,
        print_areas: { front: designUrl },
        quantity: Math.max(1, Math.round(Number(item.qty) || 1)),
      });
      // Continue the loop — other items in the order may still need to resolve.
      continue;
    }
    lineItems.push({
      product_id: p.printifyId,
      variant_id: p.printifyVariantId || undefined,
      quantity: Math.max(1, Math.round(Number(item.qty) || 1)),
    });
  }
  if (lineItems.length === 0) {
    console.error(`Printify sync: order ${order.id} — no line items resolved — skipped`);
    return null;
  }

  const c = order.customer || {};
  const address = {
    first_name: String(c.firstName || c.first_name || "").trim(),
    last_name: String(c.lastName || c.last_name || "").trim(),
    email: order.email || c.email || "",
    address1: String(c.address1 || c.address_line1 || "").trim(),
    address2: String(c.address2 || c.address_line2 || "").trim() || undefined,
    city: String(c.city || "").trim(),
    region: String(c.province || c.region || "").trim(),
    zip: String(c.zip || c.postal_code || "").trim(),
    country: String(c.country || "CA").trim() || "CA",
    phone: String(c.phone || c.phone_number || "").trim() || undefined,
  };

  if (!address.address1 || !address.city || !address.zip) {
    // Printify requires a real delivery address — fail loudly, let the order
    // stay paid but unprinted rather than send a broken order.
    console.error(`Printify sync: order ${order.id} missing address — skipped`);
    return null;
  }

  const body = {
    external_id: order.id,
    line_items: lineItems.map((li) => {
      // Blueprint-form items keep their design-bearing shape as-is;
      // product-form items stay the simple product_id shape.
      if (li.blueprint_id) return li;
      const item = { product_id: li.product_id, quantity: li.quantity };
      if (li.variant_id) item.variant_id = li.variant_id;
      return item;
    }),
    address_to: address,
    send_shipment_confirmation: true,
  };
  try {
    const res = await fetch(`${API}/shops/${SHOP_ID}/orders.json`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
        "User-Agent": "Node.js",
      },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      console.error(`Printify sync failed (${order.id}): HTTP ${res.status} — ${json?.error?.message || JSON.stringify(json).slice(0, 300)}`);
      return null;
    }
    console.log(`Printify sync: order ${order.id} → printify order ${json?.id || "?"}`);
    return json;
  } catch (err) {
    console.error(`Printify sync error:`, err?.message || err);
    return null;
  }
}

// Send the order to Printify once it is paid. `store` is passed in (the
// server already imports it). The caller should mark the order paid via
// store.updateOrder first — this sets printifySyncId on success.
export async function syncPrintifyOrder(order, getProduct, store) {
  if (!order) return null;
  if (order.printifySyncId) return null; // already synced — idempotent
  const result = await fetchOrder(order, getProduct);
  if (result?.id) {
    store.updateOrder(order.id, { printifySyncId: result.id });
  }
  return result;
}
