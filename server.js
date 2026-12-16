// MAKEMERCH storefront — zero-dependency Node server.
// Run: npm start   →   http://localhost:4330
import { createServer } from "node:http";
import { readFile, stat, writeFile, mkdir } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

import { getProduct, PRODUCTS, CATEGORIES } from "./lib/catalog.js";
import { quote, priceCart, money, newOrderId, applyPromo, publicProduct } from "./lib/pricing.js";
import { saveOrder, getOrder, addSubscriber, saveMessage } from "./lib/store.js";
import { stripeEnabled, createCheckoutSession, verifyWebhook as verifyStripeWebhook } from "./lib/stripe.js";
import { paypalEnabled, createOrder as createPaypalOrder, captureOrder } from "./lib/paypal.js";
import { startMockup, pollMockup } from "./lib/mockup.js";
import { getNonce, embedUrl } from "./lib/edm.js";
import * as views from "./lib/views.js";

// ------------------------------------------------------------------ env
const ROOT = fileURLToPath(new URL(".", import.meta.url));
if (existsSync(join(ROOT, ".env"))) {
  for (const line of readFileSync(join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const PORT = Number(process.env.PORT || 4330);
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const PUBLIC = join(ROOT, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
};

const send = (res, status, body, type = "text/html; charset=utf-8", extra = {}) => {
  res.writeHead(status, { "Content-Type": type, ...SECURITY_HEADERS, ...extra });
  res.end(body);
};
const json = (res, status, data) =>
  send(res, status, JSON.stringify(data), "application/json", { "Cache-Control": "no-store" });
const redirect = (res, location, status = 303) => {
  res.writeHead(status, { Location: location, ...SECURITY_HEADERS });
  res.end();
};

function serveSitemap(res) {
  const base = "https://makemerch.ca";
  const staticPages = ["/", "/shop", "/design", "/samples", "/help", "/crew-pass", "/contact", "/track", "/cart", "/checkout"];
  const categories = CATEGORIES.map((c) => `/shop/${c.key}`);
  const products = PRODUCTS.filter((p) => !p.hidden).map((p) => `/shop/${p.slug}`);
  // Some product slugs collide with category keys — the product page wins,
  // so the sitemap lists them once.
  const urls = [...new Set([...staticPages, ...categories, ...products])]
    .map((p) => `  <url><loc>${base}${p}</loc></url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  send(res, 200, xml, "application/xml");
}

function readBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function serveStatic(res, pathname) {
  const rel = normalize(pathname.replace(/^\/+/, "")).replace(/^(\.\.[/\\])+/, "");
  const file = join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC)) return send(res, 403, "Forbidden", "text/plain");
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error("not a file");
    const body = await readFile(file);
    const immutable = rel.startsWith("assets/");
    send(res, 200, body, MIME[extname(file).toLowerCase()] || "application/octet-stream", {
      "Cache-Control": immutable ? "public, max-age=86400" : "no-cache",
      "Content-Length": body.length,
    });
  } catch {
    send(res, 404, "Not found", "text/plain");
  }
}


const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ------------------------------------------------------------------ checkout
const MOCKUP_MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };

async function serveMockupArt(res, id, ext) {
  const safeId = String(id || "").replace(/[^a-z0-9-]/gi, "");
  if (!safeId) return send(res, 400, "Bad id", "text/plain");
  const file = join(ROOT, "data", "mockups", `${safeId}.${ext}`);
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error("not a file");
    const body = await readFile(file);
    send(res, 200, body, MOCKUP_MIME["." + ext] || "application/octet-stream", { "Cache-Control": "public, max-age=3600", "Content-Length": body.length });
  } catch {
    send(res, 404, "Not found", "text/plain");
  }
}

async function handleApiMockup(req, res) {
  let payload;
  try {
    payload = JSON.parse((await readBody(req, 8_000_000)).toString("utf8"));
  } catch {
    return json(res, 400, { error: "Invalid JSON body (or artwork over the size limit)." });
  }
  const result = await startMockup({ slug: String(payload.slug || ""), image: payload.image });
  if (result.status === "ready" || result.status === "pending") return json(res, 200, result);
  const code = result.status === "unsupported" || result.status === "invalid" ? 400 : 502;
  return json(res, code, result);
}

async function handleApiMockupPoll(res, taskKey) {
  const result = await pollMockup(taskKey);
  return json(res, 200, result);
}

async function handleApiEdmNonce(res) {
  const result = await getNonce();
  if (result.error) return json(res, 503, { error: result.error, status: result.status || 503 });
  return json(res, 200, { nonce: result.nonce, expires_at: result.expires_at, embedUrl: embedUrl(result.nonce) });
}

async function handleApiCheckout(req, res) {
  let payload;
  try {
    payload = JSON.parse((await readBody(req, 16_000_000)).toString("utf8"));
  } catch {
    return json(res, 400, { error: "Invalid JSON body (or artwork over the size limit)." });
  }
  const customer = payload.customer || {};
  const required = ["email", "firstName", "lastName", "address1", "city", "state", "zip", "country"];
  const missing = required.filter((f) => !String(customer[f] || "").trim());
  if (missing.length) return json(res, 400, { error: `Missing: ${missing.join(", ")}` });
  if (!EMAIL_RE.test(customer.email)) return json(res, 400, { error: "Enter a valid email." });

  const priced = priceCart(payload.items, payload.promo);
  if (priced.errors.length) return json(res, 400, { error: priced.errors[0], errors: priced.errors });
  if (!priced.items.length) return json(res, 400, { error: "Your cart is empty." });

  const method = payload.method === "paypal" ? "paypal" : "stripe";
  const order = {
    id: newOrderId(),
    createdAt: new Date().toISOString(),
    status: "pending",
    method,
    email: customer.email,
    customer: {
      firstName: customer.firstName,
      lastName: customer.lastName,
      address1: customer.address1,
      address2: customer.address2 || "",
      city: customer.city,
      state: customer.state,
      zip: customer.zip,
      country: customer.country,
      phone: customer.phone || "",
    },
    notes: String(payload.notes || "").slice(0, 1000),
    items: priced.items,
    subtotal: priced.subtotal,
    discount: priced.discount,
    promoCode: priced.promo?.code || null,
    shipping: priced.shipping,
    total: priced.total,
  };

  await saveOrder(order);

  // Artwork arrives base64-encoded so checkout stays a single JSON request.
  if (payload.artwork?.data) {
    const buf = Buffer.from(String(payload.artwork.data), "base64");
    if (buf.length > 8 * 1024 * 1024) {
      return json(res, 400, { error: "Artwork must be under 8 MB. Email it to art@makemerch.ca." });
    }
    const safe = String(payload.artwork.name || "artwork").replace(/[^\w.\-]+/g, "-").slice(-80) || "artwork";
    const rel = `uploads/${order.id}-${safe}`;
    try {
      await mkdir(join(ROOT, "data", "uploads"), { recursive: true });
      await writeFile(join(ROOT, "data", rel), buf);
      await saveOrder({ ...order, artwork: { name: safe, size: buf.length, path: rel } });
    } catch (err) {
      console.error("[artwork]", err.message);
      await saveOrder({ ...order, artwork: { name: safe, size: buf.length, path: null } });
    }
  }

  // Demo mode: no provider configured. Record the order and move on.
  if (method === "stripe" && !stripeEnabled()) {
    await saveOrder({ ...order, status: "demo" });
    return json(res, 200, { url: `/order/${order.id}?demo=1`, mode: "demo" });
  }
  if (method === "paypal" && !paypalEnabled()) {
    await saveOrder({ ...order, status: "demo" });
    return json(res, 200, { url: `/order/${order.id}?demo=1`, mode: "demo" });
  }

  try {
    if (method === "paypal") {
      const pp = await createPaypalOrder({ order, items: priced.items, baseUrl: BASE_URL });
      await saveOrder({ ...order, paypalOrderId: pp.id });
      return json(res, 200, { url: pp.approveUrl, mode: "paypal" });
    }
    const session = await createCheckoutSession({ order, items: priced.items, baseUrl: BASE_URL });
    await saveOrder({ ...order, stripeSessionId: session.id });
    return json(res, 200, { url: session.url, mode: "stripe" });
  } catch (err) {
    console.error("[checkout]", err.message);
    await saveOrder({ ...order, status: "pending", error: err.message });
    return json(res, 502, { error: err.message || "Payment provider error." });
  }
}

async function handlePaypalReturn(req, res, url) {
  const id = url.searchParams.get("order");
  const token = url.searchParams.get("token");
  const order = id ? await getOrder(id) : null;
  if (!order) return redirect(res, "/cart");
  if (order.status === "paid") return redirect(res, `/order/${order.id}?paid=1`);
  try {
    if (token) await captureOrder(token);
    await saveOrder({ ...order, status: "paid", paidAt: new Date().toISOString(), paypalOrderId: token || order.paypalOrderId });
    redirect(res, `/order/${order.id}?paid=1`);
  } catch (err) {
    console.error("[paypal capture]", err.message);
    await saveOrder({ ...order, error: err.message });
    redirect(res, `/order/${order.id}`);
  }
}

// ------------------------------------------------------------------ routes
const server = createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);
  const page = (res, view, status = 200) => send(res, status, views.layout({ ...view, path: url.pathname }));
  const path = url.pathname;
  const method = req.method || "GET";

  try {
    // ---- api
    if (path === "/api/price" && method === "POST") {
      const body = JSON.parse((await readBody(req)).toString("utf8"));
      const product = getProduct(String(body.slug || ""));
      if (!product) return json(res, 404, { error: "Unknown product." });
      const q = quote(product, { sizeKey: body.size, finishKey: body.finish, qty: body.qty });
      return json(res, 200, { ...q, money: money(q.total), per: money(q.unit) });
    }

    if (path === "/api/cart" && method === "POST") {
      const body = JSON.parse((await readBody(req)).toString("utf8"));
      const priced = priceCart(body.items, body.promo);
      return json(res, 200, {
        ...priced,
        formatted: {
          subtotal: money(priced.subtotal),
          discount: money(priced.discount),
          total: money(priced.total),
          shipping: money(priced.shipping),
        },
      });
    }

    if (path === "/api/checkout" && method === "POST") return handleApiCheckout(req, res);

    if (path === "/api/newsletter" && method === "POST") {
      const body = JSON.parse((await readBody(req)).toString("utf8"));
      if (!EMAIL_RE.test(String(body.email || ""))) return json(res, 400, { error: "Enter a valid email." });
      const out = await addSubscriber(body.email, body.source || "site");
      return json(res, 200, out);
    }

    if (path === "/api/contact" && method === "POST") {
      const body = JSON.parse((await readBody(req)).toString("utf8"));
      if (!EMAIL_RE.test(String(body.email || ""))) return json(res, 400, { error: "Enter a valid email." });
      await saveMessage({
        name: String(body.name || "").slice(0, 120),
        email: String(body.email || "").slice(0, 200),
        message: String(body.message || "").slice(0, 4000),
        at: new Date().toISOString(),
      });
      return json(res, 200, { ok: true });
    }

    if (path.startsWith("/files/mockup/") && method === "GET") {
      const m = path.match(/^\/files\/mockup\/([a-z0-9-]+)\.(png|jpe?g|webp)$/i);
      if (!m) return send(res, 404, "Not found", "text/plain");
      return serveMockupArt(res, m[1], m[2].toLowerCase());
    }

    if (path === "/api/mockup" && method === "POST") return handleApiMockup(req, res);

    if (path === "/api/edm/nonce" && method === "GET") return handleApiEdmNonce(res);

    const mockupPoll = path.match(/^\/api\/mockup\/(gt-[0-9]+|[a-zA-Z0-9-]+)$/);
    if (mockupPoll && method === "GET") return handleApiMockupPoll(res, mockupPoll[1]);

    if (path === "/webhooks/stripe" && method === "POST") {
      const raw = await readBody(req);
      const event = verifyStripeWebhook(raw, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET);
      if (!event) return json(res, 400, { error: "Bad signature." });

      // The session carries its order id in metadata (see createCheckoutSession).
      const obj = event?.data?.object ?? {};
      const id = obj.metadata?.order_id || null;
      if (id && event?.type === "checkout.session.completed") {
        const order = await getOrder(id);
        if (order && order.status !== "paid") {
          await saveOrder({ ...order, status: "paid", paidAt: new Date().toISOString(), stripeSessionId: obj.id || null });
        }
      }
      return json(res, 200, { received: true });
    }

    if (path === "/checkout/paypal/return" && method === "GET") return handlePaypalReturn(req, res, url);

    if (path === "/sitemap.xml") return serveSitemap(res);

    // ---- pages
    if (method !== "GET" && method !== "HEAD") return send(res, 405, "Method not allowed", "text/plain");

    if (path.startsWith("/assets/") || path.startsWith("/css/") || path.startsWith("/js/") || path.startsWith("/lab/") || path === "/favicon.svg" || path === "/robots.txt") {
      return serveStatic(res, path);
    }

    if (path === "/") return page(res, views.home());

    // /tees is retired — the canonical page is the product page.
    if (path === "/tees") return redirect(res, "/shop/tour-tees", 301);

    if (path === "/shop") return page(res, await views.shop(url.searchParams.get("c"), url.searchParams.get("m")));

    if (path.startsWith("/shop/")) {
      const slug = decodeURIComponent(path.slice(6)).replace(/\/$/, "");
      // Product first — magnets/buttons/keychains collide with category keys,
      // so the product page wins and the category lives at /shop?c=<key>.
      if (getProduct(slug)) {
        const view = await views.productPage(slug);
        if (view) return page(res, view);
      }
      if (CATEGORIES.some((c) => c.key === slug)) return page(res, await views.shop(slug));
      return page(res, views.notFound(), 404);
    }

    if (path === "/cart") return page(res, views.cart());
    if (path === "/checkout") return page(res, views.checkout({ stripeOn: stripeEnabled(), paypalOn: paypalEnabled() }));
    if (path === "/help") return page(res, views.help());
    if (path === "/design") return page(res, views.design());
    if (path === "/samples") return page(res, views.samples());
    if (path === "/crew-pass") return page(res, views.crewPass());
    if (path === "/contact") return page(res, views.contact());

    if (path === "/track") {
      const id = url.searchParams.get("order");
      if (!id) return page(res, views.track(null));
      const order = await getOrder(id.trim().toUpperCase());
      return page(res, views.track(order, order ? null : `No order found for “${id}”. Check the number and try again.`));
    }

    if (path.startsWith("/order/")) {
      const id = decodeURIComponent(path.slice(7)).split("?")[0];
      const order = await getOrder(id);
      if (!order) return page(res, views.notFound(), 404);
      const paid = url.searchParams.get("paid") === "1";
      const demo = url.searchParams.get("demo") === "1";
      if (paid && order.status !== "paid") {
        await saveOrder({ ...order, status: "paid", paidAt: new Date().toISOString() });
        order.status = "paid";
      }
      return page(res, views.orderPage(order, { justPaid: paid, demo: demo || order.status === "demo" }));
    }

    if (path === "/robots.txt") return send(res, 200, "User-agent: *\nAllow: /\n", "text/plain");

    return page(res, views.notFound(), 404);
  } catch (err) {
    console.error("[server]", err);
    if (!res.headersSent) send(res, 500, "Something went wrong on the press.", "text/plain");
    else res.end();
  }
});

server.listen(PORT, () => {
  console.log(`\n  MAKEMERCH — http://localhost:${PORT}`);
  console.log(`  products: ${PRODUCTS.filter((p) => !p.hidden).length}  ·  stripe: ${stripeEnabled() ? "live" : "demo"}  ·  paypal: ${paypalEnabled() ? "live" : "demo"}\n`);
});
