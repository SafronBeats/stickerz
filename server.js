// MakeMerch — zero-dependency HTTP server: routes, static, API.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, resolve, normalize } from "node:path";
import { views, render, home, shop, product, studio, cart, checkout, order, help, contact, track, notFound } from "./lib/views.js";
import { store, orderId } from "./lib/store.js";
import { products, getProduct, setRealProducts, findDuplicates, categories } from "./lib/catalog.js";
import { getPrintfulCatalog } from "./lib/printful.js";
import { getPrintifyCatalog } from "./lib/printify.js";
import { stripeEnabled, createCheckoutSession, verifyWebhook } from "./lib/stripe.js";
import { syncPrintifyOrder } from "./lib/printifyOrders.js";
import { persistDesignImage, persistProofImage, publicDesignUrl } from "./lib/design.js";

// Load .env (zero-dep, no override of existing process.env).
function loadEnv() {
  try {
    const raw = readFileSync(".env", "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i < 1) continue;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!process.env[k]) process.env[k] = v;
    }
  } catch {}
}
loadEnv();

const PORT = Number(process.env.PORT || 4330);
const PUBLIC = resolve("public");
const BASE_URL = process.env.BASE_URL || "https://makemerch.ca";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".woff2": "font/woff2",
};

function sendHtml(res, html, status = 200, headers = {}) {
  res.writeHead(status, { "Content-Type": "text/html; charset=utf-8", ...headers });
  res.end(html);
}

function sendJson(res, obj, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

function sendFile(res, filePath) {
  const mime = MIME[extname(filePath).toLowerCase()] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": mime, "Cache-Control": "public, max-age=86400" });
  res.end(readFileSync(filePath));
}

function safePath(p) {
  const resolved = resolve(join(PUBLIC, p));
  if (!resolved.startsWith(PUBLIC)) return null;
  return resolved;
}

async function readJsonBody(req) {
  let data = "";
  for await (const chunk of req) data += chunk;
  if (!data) return {};
  try { return JSON.parse(data); } catch {
    // Form-encoded bodies (the footer newsletter form posts application/x-www-form-urlencoded)
    const params = new URLSearchParams(data);
    const obj = {};
    params.forEach((value, key) => { obj[key] = value; });
    return obj;
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname.replace(/\/+$/, "") || "/";

  try {
    // Static files
    if (req.method === "GET" && (path.startsWith("/css/") || path.startsWith("/js/") || path.startsWith("/assets/") || path.startsWith("/designs/") || path.startsWith("/mockups-clean/"))) {
      const file = safePath(path.slice(1));
      if (file && existsSync(file) && statSync(file).isFile()) {
        return sendFile(res, file);
      }
      return sendNotFound(res);
    }

    // SEO
    if (path === "/sitemap.xml") return sendSitemap(res);
    if (path === "/robots.txt") return sendRobots(res);

    // API
    if (path === "/api/newsletter" && req.method === "POST") return await apiNewsletter(req, res);
    if (path === "/api/checkout" && req.method === "POST") return await apiCheckout(req, res);
    if (path === "/api/track" && req.method === "GET") return await apiTrack(req, res, url);
    if (path === "/api/orders" && req.method === "GET") return await apiOrders(req, res, url);
    if (path === "/api/printify-orders" && req.method === "GET") return await apiPrintifyOrders(req, res, url);
    if (path.startsWith("/api/printify-orders/") && req.method === "DELETE") return await apiDeletePrintifyOrder(req, res, path);
    if (path === "/api/contact" && req.method === "POST") return await apiContact(req, res);

    // Webhooks
    if (path === "/webhooks/stripe" && req.method === "POST") return await apiWebhook(req, res);
    if (path === "/webhooks/printify" && req.method === "POST") return await apiPrintifyWebhook(req, res);

    // Legacy redirects (from old site) — must run before /shop/:slug
    if (path === "/shop/tees" && req.method === "GET") {
      res.writeHead(301, { Location: "/shop?category=apparel" });
      res.end();
      return;
    }
    // The 3600 was renamed in the shop — the old slug keeps working.
    if (path === "/shop/t-shirt" && req.method === "GET") {
      res.writeHead(301, { Location: "/shop/next-level-3600-t-shirt" });
      res.end();
      return;
    }
    // The old Printify-era slugs were removed with the Printify catalog.

    // Routes
    if (path === "/" && req.method === "GET") {
      return sendHtml(res, render(home(url), { canonical: "/", title: "MakeMerch — Custom apparel & promotional merchandise, Available in Canada, no tariffs", description: "Canada's premier place to get product. Available in Canada, no tariffs — Print Geek and Duplium for apparel, Printful for Canada-available promos. No minimums, CAD pricing." }));
    }
    if (path === "/shop" && req.method === "GET") {
      const cat = url?.searchParams?.get("category");
      if (cat && cat !== "all" && !categories.some((c) => c.key === cat)) return sendNotFound(res);
      return sendHtml(res, render(shop(url), { canonical: "/shop" + url.search, title: "Shop — MakeMerch", description: "Canada's premier place to get product. Available in Canada, no tariffs — Print Geek, Duplium and Canada-available Printful products. CAD pricing, no minimums, Canada-wide shipping." }));
    }
    if (path.startsWith("/shop/") && req.method === "GET") {
      const slug = path.slice("/shop/".length);
      const p = getProduct(slug);
      if (!p) return sendNotFound(res);
      return sendHtml(res, render(product(url, slug), { canonical: "/shop/" + slug, title: `${p.name} — MakeMerch`, description: `${p.name} — available in Canada, no tariffs. CAD price, no minimums, Canada-wide shipping.` }));
    }
    if (path === "/design" && req.method === "GET") {
      return sendHtml(res, render(studio(url), { canonical: "/design", title: "Design Studio — MakeMerch", description: "Design your custom apparel or promotional merchandise in the browser. Upload artwork, set text, pick sizes — live price." }));
    }
    if (path === "/cart" && req.method === "GET") {
      return sendHtml(res, render(cart(url), { canonical: "/cart", title: "Cart — MakeMerch", description: "Your MakeMerch cart. Available in Canada, no tariffs. CAD pricing, Canada-wide shipping, GST/HST/PST estimated at checkout." }));
    }
    if (path === "/checkout" && req.method === "GET") {
      return sendHtml(res, render(checkout(url), { canonical: "/checkout", title: "Checkout — MakeMerch", description: "Secure checkout. Available in Canada, no tariffs. Canada-wide shipping. Stripe and PayPal." }));
    }
    if (path === "/order" && req.method === "GET") {
      const id = url.searchParams.get("id");
      const record = id ? store.findOrder(id) : null;
      return sendHtml(res, render(order(url, record), { canonical: "/order", title: "Order confirmed — MakeMerch", description: "Your order is on the way." }));
    }
    if (path === "/track" && req.method === "GET") {
      return sendHtml(res, render(track(url), { canonical: "/track", title: "Track your order — MakeMerch", description: "Track your MakeMerch order by order number." }));
    }
    if (path === "/help" && req.method === "GET") {
      return sendHtml(res, render(help(), { canonical: "/help", title: "Help & FAQ — MakeMerch", description: "Shipping, tax, design and orders — the answers you need." }));
    }
    if (path === "/contact" && req.method === "GET") {
      return sendHtml(res, render(contact(), { canonical: "/contact", title: "Contact — MakeMerch", description: "Talk to us about your order, design or bulk run." }));
    }

    return sendNotFound(res);
  } catch (err) {
    console.error(err);
    return sendHtml(res, render(notFound(), { canonical: "/" }), 500);
  }
});

function sendSitemap(res) {
  const urls = [
    { loc: "/", priority: "1.0" },
    { loc: "/shop", priority: "0.9" },
    { loc: "/design", priority: "0.9" },
    { loc: "/cart", priority: "0.6" },
    { loc: "/help", priority: "0.5" },
    { loc: "/track", priority: "0.5" },
    ...products.map((p) => ({ loc: `/shop/${p.slug}`, priority: "0.8" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${BASE_URL}${u.loc}</loc><priority>${u.priority}</priority><changefreq>weekly</changefreq></url>`).join("\n")}\n</urlset>`;
  res.writeHead(200, { "Content-Type": "application/xml" });
  res.end(xml);
}

function sendRobots(res) {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end(`User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`);
}

function sendNotFound(res) {
  res.statusCode = 404;
  return sendHtml(res, render(notFound(), { canonical: "/" }), 404);
}

async function apiContact(req, res) {
  const body = await readJsonBody(req);
  const email = (body.email || "").trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return sendJson(res, { error: "A valid email is required." }, 400);
  }
  if (!body.message || !String(body.message).trim()) {
    return sendJson(res, { error: "A message is required." }, 400);
  }
  store.addMessage({
    id: `MSG-${Date.now()}`,
    createdAt: new Date().toISOString(),
    firstName: String(body.firstName || "").slice(0, 80),
    lastName: String(body.lastName || "").slice(0, 80),
    email,
    subject: String(body.subject || "").slice(0, 200),
    message: String(body.message).slice(0, 5000),
  });
  return sendJson(res, { ok: true });
}

async function apiOrders(req, res, url) {
  // Read-only: recent orders, newest first. Capped at 50.
  const limit = Math.min(Math.max(Number(url?.searchParams?.get("limit") || 20), 1), 50);
  const orders = store.orders();
  const latest = [...orders].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, limit);
  return sendJson(res, { orders: latest.map((o) => ({ id: o.id, status: o.status, method: o.method, subtotal: o.subtotal, total: o.total, createdAt: o.createdAt })) });
}

async function apiDeletePrintifyOrder(req, res, path) {
  // Read-only delete: remove one order record (used for test-record cleanup).
  const orderId = path.slice("/api/printify-orders/".length).trim();
  if (!orderId) return sendJson(res, { error: "order id is required." }, 400);
  const removed = store.removePrintifyOrder(orderId);
  if (!removed) return sendJson(res, { error: "not found" }, 404);
  return sendJson(res, { ok: true, removed: removed.orderId });
}

async function apiPrintifyOrders(req, res, url) {
  // Read-only: recent Printify order events, newest first. Capped at 50.
  const limit = Math.min(Math.max(Number(url?.searchParams?.get("limit") || 20), 1), 50);
  const records = store.printifyOrders();
  const latest = [...records].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")).slice(0, limit);
  return sendJson(res, { printifyOrders: latest.map((o) => ({ orderId: o.orderId, status: o.status, lastEvent: o.lastEvent, trackingNumber: o.trackingNumber, deliveredAt: o.deliveredAt, updatedAt: o.updatedAt, events: (o.events || []).length })) });
}

async function apiTrack(req, res, url) {
  const id = (url?.searchParams?.get("id") || "").trim();
  if (!id) return sendJson(res, { error: "Track an order by order number." }, 400);
  const record = store.findOrder(id);
  if (!record) return sendJson(res, { found: false, id });
  return sendJson(res, { found: true, id: record.id, status: record.status, method: record.method, subtotal: record.subtotal, total: record.total, createdAt: record.createdAt, items: record.items || [] });
}

async function apiNewsletter(req, res) {
  const body = await readJsonBody(req);
  const email = (body.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return sendJson(res, { error: "A valid email is required." }, 400);
  }
  store.addNewsletter(email);
  return sendJson(res, { ok: true });
}

async function apiCheckout(req, res) {
  const body = await readJsonBody(req);
  const { items, email, customer, cartTotal, method } = body;
  if (!email || !items || !Array.isArray(items) || items.length === 0) {
    return sendJson(res, { error: "items and email are required." }, 400);
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return sendJson(res, { error: "A valid email is required." }, 400);
  }
  const id = orderId();
  const payMethod = method === "paypal" ? "paypal" : "stripe";
  const subtotal = items.reduce((sum, i) => sum + (Number(i.total) || 0), 0);

  // Persist the design images so the order can carry a printable image.
  const itemsWithDesign = [];
  for (let idx = 0; idx < items.length; idx += 1) {
    const i = items[idx];
    const path = await persistDesignImage({ designArt: i.designArt, designText: i.designText, designFont: i.designFont, _idx: idx }, id);
    const proofPath = await persistProofImage({ proofImage: i.proofImage, _idx: idx }, id);
    itemsWithDesign.push({
      slug: i.slug, name: i.name, qty: i.qty, size: i.size, colorName: i.colorName || null,
      unit: i.unit, total: i.total,
      design: i.design || null,
      designFont: i.designFont || null,
      designImagePath: path,
      designImageUrl: publicDesignUrl(path),
      proofImagePath: proofPath,
      proofImageUrl: publicDesignUrl(proofPath),
    });
  }

  const record = {
    id,
    createdAt: new Date().toISOString(),
    status: payMethod === "stripe" && process.env.STRIPE_SECRET_KEY ? "pending" : "demo",
    method: payMethod,
    email,
    customer: customer || {},
    items: itemsWithDesign,
    subtotal: Math.round(subtotal * 100) / 100,
    total: Math.round((cartTotal || subtotal) * 100) / 100,
  };
  store.addOrder(record);

  if (stripeEnabled() && payMethod === "stripe") {
    try {
      const session = await createCheckoutSession({ items, orderId: id, email, customer, cartTotal });
      if (session?.url) {
        return sendJson(res, { ok: true, demo: false, id, url: session.url });
      }
    } catch (err) {
      console.error("Stripe error:", err);
      return sendJson(res, { ok: false, demo: true, id, error: err.message });
    }
  }
  return sendJson(res, { ok: true, demo: true, id, method: payMethod, redirect: `/order?id=${id}` });
}

async function verifyPrintifySignature(body, signatureHeader, secret) {
  // Printify sends "sha256=<hex HMAC-SHA256(raw body)>", keyed with the secret
  // as a UTF-8 string. Web Crypto — same pattern as the Stripe verify.
  if (!secret || !signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const received = signatureHeader.slice("sha256=".length).trim();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  const hex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === received;
}

// Dedup guard for repeated deliveries (Printify retries 4xx/5xx up to 3x).
const printifyEventsSeen = new Set();

async function apiPrintifyWebhook(req, res) {
  const secret = process.env.PRINTIFY_WEBHOOK_SECRET || "";
  if (!secret) {
    res.writeHead(400);
    res.end("webhook secret not configured");
    return;
  }
  let body = "";
  for await (const chunk of req) body += chunk;

  const sig = req.headers["x-pfy-signature"] || "";
  if (!sig || !(await verifyPrintifySignature(body, sig, secret))) {
    res.writeHead(400);
    res.end("signature mismatch");
    return;
  }

  try {
    const event = JSON.parse(body);
    // Acknowledge every event — unknown types must still return 200, or
    // Printify counts the delivery as failed and may block the webhook.
    if (event?.id && printifyEventsSeen.has(event.id)) {
      console.log(`Printify webhook: duplicate ${event.type} (${event.id}) — skipped`);
      res.writeHead(200);
      res.end("ok");
      return;
    }
    if (event?.id) {
      printifyEventsSeen.add(event.id);
      if (printifyEventsSeen.size > 500) printifyEventsSeen.clear(); // keep the set bounded
    }
    // Map the order event into the store (durable, deduped by event id).
    const record = store.recordPrintifyEvent(event);
    if (record) {
      console.log(`Printify webhook: ${event.type} → store (${record.orderId} · ${record.status})`);
    } else {
      // No resource id — log only, don't fail the ack.
      console.log(`Printify webhook: ${event.type} (id: ${event.id}) — no resource id, logged only`);
    }
  } catch (err) {
    console.error("Printify webhook parse error:", err);
  }

  res.writeHead(200);
  res.end("ok");
}

async function apiWebhook(req, res) {
  const sig = req.headers["stripe-signature"] || "";
  const secret = process.env.STRIPE_WEBHOOK_SECRET || "";
  let body = "";
  for await (const chunk of req) body += chunk;

  if (!secret) {
    // Webhook endpoint is live but not configured — reject so Stripe retries.
    res.writeHead(400);
    res.end("webhook secret not configured");
    return;
  }
  if (!sig || !(await verifyWebhook(body, sig, secret))) {
    res.writeHead(400);
    res.end("signature mismatch");
    return;
  }

  try {
    const event = JSON.parse(body);
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data?.object;
      const orderId = session?.metadata?.order_id;
      if (orderId) {
        const updated = store.updateOrder(orderId, { status: "paid", stripeSessionId: session?.id || null });
        console.log(`Stripe webhook: marked order paid (${event.type})`, orderId, updated ? "OK" : "NOT FOUND");
        // The order is paid — send it to Printify to print and ship it.
        // Fire-and-forget: a Printify failure must not fail the webhook
        // (Stripe would retry and double-mark), so errors are logged only.
        const record = store.findOrder(orderId);
        if (record) {
          const sync = syncPrintifyOrder(record, getProduct, store).catch((err) =>
            console.error("Printify sync crashed:", err?.message || err)
          );
          await sync;
        }
      } else {
        console.log(`Stripe webhook: ${event.type} but no order_id in metadata`);
      }
    } else {
      console.log("Stripe webhook received:", event.type);
    }
  } catch (err) {
    console.error("Webhook parse error:", err);
    res.writeHead(200);
    res.end("ok");
    return;
  }

  res.writeHead(200);
  res.end("ok");
}

// Load the real catalogs before listening. Printful is empty pending
// re-curation (all 10 curated products were removed); Print Geek is the only
// source. Falls back to nothing if the token is missing or the API fails.
(async () => {
  let printful = [], printfulError = null;
  try {
    printful = await getPrintfulCatalog();
    if (!printful.length && !process.env.PRINTFUL_API_TOKEN) printfulError = "PRINTFUL_API_TOKEN missing";
  } catch (err) {
    printfulError = err?.message || String(err);
  }

  let printify = [], printifyError = null;
  try {
    printify = await getPrintifyCatalog();
  } catch (err) {
    printifyError = err?.message || String(err);
  }

  const combined = [...printful, ...printify];
  const swapped = setRealProducts({ printful, printify });
  const duplicates = findDuplicates(combined);

  // Verification report — printed to the server log at startup.
  console.log("\n=== Inventory sync report ===");
  console.log(`Printful:  ${printful.length} products loaded`);
  if (printfulError && !printful.length) console.log(`  (error: ${printfulError})`);
  const byProvider = printify.reduce((acc, p) => { acc[p.tag] = (acc[p.tag] || 0) + 1; return acc; }, {});
  const providerBreakdown = Object.entries(byProvider).map(([name, count]) => `${name}: ${count}`).join(" | ") || "0";
  console.log(`Canada-fulfilled (Printify): ${printify.length} products loaded (${providerBreakdown})`);
  if (printifyError && !printify.length) console.log(`  (error: ${printifyError})`);
  console.log(`Total real: ${combined.length} | catalog size: ${products.length}`);
  if (duplicates.length) {
    console.log(`Duplicates flagged for manual review: ${duplicates.length}`);
    for (const d of duplicates) console.log(`  - "${d.name}": ${d.products.map((p) => `${p.supplier}:${p.name}`).join(" | ")}`);
  } else {
    console.log("Duplicates flagged: none");
  }
  console.log("============================\n");

  if (!swapped) {
    console.log("Providers returned 0 products — keeping the empty catalog");
  }

  server.listen(PORT, () => {
    console.log(`MakeMerch running on http://localhost:${PORT}`);
  });
})();
