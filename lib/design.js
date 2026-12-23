// MakeMerch — design images for the order.
//
// The studio gives us either:
//   - an uploaded artwork as a data URL (PNG/JPG/SVG), or
//   - plain text (no artwork).
// The order needs a printable image: Printify fetches a URL. For uploaded
// artwork we serve the file as-is; for text-only designs we render a branded
// PNG from an SVG (sharp).
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import sharp from "sharp";

const DESIGN_DIR = join(process.cwd(), "public", "designs");

function dataUrlToBuffer(dataUrl) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || "");
  if (!m) return null;
  return { mime: m[1], buffer: Buffer.from(m[2], "base64") };
}

const EXT_BY_MIME = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

// Save the design image for one order line item and return its path
// (e.g. "/designs/MM-20261223-XXXX-0.png") or null when there is no design.
export async function persistDesignImage(item, orderId) {
  const idx = Number(item?._idx ?? 0);
  const file = `${orderId}-${idx}`;

  // Case 1: an uploaded artwork (data URL) — serve it as-is.
  const art = String(item?.designArt || "");
  if (art.startsWith("data:")) {
    const parsed = dataUrlToBuffer(art);
    if (parsed) {
      const ext = EXT_BY_MIME[parsed.mime] || "png";
      const rel = `/designs/${file}.${ext}`;
      const abs = join(process.cwd(), "public", "designs", `${file}.${ext}`);
      await mkdir(dirname(abs), { recursive: true });
      await writeFile(abs, parsed.buffer);
      return rel;
    }
  }

  // Case 2: text-only design — render a branded PNG from SVG.
  const text = String(item?.designText || "").trim();
  // The customer's font pick rides in the design object (same value the
  // preview shows). Fall back to Arial when absent — sharp/fontconfig needs
  // the family installed, so the most available system fonts are offered in
  // the picker.
  const font = String(item?.designFont || "").trim() || "Arial, Helvetica, sans-serif";
  if (text) {
    const safe = String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeFont = font.replace(/"/g, "'").replace(/[<>&]/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
  <rect width="900" height="900" fill="transparent"/>
  <text x="450" y="480" text-anchor="middle" font-family="${safeFont}" font-size="110" font-weight="bold" fill="#1d2b4a">${safe}</text>
</svg>`;
    const rel = `/designs/${file}.png`;
    const abs = join(process.cwd(), "public", "designs", `${file}.png`);
    await mkdir(dirname(abs), { recursive: true });
    await sharp(Buffer.from(svg)).png().toFile(abs);
    return rel;
  }

  return null;
}

// Save the customer's free proof (a flat mockup composite generated in the
// studio) for one order line item and return its path
// (e.g. "/designs/MM-20261223-XXXX-proof-0.png") or null when there is none.
export async function persistProofImage(item, orderId) {
  const idx = Number(item?._idx ?? 0);
  const file = `${orderId}-proof-${idx}`;
  const proof = String(item?.proofImage || "");
  if (!proof.startsWith("data:")) return null;
  const parsed = dataUrlToBuffer(proof);
  if (!parsed) return null;
  const ext = EXT_BY_MIME[parsed.mime] || "png";
  const rel = `/designs/${file}.${ext}`;
  const abs = join(process.cwd(), "public", "designs", `${file}.${ext}`);
  await mkdir(dirname(abs), { recursive: true });
  await writeFile(abs, parsed.buffer);
  return rel;
}

// Build the public URL for a stored design image, honoring the same base URL
// the rest of the site uses.
export function publicDesignUrl(path, baseUrl) {
  if (!path) return null;
  const base = (baseUrl || process.env.BASE_URL || "https://makemerch.ca").replace(/\/+$/, "");
  return `${base}${path}`;
}
