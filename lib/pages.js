// Page bodies. Each returns HTML; layout() wraps it.
import { PRODUCTS, CATEGORIES, getProduct, featured } from "./catalog.js";
import { money, moneyShort, quote, priceMatrix, publicProduct, applyPromo } from "./pricing.js";
import { esc, art, stars, productCard, reviewCard, REVIEW_DATA, FAQ_DATA, faq, trustStrip, marquee } from "./ui.js";
import { MOCKUPS, mockup } from "./mockups.js";

const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

const FINISH_SHOWCASE = [
  { key: "matte", name: "Matte", swatch: "linear-gradient(150deg,#3a3530,#57504a)", note: "Standard", copy: "Low-glare, scuff-resistant. The finish most artists pick for cover art and logos." },
  { key: "gloss", name: "Gloss", swatch: "linear-gradient(150deg,#f7f0de,#b9b0a0 60%,#fff)", note: "+0%", copy: "Wet-look shine that makes color pop under stage lights and phone cameras." },
  { key: "holographic", name: "Holographic", swatch: "linear-gradient(135deg,#ff3e8f,#ffd23f 35%,#1fd1c7 62%,#6b46c1)", note: "+22%", copy: "A real rainbow foil layer under the ink. Every angle throws a different color." },
  { key: "glitter", name: "Glitter", swatch: "radial-gradient(circle at 30% 30%,#ffd23f,#ff3e8f 55%,#6b46c1)", note: "+22%", copy: "Sealed gold, silver or multicolor flake. Sparkles, never sheds in the bag." },
  { key: "clear", name: "Clear", swatch: "linear-gradient(135deg,#dff5f2,#a9d9d3)", note: "+8%", copy: "Transparent vinyl with optional white ink. Looks printed straight onto glass or chrome." },
];

// ------------------------------------------------------------------ home
export function home() {
  const gallery = featured.map((slug) => getProduct(slug)).filter(Boolean);
  const builderSlugs = ["die-cut-stickers", "holographic-stickers", "circle-stickers", "sticker-sheets", "sticker-packs", "hoodies"];
  const builderData = builderSlugs.map((s) => publicProduct(getProduct(s)));

  return {
    title: "MAKEMERCH — Custom stickers for people who make records",
    description: "Custom stickers, hoodies, mugs, posters, caps and merch for hip hop artists, producers, DJs and labels. No minimum on apparel and merch, free human proofs in 4 hours, free worldwide shipping.",
    page: "home",
    body: `
    <div class="topbar">${marquee([
      "FREE WORLDWIDE SHIPPING",
      "HUMAN PROOF IN 4 HOURS",
      "4-DAY TURNAROUND",
      "10-PIECE MINIMUM",
      "NO SETUP FEES",
    ])}</div>
    ${examplesSection(gallery)}

    <section class="hero">
      <div class="hero-inner">
        <div class="hero-copy">
          <p class="kicker hero-kicker">Custom print · for people who make records</p>
          <h1>
            <span class="line">STICKERS</span>
            <span class="line">THAT <span class="swap">HIT</span></span>
            <span class="line outline">DIFFERENT.</span>
          </h1>
          <p class="hero-sub">Your artwork, die cut on weatherproof vinyl. <strong>10-piece minimum</strong>, free proofs in 4 hours, free shipping worldwide. Built for artists, labels and crews — not office supply catalogs.</p>
          <div class="hero-cta">
            <a class="btn btn-primary btn-lg" href="/shop/die-cut-stickers">Start your run</a>
            <a class="btn btn-paper btn-lg" href="#quote">Price it now</a>
          </div>
          <div class="hero-meta">
            <div class="hero-rating">
              ${stars(4.9)}
              <span><strong>4.9 / 5</strong><em>91,902 reviews</em></span>
            </div>
            <div class="hero-rule" aria-hidden="true"></div>
            <div class="hero-rating"><span><strong>55,009</strong><em>artists, labels & crews served</em></span></div>
          </div>
        </div>

        <div class="collage" aria-hidden="true">
          <div class="collage-paper"></div>
          <div class="tape tape-1"></div>
          <div class="tape tape-2"></div>
          <div class="stk stk-1"><img src="${art("vinyl-record")}" alt="" /></div>
          <div class="stk stk-2"><img src="${art("spray-can")}" alt="" /></div>
          <div class="stk stk-3"><img src="${art("boom-box")}" alt="" /></div>
          <div class="stk stk-4"><img src="${art("drum-machine")}" alt="" /></div>
          <div class="stk stk-5"><img src="${art("45-rpm")}" alt="" /></div>
          <div class="collage-tag">$14 <small>for 10 · ships free</small></div>
          <span class="collage-star s1">✶</span>
          <span class="collage-star s2">✶</span>
          <span class="collage-marker marker">peel it. slap it.</span>
        </div>
      </div>
    </section>

    ${trustStrip()}

    
    <section class="section section-tight" id="quote" style="background:var(--paper-3); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="section-head">
          <h2>PRICE IT NOW</h2>
          <div class="sh-side">
            <p>No email wall, no “request a quote.” Pick a format, slide the quantity, get the real number in cents. Add it to the cart when it looks right.</p>
          </div>
        </div>
        <div class="builder" data-builder>
          <form class="builder-form" data-builder-form>
            <h3 class="builder-title">Build your run</h3>
            <p class="builder-sub">Production starts the day you approve the proof.</p>
            <div class="field">
              <label for="qb-product">Format</label>
              <select id="qb-product" name="product" data-qb-product>
                ${builderData.map((p) => `<option value="${esc(p.slug)}">${esc(p.name)} — ${moneyShort(quote(getProduct(p.slug), { qty: getProduct(p.slug).minQty }).total)} for ${getProduct(p.slug).minQty}</option>`).join("")}
              </select>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="qb-size">Size</label>
                <select id="qb-size" name="size" data-qb-size></select>
              </div>
              <div class="field">
                <label for="qb-finish">Finish</label>
                <select id="qb-finish" name="finish" data-qb-finish></select>
              </div>
            </div>
            <div class="field">
              <label for="qb-qty">Quantity</label>
              <input id="qb-qty" name="qty" type="number" min="10" step="10" value="100" data-qb-qty />
              <div class="chip-row" data-qb-presets>
                <button type="button" class="chip" data-qty="10">10</button>
                <button type="button" class="chip" data-qty="50">50</button>
                <button type="button" class="chip" data-qty="100">100</button>
                <button type="button" class="chip" data-qty="250">250</button>
                <button type="button" class="chip" data-qty="500">500</button>
                <button type="button" class="chip" data-qty="1000">1,000</button>
              </div>
            </div>
          </form>
          <div class="builder-out" aria-live="polite">
            <span class="label">Your price</span>
            <div class="builder-price" data-qb-total>$0</div>
            <div class="builder-per" data-qb-per></div>
            <div class="builder-save" data-qb-save hidden></div>
            <div class="builder-list">
              <div><span>Format</span><span data-qb-name>—</span></div>
              <div><span>Size</span><span data-qb-size-out>—</span></div>
              <div><span>Finish</span><span data-qb-finish-out>—</span></div>
              <div><span>Unit price</span><span data-qb-unit>—</span></div>
              <div><span>Turnaround</span><span>4 days after proof</span></div>
            </div>
            <div class="builder-cta">
              <button class="btn btn-acid btn-block" type="button" data-qb-add>Add to cart</button>
              <p class="builder-note">Free shipping · free proof · cancel before print</p>
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <h2>PICK YOUR FINISH</h2>
          <div class="sh-side"><p>Same vinyl, same cut. The finish changes the attitude — and the price by a fixed percentage, never a surprise.</p></div>
        </div>
        <div class="finishes">
          ${FINISH_SHOWCASE.map(
            (f) => `<div class="finish">
              <div class="finish-swatch" style="background:${f.swatch}"></div>
              <h4>${f.name}</h4>
              <p>${f.copy}</p>
              <span class="finish-note">${f.note}</span>
            </div>`
          ).join("")}
        </div>
      </div>
    </section>
    <section class="section" style="background:var(--paper-2); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="section-head">
          <h2>FROM FILE TO PRESS IN 4 DAYS</h2>
          <div class="sh-side"><p>A person — not a bot — looks at your artwork before it prints. That’s why the proof is free and the reprint rate is low.</p></div>
        </div>
        <div class="process">
          <div class="step"><div class="step-n">01</div><h4>Send the art</h4><p>Vector or 300 DPI PNG with a cut line. No file? Send what you have and we’ll tell you straight.</p></div>
          <div class="step"><div class="step-n">02</div><h4>Human proof</h4><p>A print tech checks bleed, cut, color and spelling. You get a proof by email in about 4 hours.</p></div>
          <div class="step"><div class="step-n">03</div><h4>Press & cut</h4><p>UV-cured ink on 3.2 mil vinyl, laminated, contour cut. Four business days after you approve.</p></div>
          <div class="step"><div class="step-n">04</div><h4>Ship free</h4><p>Tracked worldwide shipping on every order, no minimum spend. Most US orders land in 2–3 days.</p></div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <h2>MADE FOR THE BOOTH, THE VAN AND THE MERCH TABLE</h2>
          <div class="sh-side"><p>We’re not a general print shop that also does stickers. Every format here exists because an artist needed it on tour.</p></div>
        </div>
        <div class="cases">
          <a class="case" href="/artists">
            <span class="case-num">01</span>
            <span class="tag">Artists</span>
            <h3>Drops, covers and handstyle</h3>
            <p>Die cuts for the laptop and the case, sheets for the drop, holographic for the limited run.</p>
            <ul><li>10-piece minimum</li><li>Proof in 4 hours</li><li>Reorder in one click</li></ul>
            <img class="case-art" src="${art("boom-bap")}" alt="" />
          </a>
          <a class="case case-dark" href="/artists#labels">
            <span class="case-num">02</span>
            <span class="tag tag-pink">Labels</span>
            <h3>Roll labels for the sleeve</h3>
            <p>3" core rolls that run on a hand applicator or by hand at the kitchen table. Sequential numbering free.</p>
            <ul><li>250 minimum</li><li>Vinyl or paper facestock</li><li>Variable data included</li></ul>
            <img class="case-art" src="${art("45-rpm")}" alt="" />
          </a>
          <a class="case" href="/artists#tour">
            <span class="case-num">03</span>
            <span class="tag tag-orange">Touring</span>
            <h3>Merch that survives the van</h3>
            <p>Bumper stickers with four-year outdoor rating, magnets that don’t curl, tees that hold a print.</p>
            <ul><li>Dishwasher safe</li><li>UV laminate</li><li>Ships to the venue</li></ul>
            <img class="case-art" src="${art("up-all-night")}" alt="" />
          </a>
          <a class="case" href="/shop/sticker-packs">
            <span class="case-num">04</span>
            <span class="tag">Merch table</span>
            <h3>Retail packs with margin</h3>
            <p>50 stickers, five designs, retail-ready sleeve. Sell at $15 and the margin is yours.</p>
            <ul><li>$39 for the first pack</li><li>Barcode space on back</li><li>Restock anytime</li></ul>
            <img class="case-art" src="${art("crew")}" alt="" />
          </a>
        </div>
      </div>
    </section>
    <section class="section reviews-wrap">
      <div class="wrap">
        <div class="section-head">
          <h2>THE CREW SAID IT BEST</h2>
          <div class="sh-side">
            <p>4.9 out of 5 across 91,902 reviews. 97% would order again. Here’s what came back this month.</p>
            <span class="stars" style="font-size:1.3rem">★★★★★</span>
          </div>
        </div>
        <div class="rgrid">
          ${REVIEW_DATA.slice(0, 6).map(reviewCard).join("")}
        </div>
        <div style="margin-top:1.6rem"><a class="btn btn-paper" href="/help#reviews">Read all reviews</a></div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="pass">
          <div>
            <span class="tag" style="background:var(--ink);color:var(--acid)">Crew pass</span>
            <h2>20% OFF EVERY RUN FOR 30 DAYS.</h2>
            <p>For artists doing a full rollout: tape, cover, tour and merch table in the same month. One pass, every format, priority proofs.</p>
            <ul>
              <li>20% off unlimited orders for 30 days</li>
              <li>Proofs jump the queue — 2 hour target</li>
              <li>Free reprint on your first run if the color misses</li>
            </ul>
          </div>
          <div class="pass-price">
            <strong>$9</strong>
            <span>one-time · 30 days</span>
            <a class="btn btn-ink" href="/crew-pass">Get the pass</a>
          </div>
        </div>
      </div>
    </section>
    <section class="section" style="background:var(--paper-2); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="faq-grid">
          <div>
            <p class="kicker">Straight answers</p>
            <h2 class="display" style="font-size:clamp(2.2rem,5vw,3.6rem); margin-top:.8rem">QUESTIONS FROM THE CREW</h2>
            <p style="margin-top:1rem; color:var(--ink-soft); max-width:36ch">If it’s not here, the crew answers email in about an hour during business days.</p>
            <a class="btn btn-paper" style="margin-top:1.2rem" href="/help">Full help center</a>
          </div>
          ${faq(FAQ_DATA.slice(0, 6), "home-faq")}
        </div>
      </div>
    </section>
    <section class="newsletter">
      <div class="wrap newsletter-inner">
        <div>
          <h2>GET $10 OFF YOUR FIRST RUN.</h2>
          <p>Drop dates, restocks and one code a month. No spam, no skips.</p>
        </div>
        <form class="news-form-inline" data-newsletter>
          <input type="email" name="email" placeholder="you@studio.com" aria-label="Email address" required />
          <button class="btn btn-ink" type="submit">Claim it</button>
          <p class="news-note" data-news-note role="status" style="flex-basis:100%"></p>
        </form>
      </div>
    </section>

    <script type="application/json" id="quote-data">${json(builderData)}</script>
    `,
  };
}

// ------------------------------------------------------------------ design
export function design() {
  return {
    title: "Design your run — MAKEMERCH",
    description: "Text, one of 150+ graffiti or pop-culture fonts, a color and a logo — previewed live, printed on every sticker in the run.",
    page: "design",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Design</span></nav>
      <div class="page-head"><span class="tag">1 minute</span><h1>MAKE IT <span style="color:var(--purple)">YOURS.</span></h1><p>Pick the text, the font, the color and upload a logo — every sticker in your run prints with this design. Previewed live as you type.</p></div>
      <div class="design-page-wrap">
        ${designPanel("die-cut-stickers")}
      </div>
      <div class="design-page-foot">
        <a class="btn btn-primary" href="/shop/die-cut-stickers">Start your run</a>
        <a class="btn btn-paper" href="/shop">Browse every format</a>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ shop
export function shop(category) {
  const cat = CATEGORIES.find((c) => c.key === category);
  const list = (category ? PRODUCTS.filter((p) => p.category === category) : PRODUCTS).filter((p) => !p.hidden);
  return {
    title: cat ? `${cat.label} — MAKEMERCH` : "Every format — MAKEMERCH",
    description: cat ? `${cat.label}: ${cat.blurb}` : "Stickers, apparel, mugs, posters, pins, keychains, cases, labels, magnets and packs for artists.",
    page: "shop",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>${cat ? esc(cat.label) : "Shop"}</span></nav>
      <div class="page-head">
        <span class="tag">${list.length} formats</span>
        <h1 style="margin-top:.7rem">${cat ? esc(cat.label) : "EVERY FORMAT"}</h1>
        <p>${cat ? esc(cat.blurb) : "Everything prints on the same press, with the same free proof and the same free shipping. Ten-piece minimum on stickers, 250 on roll labels."}</p>
      </div>
      <div class="chip-row" style="margin-bottom:2rem">
        <a class="chip" href="/shop" ${!category ? 'aria-pressed="true"' : ""} style="text-decoration:none">All</a>
        ${CATEGORIES.map((c) => `<a class="chip" href="/shop?c=${c.key}" ${category === c.key ? 'aria-pressed="true"' : ""} style="text-decoration:none">${esc(c.label)}</a>`).join("")}
      </div>
      <div class="pgrid" style="margin-bottom:4rem">
        ${list.map((p, i) => productCard(p, i)).join("")}
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ product
export function productPage(slug) {
  const p = getProduct(slug);
  if (!p) return null;
  const pub = publicProduct(p);
  const matrix = priceMatrix(p);
  const initial = quote(p, { qty: p.minQty ?? 1 });
  const related = PRODUCTS.filter((x) => x.slug !== p.slug && (x.category === p.category || p.gallery.includes(x.art))).slice(0, 4);
  const isApparel = p.kind === "apparel";
  const isSticker = p.category === "stickers";
  const unitWord = p.unitLabel || (p.category === "stickers" ? "stickers" : "units");

  return {
    title: `${p.name} — MAKEMERCH`,
    description: p.short,
    page: "product",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <a href="/shop">Shop</a> <span>/</span> <a href="/shop?c=${p.category}">${esc(CATEGORIES.find((c) => c.key === p.category)?.label || p.category)}</a> <span>/</span> <span>${esc(p.name)}</span></nav>
    </div>
    <section class="wrap" style="padding-bottom:clamp(2rem,4vw,4rem)">
      <div class="product">
        <div class="product-media">
          <div class="product-stage tilt" data-stage>
            <img src="${mockup(p.slug) || art(p.art)}" alt="${esc(p.name)} with MAKEMERCH logo" data-stage-img />
            <span class="stage-tag">${mockup(p.slug) ? "Printify mock-up" : "Die-cut preview"}</span>
            <span class="stage-size">actual size: ${esc(p.sizes[0].label)}</span>
          </div>
          <div class="thumbs" role="group" aria-label="Artwork examples">
            ${p.gallery
              .map(
                (g, i) => `<button class="thumb" data-thumb="${art(g)}" aria-pressed="${i === 0}" aria-label="Design ${i + 1}"><img src="${art(g)}" alt="" /></button>`
              )
              .join("")}
          </div>
          <div class="callout" style="margin-top:.4rem">
            <strong>Upload at checkout.</strong> Vector (AI/EPS/PDF/SVG) or 300 DPI PNG with transparency. We check bleed and cut lines before print.
          </div>
        </div>

        <div class="product-info" data-product-page data-slug="${esc(p.slug)}">
          ${p.badge ? `<span class="tag tag-pink">${esc(p.badge)}</span>` : `<span class="tag">${esc(p.from)}</span>`}
          <h1 style="margin-top:.7rem">${esc(p.name)}</h1>
          <div class="product-rating">${stars(4.9)} <span>4.9 · 91,902 reviews</span> <span>·</span> <span>${esc(p.turnaround)}</span></div>
          <p class="product-lede">${esc(p.blurb)}</p>

          <div class="opt-group">
            <div class="opt-label"><h3>1. Size</h3><span class="opt-help" title="Prices scale by printed area. Custom sizes available on request.">How sizes price</span></div>
            <div class="size-chips" data-size-chips>
              ${p.sizes
                .map(
                  (s, i) => `<button class="size-chip" type="button" data-size="${esc(s.key)}" aria-pressed="${i === 0}">${esc(s.label)}</button>`
                )
                .join("")}
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label"><h3>2. Finish</h3><span class="opt-help" title="Finish is applied to the whole run. Holographic and glitter are +22%.">Finish pricing</span></div>
            <div class="finish-chips" data-finish-chips>
              ${(p.finishes || [])
                .map(
                  (f, i) => `<button class="finish-chip" type="button" data-finish="${esc(f.key)}" aria-pressed="${i === 0}">
                    <span class="finish-dot" style="background:${esc(f.swatch)}"></span>${esc(f.label)}
                  </button>`
                )
                .join("")}
            </div>
          </div>

          <div class="opt-group">
            <div class="opt-label"><h3>3. Quantity</h3><span class="opt-help">${isApparel ? "No minimum" : `Minimum ${p.minQty}`}</span></div>
            <div class="matrix-wrap">
              <table class="matrix" data-matrix>
                <caption>Totals in USD. ${isApparel ? "Sizes S–2XL." : "Every quantity break on one page — pick a cell."}</caption>
                <thead><tr><th scope="col">Qty</th>${matrix.sizes.map((s) => `<th scope="col">${esc(s.label)}</th>`).join("")}</tr></thead>
                <tbody>
                  ${matrix.rows
                    .map(
                      (r) => `<tr><th scope="row">${r.qty.toLocaleString("en-US")}${r.savingsPct > 0 ? `<em>save ${r.savingsPct}%</em>` : ""}</th>
                      ${r.cells
                        .map(
                          (c) => `<td><button type="button" data-size="${esc(c.size)}" data-qty="${r.qty}" aria-pressed="false"><span data-cell-price>${moneyShort(c.total)}</span><small>${moneyShort(Math.round(c.total / r.qty))}/ea</small></button></td>`
                        )
                        .join("")}
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
            <p class="matrix-hint">Swipe the table sideways for larger sizes →</p>
            <div class="qty-custom">
              <input type="number" min="${p.minQty}" max="${p.maxQty}" step="${p.step || 1}" value="${p.minQty}" aria-label="Custom quantity" data-qty-input />
              <button class="btn btn-paper btn-sm" type="button" data-qty-apply>Price it</button>
            </div>
          </div>

          ${isSticker ? designPanel(p.slug) : ""}

          <div class="buy-box">
            <div class="buy-top">
              <div>
                <div class="buy-total" data-buy-total>${money(initial.total)}</div>
                <div class="buy-per"><strong data-buy-per>${money(initial.unit)}</strong> per ${esc(unitWord)}</div>
              </div>
              <div class="buy-save" data-buy-save ${initial.savingsPct ? "" : "hidden"}>Save ${initial.savingsPct}%</div>
            </div>
            <div class="buy-actions">
              <button class="btn btn-primary btn-block btn-lg" type="button" data-add-to-cart>Add to cart</button>
              <a class="btn btn-paper btn-block" href="/samples">Order a $9 sample pack first</a>
            </div>
            <ul class="buy-trust">
              <li>Free human proof in ~4 hours — nothing prints before you approve</li>
              <li>Free worldwide tracked shipping · 4-day production</li>
              <li>Reprint free if our print or cut is off</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
    <section class="section section-tight" style="background:var(--paper-2); border-block:1px solid #e9e5f2">
      <div class="wrap">
        <div class="two-col">
          <div>
            <p class="kicker">Spec sheet</p>
            <h2 class="display" style="font-size:clamp(1.8rem,4vw,2.8rem); margin:.7rem 0 1.2rem">WHAT YOU’RE ACTUALLY GETTING</h2>
            <dl class="specs">
              ${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
            </dl>
          </div>
          <div>
            <p class="kicker">Why it matters</p>
            <h2 class="display" style="font-size:clamp(1.8rem,4vw,2.8rem); margin:.7rem 0 1.2rem">THE DETAILS</h2>
            <div class="detail-grid" style="grid-template-columns:1fr">
              ${p.details.map(([h, b]) => `<div class="detail"><h4>${esc(h)}</h4><p>${esc(b)}</p></div>`).join("")}
            </div>
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="section-head"><h2>REVIEWS FOR ${esc(p.name.toUpperCase())}</h2><div class="sh-side">${stars(4.9)}<p>4.9 / 5 · 91,902 total reviews · 97% would order again</p></div></div>
        <div class="rgrid">${REVIEW_DATA.slice(0, 3).map(reviewCard).join("")}</div>
      </div>
    </section>
    <section class="section section-tight" style="border-top:1px solid #e9e5f2">
      <div class="wrap">
        <div class="faq-grid">
          <div><p class="kicker">Before you order</p><h2 class="display" style="font-size:clamp(1.9rem,4vw,2.8rem); margin-top:.7rem">${esc(p.name.toUpperCase())} FAQ</h2></div>
          ${faq(FAQ_DATA.slice(0, 5), "p-faq")}
        </div>
      </div>
    </section>
    <section class="section" style="background:var(--paper-3); border-top:1px solid #e9e5f2">
      <div class="wrap">
        <div class="section-head"><h2>RUNS WITH THIS</h2><div class="sh-side"><a class="link-arrow" href="/shop">All formats →</a></div></div>
        <div class="pgrid">${related.map((r, i) => productCard(r, i)).join("")}</div>
      </div>
    </section>

    <script type="application/json" id="product-data">${json(pub)}</script>
    `,
  };
}

// ------------------------------------------------------------------ cart
export function cart() {
  return {
    title: "Your cart — MAKEMERCH",
    description: "Review your sticker order.",
    page: "cart",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Cart</span></nav>
      <div class="page-head"><h1>YOUR CART</h1><p>Prices are recalculated from the catalog when you check out. Nothing prints until you approve a proof.</p></div>
      <div class="cart-layout" data-cart-page style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <div class="cart-lines" data-cart-lines>
            <div class="empty"><h2>Loading…</h2></div>
          </div>
          <div style="margin-top:1.2rem"><a class="link-arrow" href="/shop">← Keep shopping</a></div>
        </div>
        <aside class="summary" data-cart-summary>
          <h2>Order summary</h2>
          <div class="summary-row"><span>Subtotal</span><span data-sum-subtotal>—</span></div>
          <div class="summary-row discount" data-sum-discount-row hidden><span>Discount</span><span data-sum-discount>—</span></div>
          <div class="summary-row"><span>Shipping</span><span>Free · worldwide</span></div>
          <div class="summary-row total"><span>Total</span><span data-sum-total>—</span></div>
          <form class="promo-form" data-promo-form>
            <input name="promo" placeholder="Promo code" aria-label="Promo code" autocomplete="off" />
            <button class="btn btn-paper btn-sm" type="submit">Apply</button>
          </form>
          <p class="promo-note" data-promo-note role="status"></p>
          <a class="btn btn-primary btn-block btn-lg" href="/checkout" data-checkout-link>Checkout</a>
          <p class="builder-note" style="color:var(--ink-soft)">Square or PayPal · free proof after checkout</p>
        </aside>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ checkout
export function checkout({ squareOn, paypalOn }) {
  const anyLive = squareOn || paypalOn;
  return {
    title: "Checkout — MAKEMERCH",
    description: "Pay with Square or PayPal.",
    page: "checkout",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <a href="/cart">Cart</a> <span>/</span> <span>Checkout</span></nav>
      <div class="page-head"><h1>CHECKOUT</h1><p>Free proof lands in your inbox about 4 hours after you order. Approve it and we print.</p></div>
      <div class="checkout-layout" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <form class="form-card" data-checkout-form novalidate>
          ${anyLive ? "" : `<div class="demo-banner"><strong>DEMO MODE</strong><span>No payment keys in <code>.env</code> yet — orders are recorded and the confirmation page explains what to add. Drop in <code>SQUARE_ACCESS_TOKEN</code> and/or <code>PAYPAL_CLIENT_ID</code> + <code>PAYPAL_SECRET</code> to take real money.</span></div>`}
          <h2>1. Who’s it for</h2>
          <p class="fc-sub">We use this for the proof and the shipping label. No account needed.</p>
          <div class="field-row">
            <div class="field"><label for="co-first">First name</label><input id="co-first" name="firstName" autocomplete="given-name" required /></div>
            <div class="field"><label for="co-last">Last name</label><input id="co-last" name="lastName" autocomplete="family-name" required /></div>
          </div>
          <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" required placeholder="you@studio.com" /></div>
          <div class="field"><label for="co-phone">Phone (optional)</label><input id="co-phone" name="phone" autocomplete="tel" /></div>

          <h2 style="margin-top:1.6rem">2. Where it ships</h2>
          <p class="fc-sub">Free tracked shipping worldwide. We’ll email tracking when it leaves the press.</p>
          <div class="field"><label for="co-address1">Address</label><input id="co-address1" name="address1" autocomplete="address-line1" required /></div>
          <div class="field"><label for="co-address2">Apt, unit, studio (optional)</label><input id="co-address2" name="address2" autocomplete="address-line2" /></div>
          <div class="field-row">
            <div class="field"><label for="co-city">City</label><input id="co-city" name="city" autocomplete="address-level2" required /></div>
            <div class="field"><label for="co-state">State / region</label><input id="co-state" name="state" autocomplete="address-level1" required /></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="co-zip">ZIP / postal</label><input id="co-zip" name="zip" autocomplete="postal-code" required /></div>
            <div class="field"><label for="co-country">Country</label>
              <select id="co-country" name="country" autocomplete="country">
                ${["US", "CA", "GB", "AU", "DE", "FR", "JP", "NL", "SE", "BR", "MX"].map((c) => `<option value="${c}">${c}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field"><label for="co-notes">Notes for the print crew (optional)</label><textarea id="co-notes" name="notes" rows="2" placeholder="PMS color, white ink, ship after the 12th…"></textarea></div>
          <div class="field">
            <label for="co-art">Artwork (optional — you can also email it later)</label>
            <input id="co-art" name="artwork" type="file" accept=".ai,.eps,.pdf,.svg,.png,.tif,.tiff,.jpg,.jpeg,.zip" data-art-input />
            <span class="field-hint">Vector or 300 DPI PNG · up to 8 MB. A human checks it and proofs it before print.</span>
            <span class="field-hint" data-art-status></span>
          </div>

          <h2 style="margin-top:1.6rem">3. How you’re paying</h2>
          <p class="fc-sub">Card payments run through Square. PayPal runs through PayPal. We never see your card number.</p>
          <div class="pay-methods" data-pay-methods>
            <label class="pay-method" data-active="${squareOn ? "true" : "false"}">
              <input type="radio" name="method" value="square" ${squareOn || !paypalOn ? "checked" : ""} />
              <span><strong>Card</strong><span>Visa, Mastercard, Amex, Apple Pay · Square</span></span>
              <span class="pm-mark">SQUARE</span>
            </label>
            <label class="pay-method">
              <input type="radio" name="method" value="paypal" ${!squareOn && paypalOn ? "checked" : ""} />
              <span><strong>PayPal</strong><span>Pay with your balance or a linked account · PayPal</span></span>
              <span class="pm-mark">PayPal</span>
            </label>
          </div>
          <p class="pay-note">By ordering you agree to the reprint policy: if our print or cut is wrong we reprint free; if the file was wrong we reprint at cost. Nothing prints before you approve the proof.</p>
          <p class="promo-note" data-checkout-error role="alert" style="margin-top:.6rem"></p>
        </form>

        <aside class="summary" data-checkout-summary>
          <h2>Your order</h2>
          <div data-mini-lines style="margin-bottom:.6rem"></div>
          <div class="summary-row"><span>Subtotal</span><span data-sum-subtotal>—</span></div>
          <div class="summary-row discount" data-sum-discount-row hidden><span>Discount</span><span data-sum-discount>—</span></div>
          <div class="summary-row"><span>Shipping</span><span>Free</span></div>
          <div class="summary-row total"><span>Total</span><span data-sum-total>—</span></div>
          <button class="btn btn-primary btn-block btn-lg" type="button" data-place-order style="margin-top:.8rem">Place order</button>
          <p class="builder-note" style="color:var(--ink-soft); text-align:center">You’ll approve a proof before anything prints.</p>
        </aside>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ order
export function orderPage(order, { justPaid = false, demo = false } = {}) {
  const items = order.items || [];
  return {
    title: `Order ${order.id} — MAKEMERCH`,
    description: "Order confirmation.",
    page: "order",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Order ${esc(order.id)}</span></nav>
      <div class="order-hero">
        <span class="order-stamp">${order.status === "paid" || justPaid ? "Order locked" : "Order received"}</span>
        <h1>${justPaid || order.status === "paid" ? "THAT’S ON THE PRESS." : "WE GOT IT."}</h1>
        <p style="max-width:56ch; color:var(--ink-soft)">Order <strong>${esc(order.id)}</strong> is in the queue. A print tech is checking your artwork now — your proof lands at <strong>${esc(order.email || "your inbox")}</strong> in about 4 hours.</p>
      </div>
      <div class="order-grid" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div class="order-card">
          <h2>What you ordered</h2>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Total</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (i) => `<tr><td>${esc(i.name)}<br><small style="color:var(--ink-soft)">${esc(i.sizeLabel)}${i.finishLabel ? ` · ${esc(i.finishLabel)}` : ""}</small></td><td>${i.qty.toLocaleString("en-US")}</td><td>${money(i.total)}</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
          <div class="summary-row" style="margin-top:.8rem"><span>Subtotal</span><span>${money(order.subtotal || 0)}</span></div>
          ${order.discount ? `<div class="summary-row discount"><span>Discount ${esc(order.promoCode || "")}</span><span>−${money(order.discount)}</span></div>` : ""}
          <div class="summary-row"><span>Shipping</span><span>Free</span></div>
          <div class="summary-row total"><span>Total</span><span>${money(order.total || 0)}</span></div>
          ${demo ? `<p class="builder-note" style="color:var(--ink-soft); margin-top:.7rem">Demo order — no card was charged. Add Square or PayPal keys to take live payments.</p>` : ""}
        </div>
        <div>
          <div class="order-card" style="margin-bottom:1rem">
            <h2>What happens next</h2>
            ${order.artwork ? `<p class="builder-note" style="color:var(--green); margin-bottom:.6rem">Artwork on file: <strong>${esc(order.artwork.name)}</strong> (${Math.max(1, Math.round((order.artwork.size || 0) / 1024))} KB)</p>` : ""}
            <div class="next-steps">
              <div class="next-step"><span class="ns-n">1</span><div><strong>Human proof</strong><span>We check bleed, cut line, color and spelling, then email you a proof.</span></div></div>
              <div class="next-step"><span class="ns-n">2</span><div><strong>You approve</strong><span>Request changes until it’s right. Nothing prints until you say go.</span></div></div>
              <div class="next-step"><span class="ns-n">3</span><div><strong>Press & cut</strong><span>Four business days on the press after approval.</span></div></div>
              <div class="next-step"><span class="ns-n">4</span><div><strong>Free tracked shipping</strong><span>Tracking goes to ${esc(order.email || "your email")} the day it ships.</span></div></div>
            </div>
          </div>
          <div class="order-card">
            <h2>Shipping to</h2>
            <p style="font-size:.85rem; color:var(--ink-soft)">
              ${esc([order.customer?.firstName, order.customer?.lastName].filter(Boolean).join(" "))}<br>
              ${esc(order.customer?.address1 || "")}${order.customer?.address2 ? `, ${esc(order.customer.address2)}` : ""}<br>
              ${esc([order.customer?.city, order.customer?.state, order.customer?.zip].filter(Boolean).join(", "))}<br>
              ${esc(order.customer?.country || "")}
            </p>
            <div style="margin-top:1rem"><a class="link-arrow" href="/track?order=${esc(order.id)}">Track this order →</a></div>
          </div>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ artists
export function artists() {
  return {
    title: "For artists, labels & crews — MAKEMERCH",
    description: "Artist pricing, rollout bundles and roll labels for independent labels, DJs and touring crews.",
    page: "artists",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>For artists</span></nav>
      <div class="page-head">
        <span class="tag">Built for the rollout</span>
        <h1 style="margin-top:.7rem">YOUR NAME<br>ON EVERYTHING.</h1>
        <p>A release isn’t one sticker. It’s the laptop, the case, the sleeve, the table, the van. We price the whole rollout so you can do all of it in one order — and still make margin on the merch.</p>
      </div>

      <div class="stat-row">
        <div><strong>10</strong><span>Minimum stickers per design</span></div>
        <div><strong>4 hrs</strong><span>Target proof turnaround</span></div>
        <div><strong>4 days</strong><span>Production after approval</span></div>
      </div>

      <section class="section-tight" id="labels">
        <div class="two-col">
          <div class="prose">
            <h2 style="margin-top:0">THE ROLLOUT BUNDLE</h2>
            <p>Most independent releases need the same five things. Order them together and the proof covers the whole set — one approval, one shipment, one invoice.</p>
            <ul>
              <li><strong>Die cuts</strong> for laptops, cases and the inside of the vinyl sleeve</li>
              <li><strong>Roll labels</strong> for the sleeve and the packaging, 250 minimum</li>
              <li><strong>Sticker packs</strong> for the merch table, 50 per pack, retail-ready</li>
              <li><strong>Bumper stickers</strong> for the van and the venue window</li>
              <li><strong>Tour tees</strong> printed front or back, no minimum</li>
            </ul>
            <p>Send the whole rollout as one email and we’ll quote it as one run. Volume pricing applies across formats, not per product.</p>
            <div style="display:flex; gap:.8rem; flex-wrap:wrap; margin-top:1.2rem">
              <a class="btn btn-primary" href="/shop/die-cut-stickers">Start with die cuts</a>
              <a class="btn btn-paper" href="/shop/roll-labels">Price roll labels</a>
            </div>
          </div>
          <div style="border:1px solid #e9e5f2; background:var(--paper-2); padding:1.2rem; box-shadow:0 12px 28px -16px rgba(23, 18, 39, 0.3)">
            <p class="kicker">Example rollout</p>
            <h3 class="display" style="font-size:1.6rem; margin:.6rem 0 1rem">500 STICKERS · 500 LABELS · 50 PACKS</h3>
            <div class="summary-row"><span>500 die cut 3″</span><span>${money(quote(getProduct("die-cut-stickers"), { sizeKey: "3x3", qty: 500 }).total)}</span></div>
            <div class="summary-row"><span>500 roll labels 3″</span><span>${money(quote(getProduct("roll-labels"), { sizeKey: "3x3l", qty: 500 }).total)}</span></div>
            <div class="summary-row"><span>50 sticker packs</span><span>${money(quote(getProduct("sticker-packs"), { qty: 50 }).total)}</span></div>
            <div class="summary-row"><span>Shipping</span><span>Free</span></div>
            <div class="summary-row total"><span>Total</span><span>${money(
              quote(getProduct("die-cut-stickers"), { sizeKey: "3x3", qty: 500 }).total +
                quote(getProduct("roll-labels"), { sizeKey: "3x3l", qty: 500 }).total +
                quote(getProduct("sticker-packs"), { qty: 50 }).total
            )}</span></div>
            <p class="builder-note" style="color:var(--ink-soft)">One proof covers the set. Ask for the rollout quote at checkout notes.</p>
          </div>
        </div>
      </section>

      <section class="section-tight" id="tour" style="border-top:1px solid #e9e5f2; margin-top:2rem">
        <div class="section-head"><h2>FOR THE VAN AND THE TABLE</h2><div class="sh-side"><p>Merch that has to survive 34 cities, three seasons and a cargo hold.</p></div></div>
        <div class="cases">
          <div class="case"><span class="case-num">01</span><span class="tag">DJs</span><h3>Slap it on the case</h3><p>Holographic and glitter die cuts on flight cases, laptop lids and the back of the booth.</p><ul><li>+22% for foil</li><li>Dishwasher safe</li><li>10-piece test run</li></ul><img class="case-art" src="${art("adapter")}" alt="" /></div>
          <div class="case case-dark"><span class="case-num">02</span><span class="tag tag-pink">Producers</span><h3>Brand the studio</h3><p>Clear stickers with white ink look printed straight onto gear, glass and monitors.</p><ul><li>White ink option</li><li>Clean removal</li><li>Matte or gloss</li></ul><img class="case-art" src="${art("headphones")}" alt="" /></div>
          <div class="case"><span class="case-num">03</span><span class="tag tag-orange">Touring</span><h3>Ship to the venue</h3><p>We ship to the next city so the box is waiting when the bus pulls in.</p><ul><li>Free tracked shipping</li><li>Split shipments</li><li>Reorder in one click</li></ul><img class="case-art" src="${art("up-all-night")}" alt="" /></div>
          <div class="case" style="background:var(--acid)"><span class="case-num">04</span><span class="tag">Crews</span><h3>One design, every member</h3><p>Crew passes, patches and stickers. Send five names and we’ll print five backs.</p><ul><li>Variable data free</li><li>Kiss cut sheets</li><li>Wholesale at volume</li></ul><img class="case-art" src="${art("crew")}" alt="" /></div>
        </div>
      </section>
    </div>`,
  };
}

// ------------------------------------------------------------------ proofs
export function proofs() {
  return {
    title: "How proofs work — MAKEMERCH",
    description: "Every order gets a free human proof in about 4 hours. Here’s exactly what we check.",
    page: "proofs",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Proofs</span></nav>
      <div class="page-head">
        <span class="tag">Free · human · 4 hours</span>
        <h1 style="margin-top:.7rem">A PERSON CHECKS<br>YOUR FILE.</h1>
        <p>No automated proof mill. A print tech opens your artwork, checks it against the cut line, and emails you a proof before a single sheet goes on the press. Here’s the checklist.</p>
      </div>

      <div class="process" style="margin-bottom:2.5rem">
        <div class="step"><div class="step-n">01</div><h4>You order</h4><p>Checkout takes 60 seconds. Upload art or send it after — your order holds the slot.</p></div>
        <div class="step"><div class="step-n">02</div><h4>We inspect</h4><p>Bleed, cut line, resolution, color mode, white ink, spelling, safe area.</p></div>
        <div class="step"><div class="step-n">03</div><h4>You approve</h4><p>You get a PDF proof. Mark it up or approve. Two revisions included, free.</p></div>
        <div class="step"><div class="step-n">04</div><h4>It prints</h4><p>Four business days after approval, then free tracked shipping worldwide.</p></div>
      </div>

      <div class="two-col">
        <div class="prose">
          <h2 style="margin-top:0">WHAT WE CHECK, EVERY TIME</h2>
          <ul>
            <li><strong>Cut line.</strong> Is there a contour path, or do we need to build one? Is it offset from the art?</li>
            <li><strong>Bleed.</strong> At least 1/8" past the cut on all sides, or we add it and show you how.</li>
            <li><strong>Resolution.</strong> 300 DPI at print size. Below that, we tell you before it looks soft.</li>
            <li><strong>Color.</strong> CMYK conversion, spot color notes, and whether that neon will actually hold on vinyl.</li>
            <li><strong>White ink.</strong> For clear stock, we check whether you need a backing layer and where.</li>
            <li><strong>Type.</strong> Spelling, font substitution and anything thinner than a hairline at print size.</li>
            <li><strong>Safe area.</strong> Nothing important within 1/8" of the cut, so it doesn’t get clipped.</li>
          </ul>
          <h3>FILE TYPES</h3>
          <p>Vector: AI, EPS, PDF, SVG with fonts outlined. Raster: PNG or TIFF at 300 DPI with a transparent background. If you only have a JPEG, send it and we’ll tell you honestly whether it’ll hold.</p>
          <div class="callout">Send a link to your Dropbox or Drive folder in the order notes if the file is over 25 MB. We’ll pull it.</div>
        </div>
        <div>
          <div class="order-card">
            <h2>Proof SLA</h2>
            <div class="summary-row"><span>Standard</span><span>~4 hours</span></div>
            <div class="summary-row"><span>Crew Pass</span><span>~2 hours</span></div>
            <div class="summary-row"><span>Revisions</span><span>Free, 2 included</span></div>
            <div class="summary-row"><span>Rush production</span><span>Ask — often possible</span></div>
            <div class="summary-row"><span>Reprint if we’re wrong</span><span>Free</span></div>
          </div>
          <div class="order-card" style="margin-top:1rem; background:var(--ink); color:var(--paper-2)">
            <h2 style="color:var(--acid)">The one rule</h2>
            <p style="font-size:.88rem; color:rgba(247,240,222,.8)">Nothing prints until you approve the proof. Not a rush order, not a reprint, not a favor. If you don’t approve it, your order waits.</p>
          </div>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ help
export function help() {
  return {
    title: "Help center — MAKEMERCH",
    description: "Shipping, files, reprints, terms and answers about custom sticker orders.",
    page: "help",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Help</span></nav>
      <div class="page-head"><h1>HELP CENTER</h1><p>Straight answers. If yours isn’t here, email <a href="mailto:crew@makemerch.ca" style="text-decoration:underline">crew@makemerch.ca</a> — a human answers in about an hour on business days.</p></div>
      <div class="faq-grid" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <p class="kicker">FAQ</p>
          <h2 class="display" style="font-size:clamp(1.9rem,4vw,2.8rem); margin:.7rem 0 1rem">EVERYTHING WE GET ASKED</h2>
          <div class="callout">Fastest answer: <strong>free proofs in 4 hours</strong>, <strong>10-piece minimum</strong>, <strong>free worldwide shipping</strong>, <strong>4-day production</strong> after approval.</div>
          <div style="margin-top:1.2rem"><a class="btn btn-paper" href="/track">Track an order</a></div>
        </div>
        <div>
          ${faq(FAQ_DATA, "help-faq")}
        </div>
      </div>

      <section class="section-tight" id="shipping" style="border-top:1px solid #e9e5f2">
        <div class="two-col">
          <div class="prose">
            <h2 style="margin-top:0">SHIPPING</h2>
            <p>Free tracked shipping worldwide on every order, no minimum spend. Production is four business days after you approve the proof. US orders usually land 2–3 days after shipping; international 5–12 days depending on customs.</p>
            <p>We ship from the US. Duties and VAT are the customer’s responsibility on international orders; we declare accurately and mark packages as printed goods.</p>
            <h3>RUSH</h3>
            <p>Need it faster? Note the date in the order notes or email the crew. Rush production is often possible for a fee and always confirmed before we charge it.</p>
          </div>
          <div class="prose" id="returns">
            <h2 style="margin-top:0">REPRINTS & RETURNS</h2>
            <p>Custom print isn’t returnable in the usual sense — it’s made for you. So we handle it this way:</p>
            <ul>
              <li><strong>Our mistake</strong> (print, cut, color outside tolerance, wrong quantity): free reprint and free shipping. Send a photo within 30 days.</li>
              <li><strong>Artwork mistake</strong> (typo, low resolution, wrong file): reprint at cost, and we tell you exactly what to fix.</li>
              <li><strong>Damaged in transit</strong>: photo of the box and the goods, free replacement.</li>
              <li><strong>Samples and stock packs</strong>: returnable unused within 14 days.</li>
            </ul>
            <h3 id="terms">TERMS</h3>
            <p>You confirm you own or have rights to the artwork you upload. We keep your files and proof on record so reorders skip setup. Prices are USD and exclude duties outside the US. Nothing prints before proof approval — that approval is the acceptance of the job.</p>
            <h3 id="privacy">PRIVACY</h3>
            <p>We store your name, email, shipping address and order history to fulfil orders. Card details never touch our server — Square handles them; PayPal handles PayPal payments. We don’t sell your data. Unsubscribe from the list any time.</p>
          </div>
        </div>
      </section>

      <section class="section-tight" id="reviews" style="border-top:1px solid #e9e5f2">
        <div class="section-head"><h2>REVIEWS</h2><div class="sh-side">${stars(4.9)}<p>4.9 / 5 from 91,902 orders. 97% would order again.</p></div></div>
        <div class="rgrid">${REVIEW_DATA.map(reviewCard).join("")}</div>
      </section>
    </div>`,
  };
}

// ------------------------------------------------------------------ track
export function track(order, error) {
  return {
    title: "Track an order — MAKEMERCH",
    description: "Look up a MAKEMERCH order by number.",
    page: "track",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Track</span></nav>
      <div class="page-head"><h1>TRACK AN ORDER</h1><p>Order numbers start with <strong>SZ-</strong> and are in your confirmation email. No account needed.</p></div>
      <form class="track-form" method="get" action="/track" style="margin-bottom:2rem">
        <input name="order" placeholder="SZ-20260101-AB12" value="${esc(order?.id || "")}" required />
        <button class="btn btn-primary" type="submit">Look it up</button>
      </form>
      ${error ? `<p class="promo-note err" style="color:var(--red); margin-bottom:1rem">${esc(error)}</p>` : ""}
      ${
        order
          ? `<div class="order-grid" style="padding-bottom:4rem">
              <div class="order-card">
                <h2>Order ${esc(order.id)}</h2>
                <div class="summary-row"><span>Placed</span><span>${esc(new Date(order.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }))}</span></div>
                <div class="summary-row"><span>Status</span><span>${esc(order.status || "pending")}</span></div>
                <div class="summary-row"><span>Items</span><span>${(order.items || []).length}</span></div>
                <div class="summary-row total"><span>Total</span><span>${money(order.total || 0)}</span></div>
                <div style="margin-top:1rem"><a class="link-arrow" href="/order/${esc(order.id)}">Open full order →</a></div>
              </div>
              <div class="order-card">
                <h2>Progress</h2>
                <div class="next-steps">
                  <div class="next-step"><span class="ns-n">1</span><div><strong>Proof</strong><span>${order.status === "paid" ? "In review by a print tech" : "Waiting on payment"}</span></div></div>
                  <div class="next-step"><span class="ns-n">2</span><div><strong>Approval</strong><span>You approve by email</span></div></div>
                  <div class="next-step"><span class="ns-n">3</span><div><strong>Press</strong><span>4 business days</span></div></div>
                  <div class="next-step"><span class="ns-n">4</span><div><strong>Ship</strong><span>Free, tracked worldwide</span></div></div>
                </div>
              </div>
            </div>`
          : ""
      }
    </div>`,
  };
}

// ------------------------------------------------------------------ samples
export function samples() {
  const p = getProduct("sample-pack");
  return {
    title: "Sample pack — MAKEMERCH",
    description: "Ten real stickers, $9 shipped, credited back on your first custom order.",
    page: "samples",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Samples</span></nav>
      <div class="two-col" style="padding-block:clamp(1.5rem,4vw,3rem)">
        <div>
          <span class="tag">$9 · credited back</span>
          <h1 class="display" style="font-size:clamp(2.6rem,7vw,4.6rem); margin:.8rem 0 1rem">FEEL THE VINYL<br>BEFORE YOU<br>PRESS 1,000.</h1>
          <p style="font-size:1rem; color:var(--ink-2); max-width:44ch">Ten production stickers from our archive — the same 3.2 mil vinyl, the same laminate, the same cut. Nine bucks shipped, and the nine comes off your first custom order. So it’s free if you come back.</p>
          <ul style="display:grid; gap:.5rem; margin:1.4rem 0; font-weight:600">
            <li>✶ 10 assorted 3" stickers, production quality</li>
            <li>✶ $9 shipped worldwide, ships next day</li>
            <li>✶ $9 credit code on your receipt</li>
            <li>✶ Limit 5 packs per order</li>
          </ul>
          <button class="btn btn-primary btn-lg" type="button" data-sample-add data-slug="sample-pack">Add sample pack — $9</button>
          <p class="builder-note" style="color:var(--ink-soft); margin-top:.7rem">No proof needed — it’s our art, not yours.</p>
        </div>
        <div style="position:relative">
          <div class="product-stage tilt" style="box-shadow:0 12px 28px -16px rgba(23, 18, 39, 0.3)">
            <img src="${art("peel")}" alt="Sample pack stickers" />
            <span class="stage-tag">Ships next day</span>
            <span class="stage-size">9 designs, 1 extra</span>
          </div>
          <div class="thumbs" style="margin-top:.8rem">
            ${["peel", "fresh", "badge", "crown"].map((g, i) => `<div class="thumb" aria-hidden="true" style="${i === 0 ? "background:var(--acid)" : ""}"><img src="${art(g)}" alt="" /></div>`).join("")}
          </div>
        </div>
      </div>
      <div class="section-tight" style="border-top:1px solid #e9e5f2; padding-bottom:3rem">
        <div class="section-head"><h2>WHAT’S IN THE PACK</h2><div class="sh-side"><p>Designs rotate with whatever’s on press. You get the real thing, not a swatch book.</p></div></div>
        <div class="pgrid">
          ${["peel", "boombox", "chain", "crown", "45-rpm", "boom-bap", "advisory", "fresh"].map((g, i) => `<div class="pcard" style="--tilt:${i % 4}deg"><div class="pcard-art"><img src="${art(g)}" alt="" /></div><div class="pcard-body"><h3>Archive design</h3><p>3" die cut · matte laminate · 3.2 mil vinyl</p><div class="pcard-foot"><span class="pcard-price">In the pack</span></div></div></div>`).join("")}
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ crew pass
export function crewPass() {
  return {
    title: "Crew Pass — MAKEMERCH",
    description: "$9 for 30 days of 20% off every run, priority proofs and a free color reprint.",
    page: "crew-pass",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Crew Pass</span></nav>
      <div class="page-head"><span class="tag">30 days · one-time</span><h1 style="margin-top:.7rem">THE CREW PASS</h1><p>Nine dollars. Twenty percent off every order for thirty days. Built for artists in the middle of a rollout who need five formats before the drop date.</p></div>
      <div class="two-col" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div class="prose">
          <h2 style="margin-top:0">WHAT YOU GET</h2>
          <ul>
            <li><strong>20% off every order</strong> for 30 days, unlimited, all formats.</li>
            <li><strong>Priority proofs</strong> — 2 hour target instead of 4.</li>
            <li><strong>Free color reprint</strong> on your first run if it misses the proof.</li>
            <li><strong>Rollout quoting</strong> — send the whole release, get one price.</li>
            <li><strong>Early access</strong> to monthly archive drops.</li>
          </ul>
          <h3>HOW IT WORKS</h3>
          <p>Buy the pass once. Your code is <strong>PRO20</strong> and it applies automatically at checkout for 30 days from purchase. It stacks with quantity breaks, not with other promo codes. The pass is a one-time charge, not a subscription — nothing renews.</p>
          <div class="callout">If you order more than $45 in a month, the pass has already paid for itself.</div>
        </div>
        <div class="order-card" style="box-shadow:0 12px 28px -16px rgba(23, 18, 39, 0.3)">
          <span class="tag">Crew pass</span>
          <div class="buy-total" style="margin:1rem 0 .3rem">$9.00</div>
          <p style="font-size:.8rem; color:var(--ink-soft); margin-bottom:1rem">One-time · 30 days · code PRO20</p>
          <ul class="buy-trust" style="border-top:1px solid #e9e5f2; padding-top:1rem; margin-bottom:1rem">
            <li>20% off unlimited orders</li>
            <li>Priority 2-hour proofs</li>
            <li>Free color reprint on run one</li>
            <li>Nothing auto-renews</li>
          </ul>
          <button class="btn btn-primary btn-block btn-lg" type="button" data-sample-add data-slug="crew-pass">Add the pass — $9</button>
          <p class="builder-note" style="color:var(--ink-soft); text-align:center">Applies at checkout as code PRO20.</p>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ contact
export function contact() {
  return {
    title: "Contact — MAKEMERCH",
    description: "Email the print crew.",
    page: "contact",
    body: `
    <div class="wrap">
      <nav class="crumbs"><a href="/">Home</a> <span>/</span> <span>Contact</span></nav>
      <div class="page-head"><h1>TALK TO THE CREW</h1><p>Real people, business days, about an hour to answer. No ticket numbers, no phone tree.</p></div>
      <div class="two-col" style="padding-bottom:clamp(2.5rem,5vw,4rem)">
        <div>
          <div class="order-card"><h2>Orders & proofs</h2><p style="font-size:.88rem; color:var(--ink-soft)">Proofs, reorders, file checks, shipping dates.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:orders@makemerch.ca">orders@makemerch.ca</a></p></div>
          <div class="order-card" style="margin-top:1rem"><h2>Labels, crews & wholesale</h2><p style="font-size:.88rem; color:var(--ink-soft)">Roll labels, rollout quotes, 5,000+ piece runs.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:crew@makemerch.ca">crew@makemerch.ca</a></p></div>
          <div class="order-card" style="margin-top:1rem"><h2>Art files</h2><p style="font-size:.88rem; color:var(--ink-soft)">Send a Drive or Dropbox link if the file is over 25 MB.</p><p style="margin-top:.5rem"><a class="link-arrow" href="mailto:art@makemerch.ca">art@makemerch.ca</a></p></div>
        </div>
        <div class="form-card">
          <h2>Send a message</h2>
          <p class="fc-sub">Goes to the same inbox. Include your order number if you have one.</p>
          <form data-contact-form>
            <div class="field"><label for="ct-name">Name</label><input id="ct-name" name="name" required /></div>
            <div class="field"><label for="ct-email">Email</label><input id="ct-email" name="email" type="email" required /></div>
            <div class="field"><label for="ct-msg">Message</label><textarea id="ct-msg" name="message" rows="5" required></textarea></div>
            <button class="btn btn-primary btn-block" type="submit">Send it</button>
            <p class="promo-note" data-contact-note role="status" style="margin-top:.6rem"></p>
          </form>
        </div>
      </div>
    </div>`,
  };
}

// ------------------------------------------------------------------ 404
export function notFound() {
  return {
    title: "Page not found — MAKEMERCH",
    description: "That page peeled off.",
    page: "404",
    body: `
    <div class="wrap" style="padding-block:clamp(3rem,8vw,6rem); text-align:center">
      <p class="kicker" style="justify-content:center">404</p>
      <h1 class="display" style="font-size:clamp(3rem,10vw,7rem); margin:1rem 0">THAT ONE<br>PEELED OFF.</h1>
      <p style="max-width:44ch; margin:0 auto 1.6rem; color:var(--ink-soft)">The page isn’t here. The stickers still are.</p>
      <div style="display:flex; gap:.8rem; justify-content:center; flex-wrap:wrap">
        <a class="btn btn-primary" href="/shop">Shop every format</a>
        <a class="btn btn-paper" href="/">Back home</a>
      </div>
    </div>`,
  };
}
// ------------------------------------------------------------------ design panel
// Starter font set. Adding a font = one @font-face in public/css/site.css plus
// one entry here. The admin never edits the preview CSS.
export const DESIGN_FONTS = [
  { family: "Anton", label: "Anton — bold display", category: "classic" },
  { family: "Archivo", label: "Archivo — sans", category: "classic" },
  { family: "Marker", label: "Permanent Marker — hand-drawn", category: "classic" },
  { family: "Bungee", label: "Bungee — chunky", category: "popculture" },
  { family: "Bungee Shade", label: "Bungee Shade — 3D", category: "popculture" },
  { family: "Monoton", label: "Monoton — neon line", category: "classic" },
  { family: "Rock Salt", label: "Rock Salt — splatter", category: "graffiti" },
  { family: "Caveat Brush", label: "Caveat — brush script", category: "classic" },
  { family: "Sedgwick", label: "Sedgwick — retro", category: "classic" },
  { family: "Sedgwick Display", label: "Sedgwick Display — display", category: "classic" },
  { family: "o8 Underground", label: "o8 Underground", category: "graffiti" },
  { family: "5 Cent", label: "5 Cent", category: "graffiti" },
  { family: "aaaiight!", label: "aaaiight!", category: "graffiti" },
  { family: "aaaiight! fat", label: "aaaiight! fat", category: "graffiti" },
  { family: "AQZ Crew", label: "AQZ Crew", category: "graffiti" },
  { family: "B-Boy", label: "B-Boy", category: "graffiti" },
  { family: "BeezWax", label: "BeezWax", category: "graffiti" },
  { family: "Billie Bob", label: "Billie Bob", category: "graffiti" },
  { family: "Billie Bold Hand", label: "Billie Bold Hand", category: "graffiti" },
  { family: "Bob Tag", label: "Bob Tag", category: "graffiti" },
  { family: "Brass Monkey", label: "Brass Monkey", category: "graffiti" },
  { family: "Brooklyn Kid", label: "Brooklyn Kid", category: "graffiti" },
  { family: "Can Control", label: "Can Control", category: "graffiti" },
  { family: "Cap Construct", label: "Cap Construct", category: "graffiti" },
  { family: "Captions", label: "Captions", category: "graffiti" },
  { family: "Distortia", label: "Distortia", category: "graffiti" },
  { family: "El&Font Block", label: "El&Font Block", category: "graffiti" },
  { family: "El&Font Bubble", label: "El&Font Bubble", category: "graffiti" },
  { family: "El&Font Tag", label: "El&Font Tag", category: "graffiti" },
  { family: "FRS Genuino", label: "FRS Genuino", category: "graffiti" },
  { family: "Graffonti 3d Drop", label: "Graffonti 3d Drop", category: "graffiti" },
  { family: "Graffonti Atomic Bomb", label: "Graffonti Atomic Bomb", category: "graffiti" },
  { family: "Graffonti Gradient Fill", label: "Graffonti Gradient Fill", category: "graffiti" },
  { family: "GraffPity", label: "GraffPity", category: "graffiti" },
  { family: "HomeBoy", label: "HomeBoy", category: "graffiti" },
  { family: "Illegal edding", label: "Illegal edding", category: "graffiti" },
  { family: "Kilroy Was Here", label: "Kilroy Was Here", category: "graffiti" },
  { family: "Krash!!", label: "Krash!!", category: "graffiti" },
  { family: "Magik Marker", label: "Magik Marker", category: "graffiti" },
  { family: "Marker Felt", label: "Marker Felt", category: "graffiti" },
  { family: "NoseGrind", label: "NoseGrind", category: "graffiti" },
  { family: "Ozone", label: "Ozone", category: "graffiti" },
  { family: "PaintCans", label: "PaintCans", category: "graffiti" },
  { family: "RapScript", label: "RapScript", category: "graffiti" },
  { family: "Rase Basic", label: "Rase Basic", category: "graffiti" },
  { family: "ReskaGraf", label: "ReskaGraf", category: "graffiti" },
  { family: "Sadoc Wild", label: "Sadoc Wild", category: "graffiti" },
  { family: "Scrawler 3rd", label: "Scrawler 3rd", category: "graffiti" },
  { family: "Searfont", label: "Searfont", category: "graffiti" },
  { family: "Slanger", label: "Slanger", category: "graffiti" },
  { family: "Sprayerz", label: "Sprayerz", category: "graffiti" },
  { family: "StencilFont Damage", label: "StencilFont Damage", category: "graffiti" },
  { family: "Subway", label: "Subway", category: "graffiti" },
  { family: "The Battle Continues", label: "The Battle Continues", category: "graffiti" },
  { family: "Throw Up", label: "Throw Up", category: "graffiti" },
  { family: "ToughGuy Stencil", label: "ToughGuy Stencil", category: "graffiti" },
  { family: "TR909", label: "TR909", category: "graffiti" },
  { family: "Whoa!", label: "Whoa!", category: "graffiti" },
  { family: "Wild Style", label: "Wild Style", category: "graffiti" },
  { family: "Writers 2", label: "Writers 2", category: "graffiti" },
  { family: "Writers 3", label: "Writers 3", category: "graffiti" },
  { family: "Writers Bold", label: "Writers Bold", category: "graffiti" },
  { family: "Writers Condensed", label: "Writers Condensed", category: "graffiti" },
  { family: "Writers Original", label: "Writers Original", category: "graffiti" },
  { family: "Stylin BRK", label: "Stylin BRK", category: "graffiti" },
  { family: "Next Ups Black", label: "Next Ups Black", category: "graffiti" },
  { family: "Aerosoldier Basic", label: "Aerosoldier Basic", category: "graffiti" },
  { family: "Aerosoldier Basic Symbol", label: "Aerosoldier Basic Symbol", category: "graffiti" },
  { family: "Aerosoldier Drip", label: "Aerosoldier Drip", category: "graffiti" },
  { family: "Aerosoldier Drip Symbol", label: "Aerosoldier Drip Symbol", category: "graffiti" },
  { family: "Aerosoldier Spray", label: "Aerosoldier Spray", category: "graffiti" },
  { family: "Aerosoldier Spray Symbol", label: "Aerosoldier Spray Symbol", category: "graffiti" },
  { family: "Aerosoldier Symbol", label: "Aerosoldier Symbol", category: "graffiti" },
  { family: "Most Wasted", label: "Most Wasted", category: "graffiti" },
  { family: "Grime Slime — Dripping", label: "Grime Slime — Dripping", category: "graffiti" },
  { family: "Jraot", label: "Jraot", category: "graffiti" },
  { family: "Jraot Extrude", label: "Jraot Extrude", category: "graffiti" },
  { family: "Jraot Hollow", label: "Jraot Hollow", category: "graffiti" },
  { family: "Jraot Outline", label: "Jraot Outline", category: "graffiti" },
  { family: "Don Graffiti", label: "Don Graffiti", category: "graffiti" },
  { family: "A Dripping Marker", label: "A Dripping Marker", category: "graffiti" },
  { family: "Muro SP", label: "Muro SP", category: "graffiti" },
  { family: "Spartical Graffiti Line", label: "Spartical Graffiti Line", category: "graffiti" },
  { family: "Decipher Symbols", label: "Decipher Symbols", category: "graffiti" },
  { family: "Docallisme On Street", label: "Docallisme On Street", category: "graffiti" },
  { family: "Fat Wandals Alt", label: "Fat Wandals Alt", category: "graffiti" },
  { family: "Fat Wandals Element", label: "Fat Wandals Element", category: "graffiti" },
  { family: "Throw-up Font", label: "Throw-up Font", category: "graffiti" },
  { family: "Another Danger - Demo", label: "Another Danger - Demo", category: "horror" },
  { family: "Another Danger Slanted - Demo", label: "Another Danger Slanted - Demo", category: "horror" },
  { family: "Blood Crow Condensed", label: "Blood Crow Condensed", category: "horror" },
  { family: "Blood Crow Condensed Italic", label: "Blood Crow Condensed Italic", category: "horror" },
  { family: "Blood Crow Expanded", label: "Blood Crow Expanded", category: "horror" },
  { family: "Blood Crow Expanded Italic", label: "Blood Crow Expanded Italic", category: "horror" },
  { family: "Blood Crow Italic", label: "Blood Crow Italic", category: "horror" },
  { family: "Blood Crow Leftalic", label: "Blood Crow Leftalic", category: "horror" },
  { family: "Blood Crow Shadow", label: "Blood Crow Shadow", category: "horror" },
  { family: "Blood Crow Shadow Condensed", label: "Blood Crow Shadow Condensed", category: "horror" },
  { family: "Blood Crow Shadow Condensed Italic", label: "Blood Crow Shadow Condensed Italic", category: "horror" },
  { family: "Blood Crow Shadow Italic", label: "Blood Crow Shadow Italic", category: "horror" },
  { family: "Bonechiller", label: "Bonechiller", category: "horror" },
  { family: "Crimson Horror One", label: "Crimson Horror One", category: "horror" },
  { family: "Crimson Horror Two", label: "Crimson Horror Two", category: "horror" },
  { family: "Crimson Horror Three", label: "Crimson Horror Three", category: "horror" },
  { family: "Friday13", label: "Friday13", category: "horror" },
  { family: "Friday13 Bonus NFI", label: "Friday13 Bonus NFI", category: "horror" },
  { family: "Friday13SH", label: "Friday13SH", category: "horror" },
  { family: "Ghastly Panic", label: "Ghastly Panic", category: "horror" },
  { family: "Help Me", label: "Help Me", category: "horror" },
  { family: "Horror Whisper One", label: "Horror Whisper One", category: "horror" },
  { family: "Horror Whisper Two", label: "Horror Whisper Two", category: "horror" },
  { family: "Horror Whisper Three", label: "Horror Whisper Three", category: "horror" },
  { family: "Horror Whisper Four", label: "Horror Whisper Four", category: "horror" },
  { family: "Modern Thrash Demo", label: "Modern Thrash Demo", category: "horror" },
  { family: "Modern Thrash Slant Demo", label: "Modern Thrash Slant Demo", category: "horror" },
  { family: "Nightcore Demo", label: "Nightcore Demo", category: "horror" },
  { family: "Nothing Inside Flat", label: "Nothing Inside Flat", category: "horror" },
  { family: "Sectar SP", label: "Sectar SP", category: "horror" },
  { family: "Sectar SP Back", label: "Sectar SP Back", category: "horror" },
  { family: "Shadow of the Deads", label: "Shadow of the Deads", category: "horror" },
  { family: "Shadow of the Deads Over", label: "Shadow of the Deads Over", category: "horror" },
  { family: "Shadow of the Deads Under", label: "Shadow of the Deads Under", category: "horror" },
  { family: "Swamp Witch", label: "Swamp Witch", category: "horror" },
  { family: "Bakso Sapi", label: "Bakso Sapi", category: "comic" },
  { family: "Barber Chop", label: "Barber Chop", category: "comic" },
  { family: "Cakecafe", label: "Cakecafe", category: "comic" },
  { family: "Mabook", label: "Mabook", category: "comic" },
  { family: "Amusement Park", label: "Amusement Park", category: "videogame" },
  { family: "Casino", label: "Casino", category: "videogame" },
  { family: "Chess Maya", label: "Chess Maya", category: "videogame" },
  { family: "Invaders from Space", label: "Invaders from Space", category: "videogame" },
  { family: "MarioBros", label: "MarioBros", category: "videogame" },
  { family: "MegaMan", label: "MegaMan", category: "videogame" },
  { family: "Simpledice", label: "Simpledice", category: "videogame" },
  { family: "Sonico", label: "Sonico", category: "videogame" },
  { family: "Video Games", label: "Video Games", category: "videogame" },
  { family: "Anime Attack On Titan Image", label: "Anime Attack On Titan Image", category: "popculture" },
  { family: "Aurebesh AF", label: "Aurebesh AF", category: "popculture" },
  { family: "Bat Fight", label: "Bat Fight", category: "popculture" },
  { family: "Cartoon 1994", label: "Cartoon 1994", category: "popculture" },
  { family: "Disney family 1", label: "Disney family 1", category: "popculture" },
  { family: "Dragon Ball", label: "Dragon Ball", category: "popculture" },
  { family: "Matrix Code NFI", label: "Matrix Code NFI", category: "popculture" },
  { family: "Mickey M TFB", label: "Mickey M TFB", category: "popculture" },
  { family: "Peanuts Gang Dings", label: "Peanuts Gang Dings", category: "popculture" },
  { family: "Robofan Symbol", label: "Robofan Symbol", category: "popculture" },
  { family: "Seven Arts", label: "Seven Arts", category: "popculture" },
  { family: "StarWars Kit", label: "StarWars Kit", category: "popculture" },
  { family: "T.V.", label: "T.V.", category: "popculture" },
  { family: "The Walking Dead", label: "The Walking Dead", category: "popculture" },
  { family: "Vintage Classics Disney", label: "Vintage Classics Disney", category: "popculture" },
  { family: "Crash test dummy", label: "Crash test dummy", category: "graffiti" },
  { family: "Cracked Bold", label: "Cracked Bold", category: "graffiti" },
  { family: "City Burn", label: "City Burn", category: "graffiti" },
  { family: "1 Punk", label: "1 Punk", category: "graffiti" },
  { family: "Hatch", label: "Hatch", category: "graffiti" },
  { family: "Broken 15", label: "Broken 15", category: "graffiti" },
  { family: "Due Date", label: "Due Date", category: "graffiti" },
  { family: "Vaseline Extra", label: "Vaseline Extra", category: "comic" },
  { family: "Komika Text", label: "Komika Text", category: "comic" },
  { family: "Komika Title", label: "Komika Title", category: "comic" },
  { family: "Ngaco", label: "Ngaco", category: "comic" },
  { family: "Next Sunday", label: "Next Sunday", category: "comic" },
  { family: "I hate Comic Sans", label: "I hate Comic Sans", category: "comic" },
  { family: "Les Flos", label: "Les Flos", category: "comic" },
  { family: "Asteroid Blaster", label: "Asteroid Blaster", category: "comic" },
  { family: "Comic Helvetic", label: "Comic Helvetic", category: "comic" },
  { family: "BD Cartoon Shout", label: "BD Cartoon Shout", category: "comic" },
  { family: "Super Comic", label: "Super Comic", category: "comic" },
  { family: "Fontzilla Comic", label: "Fontzilla Comic", category: "comic" },
];

export const DESIGN_COLORS = [
  { name: "Ink", hex: "#12100e" },
  { name: "Acid", hex: "#ffd23f" },
  { name: "Gold", hex: "#e9b23c" },
  { name: "Pink", hex: "#ff3e8f" },
  { name: "Cyan", hex: "#1fd1c7" },
  { name: "White", hex: "#f7f0de" },
];

function cssFontFamily(family) {
  return family.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}



// ---------------------------------------------------------------------- logo examples
// The MAKEMERCH logo is the example printed on every product "on display".
const EXAMPLE_SHAPES = {
  "hoodies": { svg: `<g fill="var(--ink)"><rect x="30" y="34" width="36" height="42" rx="8"/><rect x="16" y="40" width="13" height="24" rx="6" transform="rotate(16 22 52)"/><rect x="67" y="40" width="13" height="24" rx="6" transform="rotate(-16 73 52)"/><path d="M38 34 Q48 24 58 34 L58 28 Q48 21 38 28 Z"/></g>`, logo: { x: 48, y: 60, fs: 6, fill: "#ffffff" } },
  "crewnecks": { svg: `<g fill="var(--ink)"><rect x="32" y="34" width="32" height="42" rx="8"/><rect x="18" y="40" width="13" height="24" rx="6" transform="rotate(16 24 52)"/><rect x="65" y="40" width="13" height="24" rx="6" transform="rotate(-16 72 52)"/><path d="M40 34 Q48 26 56 34 L56 31 Q48 24 40 31 Z" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 60, fs: 6, fill: "#ffffff" } },
  "tour-tees": { svg: `<g fill="var(--ink)"><path d="M34 30 L27 37 L33 48 L35 46 L35 80 L61 80 L61 46 L63 48 L69 37 L62 30 Q48 24 34 30 Z"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "mugs": { svg: `<g fill="var(--ink)"><rect x="28" y="36" width="32" height="38" rx="6"/><path d="M58 42 Q74 42 74 56 Q74 66 58 66" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/></g>`, logo: { x: 44, y: 62, fs: 5, fill: "#ffffff" } },
  "posters": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3"><rect x="28" y="18" width="40" height="58" rx="4"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "caps": { svg: `<g fill="var(--ink)"><path d="M24 54 Q24 32 48 32 Q72 32 72 54 Z"/><rect x="22" y="52" width="52" height="6" rx="3"/></g>`, logo: { x: 48, y: 48, fs: 6, fill: "#ffffff" } },
  "beanies": { svg: `<g fill="var(--ink)"><path d="M28 50 Q28 30 48 30 Q68 30 68 50 Z"/><rect x="26" y="48" width="44" height="10" rx="5"/></g>`, logo: { x: 48, y: 46, fs: 6, fill: "#ffffff" } },
  "phone-cases": { svg: `<g fill="var(--ink)"><rect x="35" y="22" width="26" height="54" rx="8"/></g>`, logo: { x: 48, y: 54, fs: 4.5, fill: "#ffffff" } },
  "enamel-pins": { svg: `<g fill="var(--ink)"><circle cx="48" cy="52" r="22"/><circle cx="48" cy="52" r="14" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 56, fs: 4.5, fill: "var(--ink)" } },
  "keychains": { svg: `<g fill="var(--ink)"><circle cx="48" cy="60" r="16"/><rect x="44" y="26" width="8" height="14" rx="4"/></g>`, logo: { x: 48, y: 64, fs: 4.5, fill: "#ffffff" } },
  "sticker-packs": { svg: `<g fill="var(--ink)"><rect x="28" y="32" width="40" height="40" rx="6"/><rect x="34" y="32" width="28" height="9" rx="3" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "die-cut-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "holographic-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "square-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="26" y="26" width="44" height="44" rx="8"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "var(--ink)" } },
  "sample-pack": { svg: `<g fill="var(--ink)"><rect x="28" y="34" width="40" height="36" rx="6"/><path d="M34 34 L62 34 L62 42 L34 42 Z" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 62, fs: 6, fill: "#ffffff" } },
  "crew-pass": { svg: `<g fill="var(--ink)"><rect x="24" y="30" width="48" height="30" rx="6"/><rect x="28" y="38" width="18" height="14" rx="3" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "#ffffff" } },
  "roll-labels": { svg: `<g fill="var(--ink)"><rect x="22" y="28" width="52" height="40" rx="6"/><rect x="36" y="14" width="24" height="14" rx="3"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "#ffffff" } },
  "magnets": { svg: `<g fill="var(--ink)"><rect x="30" y="36" width="36" height="28" rx="6"/><rect x="34" y="24" width="28" height="10" rx="3"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "#ffffff" } },
  "buttons": { svg: `<g fill="var(--ink)"><circle cx="48" cy="50" r="22"/><circle cx="40" cy="50" r="4" fill="var(--paper-2)"/><circle cx="56" cy="50" r="4" fill="var(--paper-2)"/></g>`, logo: { x: 48, y: 58, fs: 5, fill: "#ffffff" } },
  "bumper-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="30" y="32" width="36" height="36" rx="9"/></g>`, logo: { x: 48, y: 56, fs: 6, fill: "var(--ink)" } },
  "circle-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "sticker-sheets": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><rect x="24" y="28" width="48" height="44" rx="8"/></g>`, logo: { x: 48, y: 58, fs: 6, fill: "var(--ink)" } },
  "glitter-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
  "clear-stickers": { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } },
};

// One example per product on display, with the MAKEMERCH logo printed as the design.
function logoExample(p) {
  const entry = EXAMPLE_SHAPES[p.slug] || { svg: `<g fill="var(--paper-2)" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"><circle cx="48" cy="50" r="24"/></g>`, logo: { x: 48, y: 54, fs: 6, fill: "var(--ink)" } };
  const { logo } = entry;
  return `<svg viewBox="0 0 96 96" class="ex-svg" aria-hidden="true" focusable="false">
    <rect x="4" y="4" width="88" height="88" rx="14" fill="var(--paper-2)" stroke="#e9e5f2" stroke-width="1"/>
    ${entry.svg}
    <text x="${logo.x}" y="${logo.y}" text-anchor="middle" class="ex-logo" font-size="${logo.fs}" fill="${logo.fill}">MAKEMERCH</text>
  </svg>`;
}

export function examplesSection(featured) {
  return `<section class="examples" id="examples">
    <div class="wrap">
      <div class="examples-links"><a class="link-arrow" href="/design">Design your run →</a><a class="link-arrow" href="/shop">See every format →</a></div>
      <div class="ex-grid">
        ${featured.map((p) => `<a class="excard" href="/shop/${esc(p.slug)}">
          <span class="excard-media">${MOCKUPS[p.slug] ? `<img class="ex-image" src="${MOCKUPS[p.slug]}" alt="${esc(p.name)} with MAKEMERCH logo" loading="lazy">` : logoExample(p)}</span>
          <span class="excard-body">
            <h3>${esc(p.name)}</h3>
            <span class="excard-price">${esc(p.from)}</span>
          </span>
        </a>`).join("")}
      </div>
    </div>
  </section>`;
}

export function designPanel(slug, opts = {}) {
  const simple = !!opts.simple;
  return `
    <div class="opt-group" data-design-panel>
      <div class="opt-label"><h3>${simple ? "Your design" : "4. Your design"}</h3><span class="opt-help" title="Every sticker in this run prints with this text, font and color. An optional logo/image can sit above it.">Text, font & color</span></div>
      <div class="design-panel"${simple ? ' data-home="true"' : ''}>
        <div class="design-preview">
          <div class="design-circle" data-design-circle style="--design-ink:#12100e">
            <span class="design-text" data-design-text-preview style="font-family:'Anton',sans-serif">YOUR TEXT</span>
            <span class="design-img-wrap" data-design-image-wrap hidden><img class="design-img" data-design-image-preview alt="" /></span>
          </div>
        </div>
        <div class="design-field">
          <label for="design-text">Text</label>
          <input type="text" id="design-text" data-design-text maxlength="30" placeholder="YOUR TEXT" value="${simple ? "MAKEMERCH" : "MAKEMERCH"}" />
        </div>
        <div class="design-row">
          <div class="design-field">
            <label for="design-font">Font <span class="design-count" data-design-font-count>${DESIGN_FONTS.length}</span></label>
            <input type="search" id="design-font-search" data-design-font-search placeholder="Search fonts…" autocomplete="off" />
            <select id="design-font" data-design-font>
              ${(() => {
                const groups = new Map();
                for (const f of DESIGN_FONTS) {
                  if (!groups.has(f.category)) groups.set(f.category, []);
                  groups.get(f.category).push(f);
                }
                return [...groups.entries()].map(([cat, fonts]) => {
                  const nice = cat.charAt(0).toUpperCase() + cat.slice(1);
                  const opts = fonts.map((f, i) => `<option value="${esc(f.family)}"${f === DESIGN_FONTS[0] ? " selected" : ""} style="font-family:'${cssFontFamily(f.family)}'">${esc(f.label)}</option>`).join("");
                  return `<optgroup label="${nice} · ${fonts.length}">${opts}</optgroup>`;
                }).join("");
              })()}
            </select>
          </div>
          ${simple ? "" : `
          <div class="design-field">
            <label>Color</label>
            <div class="design-colors" data-design-colors>
              ${DESIGN_COLORS.map((c, i) => `<button type="button" class="design-color" data-color="${c.hex}" style="--sw:${c.hex}" aria-label="${esc(c.name)}" aria-pressed="${i === 0}"></button>`).join("")}
            </div>
          </div>`}
        </div>
        ${simple ? "" : `
        <div class="design-field">
          <label for="design-image">Logo or image (optional)</label>
          <input type="file" id="design-image" data-design-image accept="image/png,image/jpeg,image/webp,image/svg+xml" />
          <span class="design-note">PNG or SVG under 1.5 MB. Leave empty to print text only.</span>
        </div>`}
      </div>
    </div>
  `;
}
