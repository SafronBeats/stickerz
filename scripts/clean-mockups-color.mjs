import sharp from "sharp";
import { readFileSync, mkdirSync, existsSync, writeFileSync } from "fs";
import { join } from "path";

// Load .env (same zero-dep loader as server.js)
try {
  const raw = readFileSync(".env", "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const k = m[1];
    const v = m[2].trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
} catch {}

const token = process.env.PRINTIFY_API_TOKEN;
const outDir = join(process.cwd(), "public", "mockups-clean");
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const slugs = [
  "unisex-garment-dyed-t-shirt",
  "unisex-softstyle-t-shirt",
  "unisex-heavy-blend-hooded-sweatshirt",
  "unisex-heavy-cotton-tee",
  "womens-organic-short-sleeve-t-shirt",
  "unisex-zip-hoodie",
  "three-panel-fleece-hoodie",
  "kids-heavy-cotton-tee",
  "kids-fine-jersey-tee",
  "unisex-jersey-short-sleeve-v-neck-tee",
  "unisex-jersey-long-sleeve-tee",
  "unisex-ultra-cotton-tee",
  "geometric-orange-and-navy-m-logo-t-shirt",
  "unisex-jersey-tank",
];

function slugFromTitle(title) {
  return String(title || "product")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function colorOfTitle(title) {
  const m = /^(.*?)\s*\/\s*(.*?)$/.exec(String(title || ""));
  if (!m) return null;
  const a = m[1].trim(), b = m[2].trim();
  if (!a || !b) return null;
  const sizeToken = /^(?:XS|S|M|L|XL|2XL|3XL|4XL|5XL|6XL|2T|3T|4T|5T|6T|One size)$/i;
  const sizeish = (s) => sizeToken.test(s) || /^\d/.test(s);
  if (sizeish(a) && !sizeish(b)) return b;
  if (sizeish(b) && !sizeish(a)) return a;
  return null;
}

function isBadge(r, g, b) {
  return r > 200 && g < 160 && b < 130 && r > g * 1.35;
}

async function stripBadge(buf) {
  const image = sharp(buf);
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, ch = info.channels;
  const isBadgePx = (i) => isBadge(data[i], data[i + 1], data[i + 2]);
  const nonBadge = [];
  for (let i = 0; i < data.length; i += ch) {
    if (!isBadgePx(i)) nonBadge.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (!nonBadge.length) return null;
  nonBadge.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const globalMedian = nonBadge[Math.floor(nonBadge.length / 2)];
  const out = Buffer.from(data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * ch;
      if (!isBadgePx(i)) continue;
      const neigh = [];
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const ny = y + dy, nx = x + dx;
          if (ny < 0 || nx < 0 || ny >= h || nx >= w) continue;
          const ni = (ny * w + nx) * ch;
          if (!isBadgePx(ni)) neigh.push([data[ni], data[ni + 1], data[ni + 2]]);
        }
      }
      let r, g, b;
      if (neigh.length) {
        neigh.sort((a, b2) => (a[0] + a[1] + a[2]) - (b2[0] + b2[1] + b2[2]));
        const m = neigh[Math.floor(neigh.length / 2)];
        r = m[0]; g = m[1]; b = m[2];
      } else { r = globalMedian[0]; g = globalMedian[1]; b = globalMedian[2]; }
      out[i] = r; out[i + 1] = g; out[i + 2] = b;
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: ch } }).jpeg({ quality: 92 }).toBuffer();
}

const list = await fetch(`https://api.printify.com/v1/shops/29933879/products.json`, {
  headers: { Authorization: `Bearer ${token}` },
}).then(r => r.json());

const targets = (list.data || []).filter(p => slugs.includes(slugFromTitle(p.title)));
console.log(`found ${targets.length} target products`);

let total = 0, skipped = 0;
for (const p of targets) {
  const slug = slugFromTitle(p.title);
  const detail = await fetch(`https://api.printify.com/v1/shops/29933879/products/${p.id}.json`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.json());
  // group variant ids by color
  const byColor = new Map();
  for (const v of detail.variants || []) {
    const c = colorOfTitle(v.title);
    if (!c) continue;
    if (!byColor.has(c)) byColor.set(c, []);
    byColor.get(c).push(v.id);
  }
  // which colors already have a local stripped file
  for (const [colorName, ids] of byColor) {
    const colorId = colorName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const outPath = join(outDir, `${slug}__${colorId}.jpg`);
    if (existsSync(outPath)) { skipped++; continue; }
    const front = (detail.images || []).find(img =>
      /camera_label=front/.test(img.src || "") &&
      Array.isArray(img.variant_ids) &&
      img.variant_ids.some(id => ids.includes(id))
    );
    if (!front) { skipped++; continue; }
    const res = await fetch(front.src);
    const buf = Buffer.from(await res.arrayBuffer());
    const stripped = await stripBadge(buf);
    if (!stripped) { skipped++; continue; }
    writeFileSync(outPath, stripped);
    total++;
  }
}
console.log(`processed ${total} new per-color mockups; skipped ${skipped} (existing/missing-front)`);
