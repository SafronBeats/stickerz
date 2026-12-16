// Printful Mockup Generator integration.
//
// The generator renders a customer's artwork onto real garment photos. It's
// async (a task is created, then polled), and takes files by public URL plus a
// position — so the uploaded art is stored in-memory/on-disk and served from
// /files/mockup/{id}.{ext} before the request.
//
// Lookup results are cached for 1h so a page hit never re-queries the store.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import https from "node:https";
import { randomUUID } from "node:crypto";
import { getInventory } from "./inventory.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MOCKUP_DIR = join(ROOT, "data", "mockups");
const PUBLIC_URL = (process.env.PUBLIC_URL || "https://www.makemerch.ca").replace(/\/$/, "");

// Apparel pages with a Printful store product behind them.
export const SUPPORTED_SLUGS = new Set(["hoodies", "tour-tees", "mugs"]);

const TTL = 60 * 60 * 1000;
const lookupCache = new Map();

function env() {
  if (env._cache) return env._cache;
  const out = {};
  try {
    for (const line of readFileSync(new URL("../.env", import.meta.url), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch { /* no .env */ }
  env._cache = out;
  return out;
}

function printfulToken() {
  const fromProcess = (process.env.PRINTFUL_API_TOKEN || "").trim();
  if (fromProcess) return fromProcess;
  const fromFile = (env().PRINTFUL_API_TOKEN || "").trim();
  return fromFile || null;
}

function req(method, path, body, attempt = 1) {
  const token = printfulToken();
  return new Promise((resolve, reject) => {
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const r = https.request(
      {
        host: "api.printful.com",
        path,
        method,
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          ...(data ? { "Content-Length": data.length } : {}),
        },
      },
      (resp) => {
        let d = "";
        resp.on("data", (c) => (d += c));
        resp.on("end", () => resolve({ status: resp.statusCode, body: d }));
      }
    );
    r.on("error", reject);
    if (data) r.write(data);
    r.end();
  }).then(async (r) => {
    if (r.status === 429 && attempt <= 6) {
      await new Promise((r2) => setTimeout(r2, 8 * 1000 * attempt));
      return req(method, path, body, attempt + 1);
    }
    if (r.status >= 500 && attempt <= 2) {
      await new Promise((r2) => setTimeout(r2, 3 * 1000));
      return req(method, path, body, attempt + 1);
    }
    return r;
  });
}

function parseDataUri(input) {
  const m = String(input || "").match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/i);
  if (!m) return null;
  let ext = "png";
  if (m[1] === "image/jpeg") ext = "jpg";
  if (m[1] === "image/webp") ext = "webp";
  return { ext, data: Buffer.from(m[2], "base64") };
}

// Resolve the sync product, its catalog ids and its first front/default
// placement printfile for a slug. Cached 1h.
async function resolvePrintful(slug) {
  const hit = lookupCache.get(slug);
  if (hit && Date.now() - hit.at < TTL) return hit;

  const items = await getInventory();
  const item = items.find((i) => i.slug === slug);
  if (!item) return null;

  const detailRes = await req("GET", `/sync/products/${item.id}`);
  let detail;
  try {
    detail = JSON.parse(detailRes.body).result || {};
  } catch {
    detail = {};
  }
  const variant = (detail.sync_variants || [])[0];
  if (!variant || !variant.product) return null;
  const catalogId = variant.product.product_id;
  const variantId = variant.product.variant_id;
  if (!catalogId || !variantId) return null;

  const pfRes = await req("GET", `/mockup-generator/printfiles/${catalogId}`);
  let pf;
  try {
    pf = JSON.parse(pfRes.body).result || {};
  } catch {
    pf = {};
  }
  const vp = (pf.variant_printfiles || []).find((v) => v.variant_id === variantId);
  if (!vp || !vp.placements) return null;

  // Placements differ per product — apparel uses "front", mugs use "default".
  // Pick the placement key that has a matching printfile.
  const placement = Object.keys(vp.placements)[0];
  const printfileId = vp.placements[placement];
  const pfile = (pf.printfiles || []).find((p) => p.printfile_id === printfileId);
  if (!pfile || !pfile.width || !pfile.height) return null;

  const entry = { catalogId, variantId, placement, area: { w: pfile.width, h: pfile.height }, at: Date.now() };
  lookupCache.set(slug, entry);
  return entry;
}

export function storeArt(id, ext, data) {
  if (!existsSync(MOCKUP_DIR)) mkdirSync(MOCKUP_DIR, { recursive: true });
  writeFileSync(join(MOCKUP_DIR, `${id}.${ext}`), data);
  return `/files/mockup/${id}.${ext}`;
}

// Resolve, store and create the mockup task. Returns quickly — the caller polls
// GET /api/mockup/{taskKey} for the result.
export async function startMockup({ slug, image }) {
  if (!SUPPORTED_SLUGS.has(slug)) return { status: "unsupported", reason: "No Printful mockup for this product." };
  const parsed = parseDataUri(image);
  if (!parsed) return { status: "invalid", reason: "Use PNG, JPEG or WebP for the mockup (data URI)." };
  if (parsed.data.length === 0 || parsed.data.length > 5 * 1024 * 1024) {
    return { status: "invalid", reason: "Image is empty or over 5 MB." };
  }

  const resolved = await resolvePrintful(slug);
  if (!resolved) return { status: "unavailable", reason: "Printful product not available for this page yet." };

  const id = randomUUID();
  storeArt(id, parsed.ext, parsed.data);
  const url = `${PUBLIC_URL}/files/mockup/${id}.${parsed.ext}`;

  const body = {
    variant_ids: [resolved.variantId],
    format: "jpg",
    width: 1000,
    files: [
      {
        placement: resolved.placement,
        image_url: url,
        position: { area_width: resolved.area.w, area_height: resolved.area.h, width: 1000, height: 1000, top: 0, left: 0 },
      },
    ],
  };

  let r = await req("POST", `/mockup-generator/create-task/${resolved.catalogId}`, body);
  let task = null;
  if (r.status === 200) {
    try {
      task = JSON.parse(r.body).result;
    } catch {
      task = null;
    }
  }
  if (!task || !task.task_key) {
    return { status: "failed", reason: `Printful error (${r.status}).` };
  }
  return { status: "pending", task: task.task_key, url: `/files/mockup/${id}.${parsed.ext}` };
}

// Poll the task once (bounded). Used both by the POST handler and the GET handler.
export async function pollMockup(taskKey) {
  if (!taskKey) return { status: "pending", reason: "No task key." };
  const r = await req("GET", `/mockup-generator/task?task_key=${encodeURIComponent(taskKey)}`);
  let j;
  try {
    j = JSON.parse(r.body).result || {};
  } catch {
    return { status: "pending", reason: "Task not readable yet." };
  }
  if (j.status === "completed") {
    const first = (j.mockups || [])[0];
    if (!first || !first.mockup_url) return { status: "failed", reason: "Mockup finished but no URL came back." };
    return { status: "ready", mockupUrl: first.mockup_url };
  }
  if (j.status === "failed") return { status: "failed", reason: "Printful failed to generate the mockup." };
  return { status: "pending" };
}
