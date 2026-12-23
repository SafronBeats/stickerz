import sharp from "sharp";
import { readFileSync, mkdirSync, existsSync } from "fs";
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

// Which slugs to process — the apparel set that currently uses a back shot
// (the cleanest current approach, replaced here by logo-stripped FRONT shots).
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

function isBadge(r, g, b) {
  // Print Geek brand badge colors — strong brand-orange/red pixels.
  return r > 200 && g < 160 && b < 130 && r > g * 1.35;
}

async function stripBadge(url, slug) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const image = sharp(buf);
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, ch = info.channels;
  const isBadgePx = (i) => isBadge(data[i], data[i + 1], data[i + 2]);
  // global median non-badge color
  const nonBadge = [];
  for (let i = 0; i < data.length; i += ch) {
    if (!isBadgePx(i)) nonBadge.push([data[i], data[i + 1], data[i + 2]]);
  }
  nonBadge.sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
  const globalMedian = nonBadge[Math.floor(nonBadge.length / 2)] || [230, 230, 230];
  const out = Buffer.from(data);
  let badgeCount = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * ch;
      if (!isBadgePx(i)) continue;
      badgeCount++;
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
  const outPath = join(outDir, `${slug}.jpg`);
  await sharp(out, { raw: { width: w, height: h, channels: ch } }).jpeg({ quality: 92 }).toFile(outPath);
  console.log(`  ${slug}: ${badgeCount} badge px stripped (${(badgeCount / (w * h) * 100).toFixed(2)}%) -> ${outPath}`);
}

const list = await fetch(`https://api.printify.com/v1/shops/29933879/products.json`, {
  headers: { Authorization: `Bearer ${token}` },
}).then(r => r.json());

const targets = [];
for (const p of list.data || []) {
  const slug = slugFromTitle(p.title);
  if (slugs.includes(slug)) targets.push({ slug, p });
}
console.log(`found ${targets.length} target products (of ${slugs.length})`);

for (const { slug, p } of targets) {
  const detail = await fetch(`https://api.printify.com/v1/shops/29933879/products/${p.id}.json`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.json());
  const front = (detail.images || []).find(i => /camera_label=front/.test(i.src || ""));
  if (!front) { console.log(`  ${slug}: NO FRONT — skipping`); continue; }
  await stripBadge(front.src, slug);
}
console.log("done");
