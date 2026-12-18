# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-17

*This is the shared context document for MakeMerch. Every marketing skill reads it before writing copy. The Changelog at the bottom tracks every revision. Don't edit by hand without bumping the version.*

---

## Product Overview
**One-liner:** Canada's premier place to get product.
**What it does:** MakeMerch lets customers pick a custom apparel/merch product, design it, and get it printed and shipped automatically - Canadian fulfillment, CAD pricing, no minimums, no surprises. 28 real products across apparel, headwear, stickers, and other accessories, printed and shipped by Printful (Toronto HQ) and Printify.
**Product category:** Canadian-made custom apparel & promotional merchandise
**Product type:** POD e-commerce (print-on-demand)
**Business model:** Direct-to-consumer, CAD pricing, margin ~2x base price (market-adjusted to 1% above Canadian competitor averages). Bulk discounts at 25%/15%/20% for 25/50/100+ units. Free sample orders, GST/HST/PST estimated at checkout.

## Target Audience
**Target companies / segments:**
- B2C niche/lifestyle buyers (gift-givers, home decorators, personal buyers)
- Creators / micro-communities (class groups, sports teams, influencers, clubs)
- Small-biz / event merch buyers (local businesses, conferences, organizations)

**Decision-makers:** individual buyers, team captains, event planners, small-biz owners
**Primary use case:** personal custom merch - a gift, a team item, an event run
**Jobs to be done:**
- "Get a custom hoodie or sticker pack in Canada, no minimums, shipped fast"
- "Give someone something personalized that actually feels made in this country"
- "Buy a small team/event run that ships to Canada reliably"

## Personas
*N/A for this stage - no segment split yet. Fold B2C/B2B split into 2-3 buyer segments once 3+ real orders land.*

## Problems & Pain Points
**Core problem:** Custom merch from international suppliers is generic, slow to ship, and priced in the wrong currency - Canadians want Canadian-made product, not a generic global label.
**Why current solutions fall short:**
- Generic apparel/merch brands - no Canadian identity
- Local custom merch shops - often min. order quantities + slow
- Other POD brands - US-first, USD pricing, slower domestic shipping

**What it costs them:** lower margin on small team runs, slow shipping, USD-inflated pricing, no Canadian identity

**Emotional tension:** Wants their product to feel real, useful, and Canadian - not generic.

## Competitive Landscape
**Direct:** Printify, Printful, Art of Where, Gelato, Gooten, Printeez
**Secondary:** local Canadian custom merch shops, online custom-merch brands
**Indirect:** Amazon, local gift shops

**How each falls short (verify with 5+ real customer interviews):**
- Printify/Printful - US-centric, generic image cards
- Art of Where - premium pricing, slow international
- Local shops - min orders, slow turnaround

## Differentiation
**Key differentiators:**
- Canadian-made (Printful Toronto HQ; market-adjusted CAD pricing)
- No minimums (order one or a hundred)
- Clean one-message site ("Canada's premier place to get product")
- Dual-supplier catalog (Printful + Printify) - one checkout path

**How we do it differently:**
- Brand everything - slogan, social posts, OG image, trust bar, footer
- Lead with Canadian identity in every touchpoint

**Why that's better:**
- Canadian buyers recognize and trust Canadian-made
- No minimums = small teams and individuals actually order
- CAD pricing = no USD surprises

**Why customers choose us:** truthful Canadian offer, no minimums, clean experience

## Objections & Anti-Personas
**Top objections (verify - no real customer data yet):**
| Objection | Response |
|-----------|----------|
| "Is this really Canadian-made?" | Printful has a Toronto facility - Canadian-made apparel/headwear. Confirm COGS per SKU. |
| "Why not go to Amazon?" | Amazon ships slow and isn't Canada-made. MakeMerch is Canadian-made, CAD-priced, no minimums. |
| "Is this worth my money?" | Real proof points - pending first reviews. Don't claim 4.9 until real. |

**Anti-persona:** global budget buyers (price-sensitive, ship worldwide); international solo-buyers with no Canadian-CAD need.

## Switching Dynamics
**Push:** Generic-international-supplier experience
**Pull:** Canadian-made + fast + CAD + no minimums
**Habit:** International supplier sticker brands, Amazon
**Anxiety:** "Will this arrive? Will this fit? Is this worth it?" - address with proof points + real photos

## Customer Language
*No real customer language yet - empty. Fill in from first reviews + support tickets.*
**How they describe the problem:** *TBD*
**How they describe us:** *TBD*
**Words to use:** Canadian-made, no minimums, CAD pricing, premier
**Words to avoid:** "global", "AI-made", "curated", "handcrafted" (unless real)
**Glossary:** *NONE - no product-specific terms yet*

## Brand Values
*Values to confirm with the user. Costs-us lines intentionally left blank - fill in after approval.*

**1.** Canadian-first
*Costs us:* *(blank - propose: we refuse US-centric assumptions like free shipping or dollar pricing)*
**2.** No minimums
*Costs us:* *(blank - propose: we don't ask for order volume or thresholds)*
**3.** Real proof over slogan
*Costs us:* *(blank - propose: we don't claim ratings until real customers rate us)*

**Where each one is enforced:** (code, a published document, or a refused feature)
1. Canadian-first - code: server.js - CAD prices, CAD currency, Canadian domains
2. No minimums - code: lib/pricing.js - no min-order threshold, retail = base x 2
3. Real proof - trust-bar 4.9 is an unverified placeholder (real reviews pending)

## Brand Voice
| Attribute | Means | Doesn't mean | Example line |
|-----------|-------|--------------|---------------|
| Direct | Clear, plain, no corporate filler | Not flowery | "Canada's premier place to get product." |
| Confident | Restrained, not showy | Not boastful | "Made in Canada, CAD-priced, no minimums." |
| Honest | Says what's true | Not wishy-washy | "Reviews coming - be the first to order." |
| Canadian | Canadian identity, not global | Not territorial | "Printful with a Toronto facility." |

**Tone by context:**
- Support: warm, plain, no jargon
- Launch: confident, small brags
- Errors: plain, apologize, tell the next step
- Sales: concrete benefits, no fluff
- Social: direct, light Canadian flavour

**Terms we own:** Canadian-made, no minimums, CAD pricing
**Never use (and why):** "AI-made" - we don't use AI for product copy unless it's honest; "handcrafted" - not really true

## Proof Points
**Metrics:**
- 28 real products (7 Printful + 21 Printify)
- CAD pricing, GST/HST/PST at checkout
- 2 supplier integration (Printful + Printify)
- Stripe + PayPal checkout

**Customers:** *none yet* (first order pending)

**Testimonials:**
*None yet - empty. Pending first real reviews.*
> *TBD - fill in from first 3 buyers.*

**Value themes:**
| Theme | Proof |
|-------|-------|
| Canadian-made | Printful Toronto facility [verify COGS per SKU] |
| No minimums | lib/pricing.js - no min threshold |
| CAD pricing | lib/pricing.js - CAD throughout |
| Clean experience | Hero, trust bar, footer copy [verify visually] |

## Goals
**Business goal:** First real sale today (8-hour window); Q1 revenue
**Conversion action:** Buy - give a CAD-priced order, pay via Stripe/PayPal, get a confirmed order
**Current metrics:**
- Orders today: 5 pending/paid Stripe (~$17.90-$1,147.50) + 2 demo-ish + 13 synthetic demo orders
- Signups: 1 (test email - no flow wired yet)
- Reviews: 0 (empty)
- Conversion: zero data (no analytics)

## Paid Ads (optional - only if they run ads)
**Target CPA / ROAS:**
- Target CAC: <= $8/paid order
- Target blended MER: >= 2.0x
- Break-even ROAS: 2.6x single-item (drops to 1.9x with bundles)

**Hard floor:** 2.0x MER - flag if below
**Monthly budget and daily variance:** ~$10/day (max), no more than 30% variance
**Conversions that count:**
| Action | Means | Value | Feeds bidding? |
|--------|-------|-------|----------------|
| Order placed + paid | Real 1st-order customer | $40+ AOV (target) | Yes |
| Newsletter signup | Real lead | Low | No |
| Order paid | Confirm via webhook | $40+ AOV | Yes |

**Known tracking weaknesses:** no GA4 (declined) - zero conversion-rate data
**Good lead vs. form fill:** paid order ($40+) > newsletter signup ($0)
**Campaigns:**
- Brand search - what people search for "makemerch"
- Category search - "Canadian-made hoodie", "custom sticker pack"
- Category qualifiers - "custom merch Canada"

**Agent may:** read, compare, flag, draft, recommend
**Agent may not (without approval):** change budgets or bids, pause or launch, edit tracking, publish ads

## Learnings
*Decisions and tested lessons. Newest first. Keep it to about 20 active entries.*
| Date | Learning | Evidence | Applies to | Status |
|------|----------|----------|------------|--------|
| 2026-12-17 | Hero kicker -> "Canada's premier place to get product" | Hero / copy sweep | All copy | active |
| 2026-12-17 | Printful-first catalog (Toronto-made apparel + headwear leads) | Catalog order swap | Homepage featured grid | active |
| 2026-12-17 | Newsletter form broken - readJsonBody only parsed JSON | Footer form submitted email=..., API returned 400 | All form posts | active |
| 2026-12-17 | OG image SVG doesn't render on social platforms | og.svg -> og.png migration | og:image meta | active |

## Changelog
*Newest first.*
- v1 (2026-12-17) - Initial context. Auto-drafted from codebase. Hero kicker, catalog order, OG image, newsletter form fix all baked in.