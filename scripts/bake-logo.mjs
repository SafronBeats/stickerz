// Bake the MakeMerch hexagon logo into each product's listing photo and save
// the result locally under public/assets/branded/. Products whose photo
// already carries the logo (see SKIP_BAKE_SLUGS) are left untouched.
//
// Idempotent: a product whose vendored file already exists is skipped.
// Re-run after adding a product or changing SKIP_BAKE_SLUGS.
//
// Usage: node scripts/bake-logo.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { SKIP_BAKE_SLUGS } from "../lib/branded-images.js";
import sharp from "sharp";

const raw = readFileSync(".env", "utf8");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const eq = line.indexOf("=");
  if (eq > 0) env[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
}
for (const [k, v] of Object.entries(env)) if (!(k in process.env)) process.env[k] = v;

const { getPrintifyCatalog } = await import("../lib/printify.js");
const { getPrintfulCatalog } = await import("../lib/printful.js");
const products = [...(await getPrintifyCatalog()), ...(await getPrintfulCatalog())];

const LOGO = "public/assets/logo-hexagon-5000.png";
const OUT_DIR = "public/assets/branded";
mkdirSync(OUT_DIR, { recursive: true });

let baked = 0, skipped = 0, failed = [];
for (const p of products) {
  if (SKIP_BAKE_SLUGS.has(p.slug)) { skipped++; continue; }
  const outFile = `${OUT_DIR}/${p.slug}.jpg`;
  if (existsSync(outFile)) { console.log("skip (already baked):", p.slug); continue; }
  const src = p.image;
  if (!src || src === "/assets/placeholder.svg") { failed.push(`${p.slug}: no usable image`); continue; }
  try {
    const isLocal = src.startsWith("/");
    const buf = isLocal
      ? readFileSync("public" + src)
      : Buffer.from(await (await fetch(src)).arrayBuffer());
    const meta = await sharp(buf).metadata();
    const w = meta.width;
    const h = meta.height;
    // Logo: ~11% of the photo width, in the bottom-right corner on a soft
    // white pill (the card's sample-pricing tag sits bottom-left).
    const logoSize = Math.round(w * 0.11);
    const pad = Math.round(logoSize * 0.32);
    const pillW = logoSize + pad * 2;
    const pillH = logoSize + pad * 2;
    const corner = Math.round(w * 0.04);
    const left = Math.max(0, w - pillW - corner);
    const top = Math.max(0, h - pillH - corner);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pillW}" height="${pillH}"><rect width="${pillW}" height="${pillH}" rx="${Math.round(pillH * 0.3)}" ry="${Math.round(pillH * 0.3)}" fill="#ffffff" fill-opacity="0.97"/></svg>`;
    const pill = await sharp(Buffer.from(svg)).png().toBuffer();
    const logo = await sharp(LOGO, { failOnError: false })
      .resize(logoSize, logoSize, { kernel: "lanczos3" })
      .png()
      .toBuffer();
    const out = await sharp(buf, { failOnError: false })
      .flatten({ background: "#ffffff" })
      .composite([
        { input: pill, left, top },
        { input: logo, left: left + pad, top: top + pad },
      ])
      .jpeg({ quality: 88 })
      .toBuffer();
    writeFileSync(outFile, out);
    console.log("baked:", p.slug, `(${w}x${h} -> ${outFile})`);
    baked++;
  } catch (e) {
    failed.push(`${p.slug}: ${e.message}`);
    console.error("FAILED:", p.slug, e.message);
  }
}
console.log(`\ndone — ${baked} baked, ${skipped} skipped (logo already in photo), ${failed.length} failed`);
if (failed.length) console.log("failures:", failed.join("; "));
