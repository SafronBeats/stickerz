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
