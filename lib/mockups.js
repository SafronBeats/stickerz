// Product mock-up photos. (Printful mockups to be wired once the catalog is in.)
// Every product there carries the MAKEMERCH logo as its printed design.
// Downloaded locally to public/assets/mockups/ for offline stability.

export const MOCKUPS = {
  "beanies": "/assets/mockups/beanies.jpg",
  "bumper-stickers": "/assets/mockups/bumper-stickers.jpg",
  "buttons": "/assets/mockups/buttons.jpg",
  "caps": "/assets/mockups/caps.jpg",
  "circle-stickers": "/assets/mockups/circle-stickers.jpg",
  "clear-stickers": "/assets/mockups/clear-stickers.jpg",
  "crew-pass": "/assets/mockups/crew-pass.jpg",
  "crewnecks": "/assets/mockups/crewnecks.jpg",
  "die-cut-stickers": "/assets/mockups/die-cut-stickers.jpg",
  "enamel-pins": "/assets/mockups/enamel-pins.jpg",
  "glitter-stickers": "/assets/mockups/glitter-stickers.jpg",
  "holographic-stickers": "/assets/mockups/holographic-stickers.jpg",
  "hoodies": "/assets/mockups/hoodies.jpg",
  "keychains": "/assets/mockups/keychains.jpg",
  "magnets": "/assets/mockups/magnets.jpg",
  "mugs": "/assets/mockups/mugs.jpg",
  "phone-cases": "/assets/mockups/phone-cases.jpg",
  "posters": "/assets/mockups/posters.jpg",
  "roll-labels": "/assets/mockups/roll-labels.jpg",
  "sample-pack": "/assets/mockups/sample-pack.jpg",
  "square-stickers": "/assets/mockups/square-stickers.jpg",
  "sticker-packs": "/assets/mockups/sticker-packs.jpg",
  "sticker-sheets": "/assets/mockups/sticker-sheets.jpg",
  "tour-tees": "/assets/mockups/tour-tees.jpg",
};

// Returns the mock-up path for a product slug, or null when none is set.
export const mockup = (slug) => MOCKUPS[slug] || null;