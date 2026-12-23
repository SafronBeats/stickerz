import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const LOCAL_MEDIA = join(HERE, "..", "public");
// MakeMerch — Printify API client.
// Pulls the MakeMerch shop ("makemerch2") and maps the Canada-fulfilled
// products into the site's product schema:
//   - Print Geek (provider 27, Vaughan ON) — the site's apparel backbone
//   - Duplium (provider 41, Oakville ON) — hats and other non-apparel items
// Canada-based providers carry every product in the shop (the site's
// Canada positioning). A curated allowlist of USA-based providers adds the
// requested sticker/label/pin/beanie/shirt range alongside them.
//
// Results are cached in memory for 1 hour. If the token is missing or the API
// fails, the catalog falls back to nothing (existing Printful catalog is kept).

const API = "https://api.printify.com/v1";
const SHOP_ID = process.env.PRINTIFY_SHOP_ID || "29933879"; // makemerch2
const PROVIDER_NAME = {
  27: "Print Geek",
  41: "Duplium",
  99: "Printify Choice",
  1: "SPOKE Custom Products",
  217: "Fulfill Engine",
};
// Canada-based providers: every product in the shop maps (existing behavior).
const CANADA_PROVIDER_IDS = new Set([27, 41]);
// USA-based providers: only the curated products listed below.
const CURATED_PRODUCT_IDS = new Set([
  "6b0df050e81b410377045f14", // Roll Labels (99)
  "6b0df04ecc3e868dfb084dcb", // Bumper Stickers (99)
  "6b0df04ddbdcca7fb10792ea", // Clear Stickers (99)
  "6b0df04ce81b410377045f0d", // Glitter Stickers (99)
  "6b0df049f8e9f21d2b079229", // Circle Stickers (99)
  "6b0dea632f74cb416d0e6f83", // Holographic Stickers (99)
  "6b0dea66cc3e868dfb084622", // Next Level 3600 T-Shirt (99, blueprint 5)
  "6b0df04a510fb7756a04893e", // Square Stickers (1)
  "6b0dea64a1eefa25110eebd4", // Sticker Packs (1)
  "6b0df053bc236a6adb00dbe6", // Pin Buttons (1)
  "6b0df0572140564520017b33", // Enamel Pins (1)
  "6b0df05bf8e9f21d2b07923f", // Fisherman-style Beanies (217)
]);
const PROVIDER_COUNTRY = { 27: "CA", 41: "CA", 99: "US", 1: "US", 217: "US" };

let cache = null;
let cacheAt = 0;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

// Hero-tile image overrides — per-slug variant mockups for the homepage
// hero representatives (only used on the hero tile; product.image stays the
// default white mockup). The Three-Panel Fleece Hoodie and the Low Profile
// Baseball Cap both have real per-color front mockups, so the pinned variants
// resolve to actual front-camera images.
const HERO_VARIANT_BY_SLUG = {
  "three-panel-fleece-hoodie": /heather grey/i, // Heather Grey variant — real front mockup
  "low-profile-baseball-cap": /white/i, // White variant — real front mockup
};

// Front-facing image overrides — per-slug image-src patterns for products
// whose default variant shot is a side/sleeve profile. The page image (card,
// product page, hero tile) and the studio both render the front-facing
// mockup instead (the zip hoodie's first match is a side shot).
const FRONT_IMAGE_BY_SLUG = {
  "unisex-zip-hoodie": /camera_label=front/, // front-facing mockup
};

// Local image overrides — per-slug, replaces both the tile image and the studio
// image with a vendored local asset. The Ceramic Mugs mockup photo carries a
// baked-in logo, so it renders a flat logo-free white mug instead.
const IMAGE_OVERRIDE_BY_SLUG = {
  "ceramic-mugs": "/assets/mockups/mug.png", // flat logo-free white mug
};

// Blank studio stage for every product — the canvas shows the clean mockup
// (no baked logo, no print marks), the customer's design being the only
// mark. The most mark-free shot per product was verified by pixel analysis
// (2026-12-23): back-camera for apparel/cap/postcards (0.000% orange/navy),
// best context shot for badge/sticker products. Products with no clean
// alternative (navy tee — the garment is navy; jersey-tank / ultra-cotton /
// geometric tees — kept on the front shot, ~0.55-1.38% marks, the user wants
// the front; beanies — only the front camera exists; next-level tee —
// front/back are visually identical; pins/buttons — the pins carry the
// design; greeting cards — the card carries the design) keep their default shot.
// Listing card/page image stays the full shot.
const STUDIO_IMAGE_BY_SLUG = {
  // Local badge-stripped FRONT-camera shots — front-facing, no baked logo
  // (the baked brand badge in the chest is pixel-stripped in post-processing,
  //  verified 0.00% brand-orange remaining). Front shots keep the garment's
  //  real color, unlike back-camera shots, which are clean but backwards.
  "unisex-garment-dyed-t-shirt": "/mockups-clean/unisex-garment-dyed-t-shirt.jpg",
  "unisex-softstyle-t-shirt": "/mockups-clean/unisex-softstyle-t-shirt.jpg",
  "unisex-heavy-blend-hooded-sweatshirt": "/mockups-clean/unisex-heavy-blend-hooded-sweatshirt.jpg",
  "unisex-heavy-cotton-tee": "/mockups-clean/unisex-heavy-cotton-tee.jpg",
  "womens-organic-short-sleeve-t-shirt": "/mockups-clean/womens-organic-short-sleeve-t-shirt.jpg",
  "unisex-zip-hoodie": "/mockups-clean/unisex-zip-hoodie.jpg",
  "three-panel-fleece-hoodie": "/mockups-clean/three-panel-fleece-hoodie.jpg",
  "kids-heavy-cotton-tee": "/mockups-clean/kids-heavy-cotton-tee.jpg",
  "kids-fine-jersey-tee": "/mockups-clean/kids-fine-jersey-tee.jpg",
  "unisex-jersey-short-sleeve-v-neck-tee": "/mockups-clean/unisex-jersey-short-sleeve-v-neck-tee.jpg",
  "unisex-jersey-long-sleeve-tee": "/mockups-clean/unisex-jersey-long-sleeve-tee.jpg",
  "unisex-ultra-cotton-tee": "/mockups-clean/unisex-ultra-cotton-tee.jpg",
  "geometric-orange-and-navy-m-logo-t-shirt": "/mockups-clean/geometric-orange-and-navy-m-logo-t-shirt.jpg",
  "unisex-jersey-tank": "/mockups-clean/unisex-jersey-tank.jpg",
  "postcards": "https://images-api.printify.com/mockup/6b29379e63c342627100784c/76610/20790/postcards.jpg?camera_label=back",
  "low-profile-baseball-cap": "https://images-api.printify.com/mockup/6b28760584531925a103a172/82434/55688/low-profile-baseball-cap.jpg?camera_label=back",
  "roll-labels": "https://images-api.printify.com/mockup/6b0df050e81b410377045f14/103571/100866/roll-labels.jpg?camera_label=context-6",
  "bumper-stickers": "https://images-api.printify.com/mockup/6b0df04ecc3e868dfb084dcb/71929/12818/bumper-stickers.jpg?camera_label=context",
  "clear-stickers": "https://images-api.printify.com/mockup/6b0df04ddbdcca7fb10792ea/72006/14923/clear-stickers.jpg?camera_label=context-3",
  "glitter-stickers": "https://images-api.printify.com/mockup/6b0df04ce81b410377045f0d/72006/14923/glitter-stickers.jpg?camera_label=context-3",
  "square-stickers": "https://images-api.printify.com/mockup/6b0df04a510fb7756a04893e/45740/2195/square-stickers.jpg?camera_label=context",
  "circle-stickers": "https://images-api.printify.com/mockup/6b0df049f8e9f21d2b079229/70875/11711/circle-stickers.jpg?camera_label=context-1",
  "holographic-stickers": "https://images-api.printify.com/mockup/6b0dea632f74cb416d0e6f83/72006/14923/holographic-stickers.jpg?camera_label=context-3",
  // No front-camera shot exists for the sticker pack (only context shots) —
  // context-2 is the real photo, kept distinct from the hero context-1.
  "sticker-packs": "https://images-api.printify.com/mockup/6b0dea64a1eefa25110eebd4/45747/20541/sticker-packs.jpg?camera_label=context-2",
};

// Color options — derived from variant titles ("S / Black" -> Black). A
// product with 2+ distinct colors gets a picker on the studio and the product
// page. Hexes are display-only approximations (swatch dots) — the variant
// title is the honest option name.
const COLOR_HEX_MAP = {
  "black": "#090909", "white": "#fdfafa", "navy": "#343d55", "true navy": "#343d55",
  "charcoal": "#404040", "charcoal heather": "#404040", "charcoal black triblend": "#404040",
  "heather grey": "#c0c1bd", "sport grey": "#b3b0ae", "grey": "#c0c1bd", "light grey": "#c0c1bd",
  "oatmeal heather": "#d1c6ae", "beige": "#d1c6ae", "royal blue": "#25477a", "true royal": "#25477a",
  "athletic heather": "#a8a59e", "dark grey heather": "#4d4d4d", "ice grey": "#c9d1d9",
  "ash": "#e8e6e1", "natural": "#e6dccb", "sand": "#ddd1b0", "soft cream": "#f0ead8",
};

function colorOfTitle(title) {
  // Variants are "Size / Color" ("S / Black") or "Color / Size" ("Dark Heather / S").
  // The size segment looks like a size: a token (S/XL/4T/One size) or a measure (3.9" x 5.9").
  const m = /^(.*?)\s*\/\s*(.*?)$/.exec(String(title || ""));
  if (!m) return null;
  const a = m[1].trim(), b = m[2].trim();
  if (!a || !b) return null;
  const sizeToken = /^(?:XS|S|M|L|XL|2XL|3XL|4XL|5XL|6XL|2T|3T|4T|5T|6T|One size)$/i;
  const sizeish = (s) => sizeToken.test(s) || /^\d/.test(s);
  if (sizeish(a) && !sizeish(b)) return b;
  if (sizeish(b) && !sizeish(a)) return a;
  return null; // both look like sizes or neither — skip honestly
}

function colorOptionsFor(p, imageVariantId, slug) {
  const byColor = new Map(); // colorName -> [variantId]
  for (const v of p.variants || []) {
    const colorName = colorOfTitle(v.title);
    if (!colorName) continue;
    if (!byColor.has(colorName)) byColor.set(colorName, []);
    byColor.get(colorName).push(v.id);
  }
  if (byColor.size < 2) return null; // 0 or 1 colors — no picker
  // Default = the color of the variant whose images are the page image
  let defaultName = null;
  for (const v of p.variants || []) {
    if (v.id === imageVariantId) { defaultName = colorOfTitle(v.title); break; }
  }
  const options = [];
  for (const [name, ids] of byColor) {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    // Local badge-stripped front shot for this color (built by
    // scripts/clean-mockups-color.mjs) — same garment, no baked logo.
    const local = `/mockups-clean/${slug}__${id}.jpg`;
    const front = (p.images || []).find((img) => /camera_label=front/.test(img.src || "") && Array.isArray(img.variant_ids) && img.variant_ids.some((id) => ids.includes(id)));
    const fallback = front || (p.images || []).find((img) => Array.isArray(img.variant_ids) && img.variant_ids.some((id) => ids.includes(id)));
    const image = existsSync(join(LOCAL_MEDIA, local.replace(/^\//, ""))) ? local : (fallback ? fallback.src : null);
    options.push({ id, name, hex: COLOR_HEX_MAP[name.toLowerCase()] || "#9aa0a8", image });
  }
  const def = options.find((o) => o.name === defaultName);
  return { options, defaultId: def ? def.id : options[0].id };
}

// Human-readable label for a camera-angle mockup URL ("front-2" -> "Front").
function viewLabel(src) {
  const m = String(src || "").match(/camera_label=([^&?#]+)/);
  if (!m) return "Photo";
  const key = decodeURIComponent(m[1]).trim().toLowerCase();
  const MAP = {
    front: "Front", "front-2": "Front", "front-vertical": "Front",
    back: "Back", "back-2": "Back",
    "flat-lay": "Flat lay", hanging: "Hanging", folded: "Folded",
    "size-chart": "Size chart", "left-sleeve": "Left sleeve", "right-sleeve": "Right sleeve",
    "left-wrist": "Left wrist", "right-wrist": "Right wrist",
    "lifestyle-man": "Lifestyle — man", "lifestyle-woman": "Lifestyle — woman",
  };
  if (MAP[key]) return MAP[key];
  return key.split(/[-_\s]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

// Find a variant-specific mockup image for the wanted color. Tries the
// first matching variant, then the rest, since a variant's id may not be
// directly represented in the image's variant_ids list (e.g. Red L).
function heroImageFor(p, match) {
  const candidates = (p.variants || []).filter((v) => match.test(v.title || ""));
  for (const v of candidates) {
    const img = (p.images || []).find((i) => Array.isArray(i.variant_ids) && i.variant_ids.includes(v.id));
    if (img) return img.src;
    // No mockup exists for the variant — reuse the first image's URL pattern
    // (same mockup slot and camera angle) with the variant id swapped in.
    const first = (p.images || [])[0]?.src;
    if (first && p.id) {
      const m = first.match(/\/mockup\/([^/]+)\/(\d+)\/(\d+)\/(.+)$/);
      if (m) return `https://images-api.printify.com/mockup/${m[1]}/${v.id}/${m[3]}/${m[4]}`;
    }
  }
  return null;
}

function cleanDescription(html) {
  if (!html) return "";
  return String(html)
    .replace(/<table[\s\S]*?<\/table>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);
}

function slugFromTitle(title) {
  return String(title || "product")
    .toLowerCase()
    .replace(/['’]/g, "") // drop apostrophes → "womens", "toddlers"
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function categoryFor(title, tags) {
  const t = String(title || "").toLowerCase();
  if (/sticker|die-?cut|label/.test(t)) return "stickers";
  if (/pin|badge/.test(t)) return "other";
  if (/card|postcard/.test(t)) return "cards";
  if (/\btees?\b|\bcrewneck|\bhoodie|\bsweatshirt|\bt[-\s]?shirt|\bjersey/.test(t)) return "apparel";
  if (/beanie|cap|hat|bucket/.test(t)) return "headwear";
  if (/mug|tumbler|bottle|flag|pint/.test(t)) return "other";
  return "apparel"; // apparel is the only universally-populated category — anything unmatched falls here honestly
}

function sizeList(p) {
  const sizeOption = (p.options || []).find((o) => (o.name || "").toLowerCase().includes("size"));
  if (sizeOption && sizeOption.values && sizeOption.values.length) {
    return { sizes: sizeOption.values.map((v) => v.title), sizesNote: sizeOption.values[0].title };
  }
  return { sizes: ["Standard"], sizesNote: "Standard" };
}

export async function getPrintifyCatalog() {
  if (!process.env.PRINTIFY_API_TOKEN) return [];
  if (cache && Date.now() - cacheAt < CACHE_TTL) return cache;

  try {
    const headers = { Authorization: `Bearer ${process.env.PRINTIFY_API_TOKEN}` };
    const listRes = await fetch(`${API}/shops/${SHOP_ID}/products.json`, { headers });
    if (!listRes.ok) throw new Error(`products list failed (${listRes.status})`);
    const list = await listRes.json();
    // Only the Canada-based products (Print Geek + Duplium) — the Printful
    // catalog was removed from the inventory; the Printify shop is the store.
    const items = (list?.data || []).filter((p) => {
      if (CANADA_PROVIDER_IDS.has(p.print_provider_id)) return true;
      return CURATED_PRODUCT_IDS.has(p.id);
    });

    const details = await Promise.allSettled(
      items.map(async (p) => {
        const res = await fetch(`${API}/shops/${SHOP_ID}/products/${p.id}.json`, { headers });
        if (!res.ok) return null;
        return await res.json();
      })
    );

    const products = [];
    for (const d of details) {
      if (d.status !== "fulfilled" || !d.value) continue;
      const p = d.value;
      const variant = p.variants?.find((v) => v.is_available && v.is_enabled) || p.variants?.[0];
      if (!variant) continue;
      const slug = slugFromTitle(p.title);
      const title = String(p.title || "").trim();

      // For the mockup image, prefer a white variant's image (e.g. Solid White)
      // so the site shows a clean white shirt, even though pricing stays on the
      // first available+enabled variant. White variants don't need to be
      // available to feature their mockup — availability affects the cart,
      // not the tile picture.
      const whiteVariant = p.variants?.find((v) => /white/i.test(v.title || ""));
      const imageVariantId = whiteVariant?.id || variant.id;

      // Pick the variant-matched image: the default/available variant's matching
      // mockup, not just the first image. Falls back to images[0].
      const matchedImage = (p.images || []).find((img) => Array.isArray(img.variant_ids) && img.variant_ids.includes(imageVariantId));
      let image = IMAGE_OVERRIDE_BY_SLUG[slug] || matchedImage?.src || p.images?.[0]?.src || "/assets/placeholder.svg";
      const frontPattern = FRONT_IMAGE_BY_SLUG[slug];
      if (!IMAGE_OVERRIDE_BY_SLUG[slug] && frontPattern) {
        const frontMatch = (p.images || []).find((img) => frontPattern.test(img.src || "") && Array.isArray(img.variant_ids) && img.variant_ids.includes(imageVariantId));
        if (frontMatch) image = frontMatch.src;
      }
      // Blank studio stage for every product — the canvas stages the clean
      // badge-stripped mockup (the customer's design being the only mark),
      // and the picked color swaps it for the matching local color mockup.
      const studioImage = STUDIO_IMAGE_BY_SLUG[slug] || image;
      const blankStudio = true;
      const colorConfig = colorOptionsFor(p, imageVariantId, slug);
      const colorOptions = colorConfig ? colorConfig.options : null;
      const defaultColor = colorConfig ? colorConfig.defaultId : null;
      // One display image per product: the clean, front-facing badge-stripped
      // mockup for the default color (the same story the studio stages),
      // falling back to the plain local front shot. Cards, hero tiles and
      // the product-page hero all read this — one story, same image, same
      // color, every page. Null for products without a clean local shot,
      // so callers keep their pinned/first mockup fallbacks.
      const defaultColorImg = defaultColor
        ? (() => { const local = `/mockups-clean/${slug}__${defaultColor}.jpg`; return existsSync(join(LOCAL_MEDIA, local.replace(/^\//, ""))) ? local : null; })()
        : null;
      // Only LOCAL mockups count as display images — non-apparel products
      // (postcards, cap) carry their clean studio shot as a full-size URL,
      // which the hero/product page keeps via their pinned heroImage instead.
      const studioLocal = STUDIO_IMAGE_BY_SLUG[slug] && STUDIO_IMAGE_BY_SLUG[slug].startsWith("/mockups-clean/") ? STUDIO_IMAGE_BY_SLUG[slug] : null;
      const displayImage = defaultColorImg || studioLocal || null;
      // Gallery — every distinct photo the default variant has available
      // (camera angles / people shots), page image first, deduped by URL.
      // The gallery starts at the display image (the clean local mockup when
      // we have one) so the page hero and the first thumb are the same photo.
      // IMAGE_OVERRIDE products carry a single local render — no gallery.
      let gallery;
      if (IMAGE_OVERRIDE_BY_SLUG[slug]) {
        gallery = [{ src: image, label: "Photo" }];
      } else {
        const gallerySeen = new Set();
        const firstSrc = displayImage || image;
        gallerySeen.add(firstSrc);
        if (displayImage) gallerySeen.add(image); // the full shot is the same garment as the local mockup — don't duplicate it
        gallery = [{ src: firstSrc, label: displayImage ? "Photo" : viewLabel(image) }];
        for (const img of (p.images || [])) {
          if (!img?.src || gallerySeen.has(img.src)) continue;
          gallerySeen.add(img.src);
          if (!Array.isArray(img.variant_ids) || !img.variant_ids.includes(imageVariantId)) continue;
          gallery.push({ src: img.src, label: viewLabel(img.src) });
        }
      }
      const heroVarMatch = HERO_VARIANT_BY_SLUG[slug];
      const heroImage = heroVarMatch ? heroImageFor(p, heroVarMatch) : null;
      const price = Math.round(((variant.price || 0) / 100) * 100) / 100; // cents -> CAD
      const { sizes, sizesNote } = sizeList(p);
      const rawDescription = cleanDescription(p.description);
      // New products carry placeholder pricing (marked in the description) —
      // keep that honest in the UI too.
      const isPlaceholder = /price placeholder/i.test(rawDescription || "");
      const providerName = PROVIDER_NAME[p.print_provider_id] || "Print Geek";
      const providerCountry = PROVIDER_COUNTRY[p.print_provider_id] || "CA";
      // "canadian" only when the provider is Canada-based — the country stays honest.
      const fulfillment = providerCountry === "CA" ? "canadian" : providerCountry === "US" ? "usa" : "other";

      products.push({
        slug,
        name: title,
        kind: "print",
        supplier: "printify",
        printifyId: p.id,
        category: categoryFor(p.title, p.tags),
        tag: providerName,
        badge: null,
        image,
        displayImage,
        studioImage,
        blankStudio,
        gallery,
        colorOptions,
        defaultColor,
        heroImage: heroImage || image,
        basePrice: price,
        currency: "CAD",
        fulfillment,
        rating: null,
        reviews: null,
        sizes,
        sizesNote,
        minQty: 1,
        margin: 2,
        bulkTiers: [
          { minQty: 51, discount: 0.05 },
          { minQty: 100, discount: 0.10 },
          { minQty: 250, discount: 0.20 },
        ],
        description: rawDescription || `${p.title} — a real MakeMerch product, printed and shipped through ${providerName} (Printify).`,
        sizesSvg: "shirt",
        samplePricing: isPlaceholder,
        printifyVariantId: variant.id,
        printifySku: variant.sku || null,
        blueprintId: p.blueprint_id || null,
        printProviderId: p.print_provider_id || null,
      });
    }

    cache = products;
    cacheAt = Date.now();
    return products;
  } catch (err) {
    console.error("Printify fetch failed:", err?.message || err);
    return cache || [];
  }
}
