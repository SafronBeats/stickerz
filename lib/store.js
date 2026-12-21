// MakeMerch — local JSON storage for orders, newsletter signups and contact messages.
// Simple, file-based, atomic — enough for a hands-off store. Swap for real storage
// before serious volume.

import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";

// Data directory — override with DATA_DIR for persistent storage (e.g. a
// Render Disk mounted at a fixed path). Falls back to ./data for local dev.
const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), "data");

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = path + ".tmp";
  writeFileSync(tmp, JSON.stringify(value, null, 2));
  renameSync(tmp, path);
}

const PRINTIFY_STATUS = {
  "order:created": "placed",
  "order:updated": "updated",
  "order:line-item:canceled": "line-item-canceled",
  "order:sent-to-production": "in-production",
  "order:shipment:created": "shipped",
  "order:shipment:delivered": "delivered",
  "order:refunded": "refunded",
};

export const store = {
  orders: () => readJson(join(DATA_DIR, "orders.json"), []),
  addOrder: (order) => {
    const orders = readJson(join(DATA_DIR, "orders.json"), []);
    orders.push(order);
    writeJson(join(DATA_DIR, "orders.json"), orders);
    return order;
  },
  findOrder: (id) => readJson(join(DATA_DIR, "orders.json"), []).find((o) => o.id === id) || null,
  updateOrder: (id, patch) => {
    const orders = readJson(join(DATA_DIR, "orders.json"), []);
    const idx = orders.findIndex((o) => o.id === id);
    if (idx < 0) return null;
    orders[idx] = { ...orders[idx], ...patch, updatedAt: new Date().toISOString() };
    writeJson(join(DATA_DIR, "orders.json"), orders);
    return orders[idx];
  },
  // Printify order events — one record per Printify order id, latest status,
  // with a bounded event history. Durable dedup on event id (the in-memory
  // guard in the webhook handler is only a fast-path).
  printifyOrders: () => readJson(join(DATA_DIR, "printify-orders.json"), []),
  recordPrintifyEvent: (event) => {
    const orderId = event?.resource?.id;
    if (!orderId) return null;
    const orders = readJson(join(DATA_DIR, "printify-orders.json"), []);
    const existing = orders.find((o) => o.orderId === orderId);
    if (existing && (existing.events || []).some((e) => e.id === event.id)) {
      return existing; // already recorded — no duplicate
    }
    const data = event?.resource?.data || {};
    const status = data.status || PRINTIFY_STATUS[event.type] || "updated";
    const record = {
      orderId,
      status,
      lastEvent: event.type,
      lastEventId: event.id,
      trackingNumber: data.carrier?.tracking_number || existing?.trackingNumber || null,
      deliveredAt: data.delivered_at || existing?.deliveredAt || null,
      updatedAt: new Date().toISOString(),
      events: [...(existing?.events || []), { id: event.id, type: event.type, status, receivedAt: new Date().toISOString() }].slice(-50),
    };
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx < 0) orders.push(record);
    else orders[idx] = record;
    writeJson(join(DATA_DIR, "printify-orders.json"), orders.slice(-500)); // bounded
    return record;
  },
  removePrintifyOrder: (orderId) => {
    const orders = readJson(join(DATA_DIR, "printify-orders.json"), []);
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx < 0) return null;
    const [removed] = orders.splice(idx, 1);
    writeJson(join(DATA_DIR, "printify-orders.json"), orders);
    return removed;
  },
  newsletter: () => readJson(join(DATA_DIR, "newsletter.json"), []),
  addNewsletter: (email) => {
    const list = readJson(join(DATA_DIR, "newsletter.json"), []);
    if (!list.includes(email)) list.push(email);
    writeJson(join(DATA_DIR, "newsletter.json"), list);
    return email;
  },
  messages: () => readJson(join(DATA_DIR, "messages.json"), []),
  addMessage: (msg) => {
    const list = readJson(join(DATA_DIR, "messages.json"), []);
    list.push(msg);
    writeJson(join(DATA_DIR, "messages.json"), list);
    return msg;
  },
};

export function orderId() {
  const d = new Date();
  const stamp = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `MM-${stamp}-${rand}`;
}
