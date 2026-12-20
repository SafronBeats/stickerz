# Canadian-available Printful inventory

Source: Printful global catalog via the Printful API (`/products`, `/products/{id}`).
Filters applied:
- **No logos** — `brand` is empty (unbranded products, no logoed brand mark).
- **Available in Canada** — the product's description lists Canada as an available/shipping country or as an allowed blank-product source.

No product in the catalog reports `origin_country = Canada` — none do. The honest read of the data: **these 10 products are available/ship to Canada**; 9 of them have China-sourced blanks (Canada is a shipping country), and the only product with Canada among its allowed blank sources is the Canvas.

| # | Product | Category | Base price (CAD, cheapest in-stock variant) | Origin | Variants | Slug |
|---|---------|----------|------|---------|----------|------|
| 3 | Canvas (in) | other | $18.43 | US/Canada/Europe/UK/Australia (allowed sources) | 46 | `canvas` |
| 769 | Unisex Classic Fit Knitted Crew neck Sweater | apparel | $65.95 | China (fulfilled China) | 9 | `unisex-knitted-crewneck-sweater` |
| 513 | Men's High Top Canvas Shoes | other | $63.25 | China (origin unknown) | 34 | `men-high-top-canvas-shoes` |
| 578 | Men's Lace-Up Canvas Shoes | other | $61.75 | China | 34 | `men-lace-up-canvas-shoes` |
| 597 | Men's Slides | other | $47.75 | China (origin unknown) | 18 | `men-slides` |
| 574 | Men's Slip-On Canvas Shoes | other | $60.25 | China (origin unknown) | 34 | `men-slip-on-canvas-shoes` |
| 525 | Women's High Top Canvas Shoes | other | $63.25 | China (origin unknown) | 30 | `women-high-top-canvas-shoes` |
| 579 | Women's Lace-Up Canvas Shoes | other | $61.75 | China (origin unknown) | 30 | `women-lace-up-canvas-shoes` |
| 598 | Women's Slides | other | $47.75 | China (origin unknown) | 18 | `women-slides` |
| 575 | Women's Slip-On Canvas Shoes | other | $60.25 | China (origin unknown) | 30 | `women-slip-on-canvas-shoes` |

All 10 products have 100% in-stock variants (verified 2026-12-20). Base prices are the cheapest in-stock variant price; market-adjusted retail applies per the site's pricing formula (`base × margin × 2`, i.e. ×4, rounded to the $0.50).

## Notes
- The 10 products replace the old Printify-only catalog (20 products, none Canada-verified). No Printify or hand-authored fallback products remain in the site.
- The site previously showed "Canadian-made" as a blanket marketing claim. The data-backed claim available now is **"available in Canada"**, which the site copy now says.
- One-off caution: Printful's own mockups for these products are blank/unbranded, so the studio shows the plain mockup — no logo overlay.
