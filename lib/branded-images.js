import { existsSync } from "node:fs";

// Products whose listing photo already carries the MakeMerch hexagon logo
// baked in — they skip the bake (the flagged sticker/pin products whose photos
// carry the logo, plus the Next Level 3600 T Shirt which the owner verified).
export const SKIP_BAKE_SLUGS = new Set([
  "roll-labels", "bumper-stickers", "clear-stickers", "glitter-stickers",
  "square-stickers", "circle-stickers", "sticker-packs", "holographic-stickers",
  "pin-buttons", "enamel-pins",
  "next-level-3600-t-shirt",
]);

// Vendored branded image — returns the local path when the baked photo exists,
// null otherwise. The actual files are produced by scripts/bake-logo.mjs.
export function bakedImage(slug) {
  const f = `public/assets/branded/${slug}.jpg`;
  return existsSync(f) ? `/assets/branded/${slug}.jpg` : null;
}
