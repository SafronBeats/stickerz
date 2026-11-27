// Tiny JSON file store. Orders and signups land in /data. Writes are serialized
// and atomic so a crash mid-write can't truncate the file.
import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DATA = join(ROOT, "data");

const files = {
  orders: join(DATA, "orders.json"),
  subscribers: join(DATA, "subscribers.json"),
  proofs: join(DATA, "proofs.json"),
};

let queue = Promise.resolve();
const serialize = (fn) => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

async function read(key) {
  try {
    const raw = await readFile(files[key], "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function write(key, rows) {
  await mkdir(DATA, { recursive: true });
  const tmp = `${files[key]}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(rows, null, 2), "utf8");
  await rename(tmp, files[key]);
}

export const listOrders = () => read("orders");

export async function getOrder(id) {
  const rows = await read("orders");
  return rows.find((o) => o.id === id) || null;
}

export function saveOrder(order) {
  return serialize(async () => {
    const rows = await read("orders");
    const idx = rows.findIndex((o) => o.id === order.id);
    if (idx >= 0) rows[idx] = { ...rows[idx], ...order, updatedAt: new Date().toISOString() };
    else rows.unshift(order);
    await write("orders", rows.slice(0, 2000));
    return order;
  });
}

export function addSubscriber(email, source = "footer") {
  return serialize(async () => {
    const rows = await read("subscribers");
    const clean = String(email || "").trim().toLowerCase();
    if (!clean) return { ok: false, error: "Enter an email." };
    if (rows.some((r) => r.email === clean)) return { ok: true, already: true };
    rows.unshift({ email: clean, source, at: new Date().toISOString() });
    await write("subscribers", rows.slice(0, 20000));
    return { ok: true, already: false };
  });
}

export function saveProof(proof) {
  return serialize(async () => {
    const rows = await read("proofs");
    rows.unshift(proof);
    await write("proofs", rows.slice(0, 500));
    return proof;
  });
}

export function saveMessage(msg) {
  return serialize(async () => {
    const file = join(DATA, "messages.json");
    let rows = [];
    try {
      rows = JSON.parse(await readFile(file, "utf8"));
    } catch {
      rows = [];
    }
    rows.unshift(msg);
    await mkdir(DATA, { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(rows.slice(0, 5000), null, 2), "utf8");
    await rename(tmp, file);
    return msg;
  });
}

export const dataDir = DATA;
export const dataReady = () => existsSync(DATA);
