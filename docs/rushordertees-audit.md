# RushOrderTees Audit → MakeMerch Blueprint

**Date:** audited 2026-12-17 · **Source:** live rushordertees.com (homepage, catalog, /design/ studio, /t-shirts/short-sleeve/ cards, Classic Tee PDP) + live makemerch.ca (homepage, /shop, /shop/tour-tees)

Verified by direct browsing of the live sites. Anything not verified is flagged as "Not Verified" at the end.

---

## Part 1 — Storefront & UX audit (RushOrderTees)

### Homepage structure
- Logo (Home) · Contact · Sign In · Cart
- Nav: **T-Shirts** (dropdown: Short Sleeve, Long Sleeve, Performance, Soft Tri-Blend, Tank Tops, Tie Dye, Women's, Kids') · **Hoodies** (dropdown: Hoodies, Crewnecks, Zip Up, Quarter Zip, Carhartt, Women's, Kids, Safety) · Jackets · Hats · Promo Products · Office Supplies · Technology
- H1 (loud, benefit-first): **"Custom T-Shirts & Apparel on Any Deadline"**
- H2 sub: **"Personalize t-shirts, hoodies, promo items & more for your group or business"**
- CTAs: **Shop Products** (/catalog/) + **Start Designing** (/design-t-shirts/)
- Proof bar: **"1,000,000+ Customers Nationwide w/ 99.7% Satisfaction"**
- Best-sellers tabs: **T-Shirts / Hoodies / …** (product-type tabs, looks like a sticky tab row)
- Sections: **Free Delivery** · **Rush Delivery** · **"Need it Sooner?"** (Call Now: tel:8006201233 · Live Chat)
- About footer: **2727 Commerce Way, Philadelphia PA 19154 · (800) 620-1233**
- No search box on the homepage — search lives in the header of catalog pages
- No testimonial cards on the homepage — only the proof bar

### Category / shop page (verified on /t-shirts/short-sleeve/)
- Breadcrumb: All Products > T-Shirts > Short Sleeve T-Shirts
- H1: **Custom Short Sleeve T-Shirts**
- Tagline: **"Create a personalized short sleeve shirt with fast, free shipping"**
- Filter sidebar: **Brand / Color / Material / Fit / Price**
- Sort dropdown: **Recommended / Top Seller** ("Sort by")
- Product card: logo image + color swatches + product name + **4.9 stars + review count** + sizes + **"No Minimum"** + **price per unit at 50 items** + brand label + **"+N" more colors** + badge (Top Seller / Staff Favorite / Eco-Friendly) + "Open quote pricing details" link
- Star rating shown on card (e.g., 4.9 · 3,255 reviews)
- No price ladder on the card — the per-unit price at 50 is shown

### Product detail page (verified on Classic Tee)
- H1 product name, rating image, **3,255 reviews**
- Free Delivery + Rush Delivery badges
- **Selected Color: White**
- Decoration Method: Printing · No Minimum
- Product Details and Specifications:
  - Lot / weight: **5–6 oz**, 100% cotton (Heather & Safety: 50/50 cotton/poly; Ash: 99% cotton/1% poly; Heather Grey: 90/10)
  - Tear-away label · Classic fit · Shoulder-to-shoulder taping · Neck taping
  - Sizes: Adult S–5XL · Youth YXS–YXL
- **Pricing Calculator** (side panel): Quantity · Front Color · Back Color · Decoration Method · **Price Per Unit** · **Total Price**
- **"Your price includes: Free shipping, 100% satisfaction guarantee, fast turnaround"**
- **Questions? Talk to a product expert** — Call · Chat · Email this quote
- **Flexible Payment Options** (split purchase)
- Coordinating Styles + Related Styles (Youth Classic Tee, Gildan Ultra Cotton, Hanes Beefy-T, Gildan Heavy Cotton, Bayside Performance)
- Footer: User Agreement · Privacy Policy · CCPA

### Design studio flow (verified — see Part 2)

### UX / CRO notes (RushOrderTees)
- Above-the-fold H1 is **benefit-first** ("on any deadline"); CTAs are **dual** (shop + design) and both are the same visual weight
- The "Start Designing" path skips the pricing ladder — it drops into the studio where the user builds a product before seeing the price
- No cart / checkout CTA in the header
- Free shipping / Rush / Call / Chat are surfaced as **sections**, not sticky
- 4.9 rating is called out on every card, not just a homepage strip
- Pricing clarity: **per-unit at 50 items** (not a single "from $X" price), ladder detail behind "Open quote pricing details"
- The site **leads with customers ("1,000,000+"), then deadline ("on any deadline"), then price**
- No email/phone capture beyond a hamburger + contact button

---

## Part 2 — Reverse-engineered design studio

**Entry flow:** Homepage CTA → /design-t-shirts/ (entry page) → "Start Designing" link → /design/?method=scr&item=11565&color=39475

**Entry page (/design-t-shirts/):**
- H1 "Design Custom T-Shirts" · H2 "Design t-shirts online for free in our t-shirt design maker, with no minimums and delivery in as few as 2 business days"
- "28,000+ 5-star reviews"
- Style cards (Classic: 100% cotton best seller, $10.41 for 50 units; Premium: ultra light soft cotton, $11.78 for 50 units)
- "Selected Color: White" — 40+ color buttons (White, Ash, Ice Grey, Gravel, Sport Grey, Prairie Dust, Stone Blue, Brown Savana, Tweed, Dark Heather Grey, Charcoal, Blackberry, Black, Coral Silk, Azalea, Antique Orange, Safety Pink, Heather Red, Heliconia, Orange, Sunset, Heather Cardinal, Berry, Red, Antique Cherry Red, Garnet, Cardinal Red, Maroon, Vegas Gold, Sand, Tan, Old Gold, Tangerine, Neon Orange, Texas Orange)
- Mixed preview image ("Product Design" with Next slide button)
- CTA: "Start Designing" → /design/?method=scr&item=11565&color=39475

**Studio page (/design/):**
- **Framework:** AngularJS SPA (ng-* attributes on .product-canvas, .svg.mask, ng-href, ng-style, ng-if)
- **Canvas:** div.product-canvas — **SVG-based**, not Canvas. Product image uses a **mask image** (URL like https://eztees-catalog.rushordertees.com/productmask/rt2000_f_mask.png). No <canvas> element present — render is SVG + mask, which is why it prints well and is resolution-independent
- **Header:** logo + "Call or Chat" + "Save" + "1 DESIGN / 2 QUANTITY / 3 REVIEW" step indicator (current step highlighted, upcoming steps disabled) + "Buy" / "Next"
- **Left vertical toolbar:** Products · Add Text · Upload Art · Add Art · Personalize (Names & Numbers) · Login? · Distress
- **AI promo:** "NEW AI LOGO & DESIGN GENERATOR" modal with "Generate" button (modal = marketing, not a tool)
- **Right side:** (verified as headline/CTA copy) "Let's Create Something Great Today"
- **State:** deep-linkable URL (?method=scr&item=11565&color=39475) — method (scr = screen print), item (product), color — so the design is shareable/linkable
- **3-step flow:** 1 DESIGN (active) → 2 QUANTITY (disabled) → 3 REVIEW (disabled)
- **"Save"** = a headline button (no separate Save dialog confirmed)

**Designer UX takeaways (from the toolbar + state machine):**
1. **Product is picked first** — a Style card on /design-t-shirts/ + a "Manage Your Product" panel in the studio. This is the anchor interaction
2. **Tools are horizontal-ish** — Products / Text / Upload / Art / Personalize / Distress, left rail, low-friction
3. **Print area is fixed** — the SVG mask is a fixed-position print area; art lives inside it
4. **Save exists but is not the primary action** — the primary action is "Next" → step 2
5. **AI is a promo, not a feature** — the modal is marketing, not the core tool

---

## Part 3 — Optimization blueprint for makemerch.ca

**Verified current state (makemerch.ca live, 2026-12-17):**
- Homepage: marquee proof bar (FREE WORLDWIDE SHIPPING / HUMAN PROOF IN 4 HOURS / 4-DAY TURNAROUND / 10-PIECE MINIMUM / NO SETUP FEES) · "FOR PEOPLE WHO MAKE RECORDS" kicker · H1 **"CUSTOM STICKERS, HOODIES & MERCH."** (brand, not benefit) · subcopy ("Pick a format, upload the file, size the run — about five minutes, end to end. Made for hip hop artists, producers, DJs and labels.") · 2 CTAs (Start your run — $14 CAD for 10 die cut stickers → /shop/sticker-pack, See every format → /shop) · stats bar: ★4.9 · 91,902 reviews · 97% would order again · Free human proof in 4 hours · Worldwide orders arrive in 6–7 days after approval · 4-day production + 2–3 day shipping · MOST RIPPED badge · "TRY BEFORE YOU PRESS" sample pack section · "HOW IT WORKS — THREE STEPS TO YOUR RUN" · product category sections (Stickers 8, Apparel 5, Mugs 1, Posters…)
- Tees page (/shop/tour-tees): H1 "Tees" · "Product Mock-up" header · size S–2XL · one design · art upload note (vector AI/EPS/PDF/SVG, 300 DPI PNG) · bleed/cut line check · **$26 CAD / tee** · stage-art overlay · art panel (4-step: 1. Size / 2. Finish / 3. Quantity / 4. Your art) · 4.9 rating · reviews · details · FAQ · running-with-this · STYLES TO SEE · WHAT YOU'RE ACTUALLY GETTING · THE DETAILS · REVIEWS FOR TEES · TEES FAQ · RUNS WITH THIS
- Shop page: 23 tiles, 8 category filters, price list — all verified
- Stripe is the live payment provider (per journal record + footer)
- **No design studio** on makemerch.ca — the art panel is on-page (stage-art + reset button), not a wizard
- **No testimonial cards** — only the stats strip
- **No real-time pricing ladder on the tees page** — the price is fixed at $26 CAD/tee in the header; the per-size/per-unit breakdown is shown in the quantity ladder below

### Quick wins (0–2 weeks, low lift, visible)

| # | Change | Why | Verify |
|---|---|---|---|
| 1 | **Hero H1 → benefit-first** ("Stickers, tees, mugs — on any deadline" or similar) | RU-Tee pattern: "Custom T-Shirts & Apparel on Any Deadline". Lead with the benefit, not the brand | Homepage above-the-fold section |
| 2 | **Single primary CTA, single visual weight** | Current: two CTAs compete (Start your run + See every format). Pick one (e.g., "Start your run"), de-emphasize the other | Homepage |
| 3 | **Add testimonials section** (3 cards with name / city / one-line quote + 5 stars) | RushOrderTees doesn't have one, but the 4.9/91,902 is stickerproof of market belief — surface it visually | Homepage below hero |
| 4 | **Audit sticky CTA / announcement bar** | RushOrderTees leans on in-page proof bars; adding a sticky "Free worldwide shipping" or "Start your run $14" bar gives the same effect | Homepage |
| 5 | **Mobile hero polish** — pane is ~279px; hero stacks to 1-column (main 264×976). Confirm desktop collage looks right | RushOrderTees shows a multi-image collage; hero needs a desktop pass | /desktop viewport check |
| 6 | **Remove /tees redirect** (or 301 with consistent copy) | Currently /tees → /shop/tour-tees. Pick one canonical URL | Routing |

### Next (2–6 weeks, mid-lift)

| # | Change | Why |
|---|---|---|
| 7 | **Add a sticky cart + quote button** (in-header, current: cart icon 0) | Match RushOrderTees' header actions (Contact, Sign In, Cart) |
| 8 | **Per-unit pricing on tees page** ("$26.00/ea · 50") | RushOrderTees shows "$10.41/ea · 50 items" — per-unit at 50 is the CRO pattern |
| 9 | **Reviews section on homepage** (sample cards with names, one-line quotes, 5 stars) | RushOrderTees calls out the 28,000+ 5-star reviews; MakeMerch should do the same |
| 10 | **Filter + sort on /shop** (category filter exists; add sort) | RushOrderTees has Brand/Color/Material/Fit/Price filters + sort dropdown |
| 11 | **Quick-view on sticker/apparel cards** ("Open quote pricing details" + product quick-view) | RushOrderTees has "Open quote pricing details" — that pattern is the sticky advantage |

### Later (6+ weeks, larger lift)

| # | Change | Why |
|---|---|---|
| 12 | **Design studio** (product pick → method → color → tools → Next → 2 QUANTITY → 3 REVIEW) — mirror RU-Tee's 3-step flow with the SVG/mask pattern | Low-lift but high-value; gives MakeMerch a "start designing" entry like RU-Tee |
| 13 | **AI promo button** ("Generate" on a new page) | RU-Tee has AI promo modal — nice-to-have, not a must |
| 14 | **Per-product live pricing on tees page** (quantity ladder + savings %) | Pattern is already in place; just needs polish + a "View pricing" CTA |
| 15 | **Reviews platform integration** (real reviews instead of 91,902 sticker-strip) | RushOrderTees shows the 28,000+ 5-star reviews in the header — make the number clickable |

---

## What could NOT be verified

- RushOrderTees's full catalog size, page speed, and exact checkout flow (no cart checkout check)
- RushOrderTees's 3rd-party integration (Square? Shopify? — "Cart" link present, no checkout page seen)
- MakeMerch's current mobile rendering — all measurements are from a ~279px pane (much larger on real desktop)
- Whether the MOST RIPPED badge + hero changes have been signed off by the user — the hero was fixed but the look was reported as "not the right look" by the user
- The exact RushOrderTees system (AngularJS — confirmed by ng-* attributes, but exact version / other libraries not checked)
- The exact MakeMerch designer/art panel behavior — stage-art overlay is live on the tees page, but no "design" mode with toolbar/canvas has been confirmed

---

## Priority callouts (what to do first)

1. **Hero H1 → benefit-first** (Quick win #1)
2. **Add testimonials section** (Quick win #3)
3. **Quick-view + per-unit pricing on tees page** (Next #8)
4. **Design studio** (Later #12) — long-term but the stickiest moat

---

**Need from you:**
- Your notes on the hero (what "right look" looks like) — were never shared
- Whether you want me to ship the hero H1 fix + testimonials section next?
