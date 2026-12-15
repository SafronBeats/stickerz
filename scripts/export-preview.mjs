import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { home, shop, design, cart, checkout, help, samples, crewPass, contact, track, productPage, tees } from "../lib/pages.js";
import { layout } from "../lib/ui.js";
import { PRODUCTS, CATEGORIES } from "../lib/catalog.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "preview");
mkdirSync(OUT, { recursive: true });

const PRODUCT_SET = new Set(PRODUCTS.map((p) => p.slug));
const CATEGORY_SET = new Set(CATEGORIES.map((c) => c.key));

const pageFile = (clean) => {
  if (clean === "") return "home.html";
  if (clean === "shop") return "shop.html";
  if (CATEGORY_SET.has(clean)) return `shop-${clean}.html`;
  if (PRODUCT_SET.has(clean)) return `product-${clean}.html`;
  const core = { cart: "cart.html", checkout: "checkout.html", help: "help.html", design: "design.html", samples: "samples.html", "crew-pass": "crew-pass.html", contact: "contact.html", track: "track.html", order: "order.html" };
  if (clean === "tees") return "tees.html";
  if (core[clean]) return core[clean];
  if (clean.startsWith("shop/")) {
    const slug = clean.slice(5);
    if (PRODUCT_SET.has(slug)) return `product-${slug}.html`;
    if (CATEGORY_SET.has(slug)) return `shop-${slug}.html`;
  }
  return "shop.html";
};

function rewrite(html) {
  return html
    // static assets live in ../public relative to the preview folder
    .replace(/(href|src)="\/(css|js|assets|lab|favicon\.svg)/g, '$1="../public/$2')
    // internal page links
    .replace(/href="\/([^"]*)"/g, (m, path) => {
      const [p, hash] = path.split("#");
      const clean = p.split("?")[0].replace(/\/$/, "");
      return `href="${pageFile(clean)}${hash ? "#" + hash : ""}"`;
    });
}

const pages = [];
pages.push({ file: "home.html", label: "Homepage", group: "Core", render: () => home() });
pages.push({ file: "shop.html", label: "Shop — full inventory", group: "Shop", render: () => shop() });
for (const c of CATEGORIES) {
  pages.push({ file: `shop-${c.key}.html`, label: `Shop — ${c.label}`, group: "Shop", render: () => shop(c.key) });
}
pages.push({ file: "tees.html", label: "Tee selection", group: "Core", render: () => tees() });
for (const p of PRODUCTS) {
  pages.push({ file: `product-${p.slug}.html`, label: p.nav || p.name, group: "Products", render: () => productPage(p.slug) });
}
const coreRoutes = [
  ["cart.html", "Cart", () => cart()],
  ["checkout.html", "Checkout", () => checkout({ squareOn: true, paypalOn: false })],
  ["help.html", "Help", () => help()],
  ["design.html", "Design", () => design()],
  ["samples.html", "Samples", () => samples()],
  ["crew-pass.html", "Crew Pass", () => crewPass()],
  ["contact.html", "Contact", () => contact()],
  ["track.html", "Track order", () => track(null)],
];
for (const [file, label, render] of coreRoutes) {
  pages.push({ file, label, group: "Core", render });
}

for (const p of pages) {
  const view = await p.render();
  if (!view) throw new Error(`missing view for ${p.file}`);
  writeFileSync(join(OUT, p.file), rewrite(layout(view)));
}

const groups = ["Core", "Shop", "Products"];
const index = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><title>MAKEMERCH — static preview</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="stylesheet" href="../public/css/site.css" />
</head><body>
<main class="wrap" style="max-width:820px; padding-block:3rem">
  <h1 style="font-family:var(--font-display); text-transform:uppercase; font-size:2rem; margin:0 0 .4rem">MAKEMERCH — static preview</h1>
  <p style="color:var(--ink-soft); margin:0 0 1.6rem">Rendered from the real pages — no server needed. Open any page below.</p>
  ${groups.map((g) => `<section><h2 style="text-transform:uppercase; letter-spacing:.08em; font-size:.85rem; color:var(--orange); margin:1.8rem 0 .6rem">${g}</h2><ul style="list-style:none; padding:0; display:grid; gap:.55rem">${pages.filter((p) => p.group === g).map((p) => `<li><a href="${p.file}" style="font-weight:700">${p.label} <span style="font-weight:400; color:var(--ink-soft)">→ ${p.file}</span></a></li>`).join("")}</ul></section>`).join("")}
</main></body></html>`;
writeFileSync(join(OUT, "index.html"), index);
console.log(`wrote ${pages.length + 1} files`);
