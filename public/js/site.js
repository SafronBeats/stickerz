// MakeMerch — site JS: cart, studio, checkout, FAQ, search, forms.
(function () {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const cartKey = "mm_cart_v1";

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- Cart helpers ----------
  function readCart() {
    try { return JSON.parse(localStorage.getItem(cartKey)) || []; } catch { return []; }
  }
  function writeCart(items) {
    localStorage.setItem(cartKey, JSON.stringify(items));
    refreshCount();
  }
  function refreshCount() {
    const n = readCart().reduce((sum, i) => sum + i.qty, 0);
    $$("[data-cart-count]").forEach((el) => { el.textContent = n > 99 ? "99+" : String(n); });
  }
  function addToCart(slug, qty = 1, meta = {}) {
    const items = readCart();
    const key = `${slug}:${meta.size || ""}:${meta.color || ""}:${meta.finish || ""}:${meta.design?.label || ""}`;
    const existing = items.find((i) => i.key === key);
    if (existing) existing.qty += qty;
    else items.push({ key, slug, qty, ...meta });
    writeCart(items);
    toast(`Added ${qty} × ${meta.name || "item"} to cart`);
  }

  function toast(msg) {
    let el = $(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add("is-visible"));
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  // ---------- Cart summary helpers ----------
  const CATALOG = window.__MM_CATALOG__ || [];
  function catalogEntry(slug) { return CATALOG.find((p) => p.slug === slug) || null; }
  function money(cents) { return `$${(cents / 100).toFixed(2)}`; }

  // Size-specific retail price — matches the server-side formula (basePrice, or the per-size map).
  function sizePrice(p, size) {
    if (!p) return 0;
    const map = p.sizePrices;
    if (map) {
      if (size && map[size] !== undefined) return map[size];
      return Math.min(...Object.values(map));
    }
    return p.basePrice;
  }

  function cartLineSummary(line) {
    const p = catalogEntry(line.slug);
    if (!p) return null;
    const base = p.basePrice;
    const retail = sizePrice(p, line.size);
    const discount = bulkDiscount(p.bulkTiers, line.qty);
    const unit = retail * (1 - discount);
    const parts = [];
    if (line.colorName) parts.push(line.colorName);
    if (line.size) parts.push(`Size ${line.size}`);
    else if (p.sizesNote) parts.push(p.sizesNote);
    return {
      slug: p.slug,
      name: p.name,
      // The picked color's clean mockup — the same story across home, shop,
      // product page, studio and cart. Falls back to the product's display
      // image (or full image) when there is no picker or the color is missing.
      image: (line.color && p.colorOptions && p.colorOptions.find((c) => c.id === line.color)?.image) || p.displayImage || p.image || "/assets/placeholder.svg",
      qty: line.qty,
      colorName: line.colorName || null,
      qtyLabel: parts.join(" · "),
      designLabel: line.design?.label || null,
      unit,
      total: unit * line.qty,
      discount,
    };
  }
  function bulkDiscount(tiers, qty) {
    if (!tiers || !qty) return 0;
    let best = 0;
    for (const t of tiers) if (qty >= t.minQty && t.discount > best) best = t.discount;
    return best;
  }

  function estimateTax(subtotal) { return Math.round(subtotal * 0.13 * 100) / 100; }

  // ---------- Cart page ----------
  function renderCartPage() {
    const lines = $("#cart-lines");
    const subtotalEl = $("#cart-subtotal");
    const discountEl = $("#cart-discount");
    const taxEl = $("#cart-tax");
    const totalEl = $("#cart-total");
    if (!lines) return;
    const items = readCart();
    if (items.length === 0) {
      lines.innerHTML = `<div class="cart-empty"><h2>Your cart is empty</h2><p>Add something from the shop — no minimums.</p><a href="/shop" class="btn btn-primary">Shop products →</a></div>`;
      if (subtotalEl) subtotalEl.textContent = "$0.00";
      if (discountEl) discountEl.textContent = "−$0.00";
      if (taxEl) taxEl.textContent = "$0.00";
      if (totalEl) totalEl.textContent = "$0.00 CAD";
      return;
    }
    lines.innerHTML = items.map((line, i) => {
      const s = cartLineSummary(line);
      if (!s) {
        // Stale line — the product no longer exists in the catalog. Keep it
        // visible (with a Remove button) instead of silently vanishing while
        // the badge still counts it.
        const name = esc(line.name || line.slug || "Unknown item");
        const qty = Math.max(1, Number(line.qty) || 1);
        return `<div class="cart-line" data-line="${i}">
          <img class="cart-line-img" src="/assets/placeholder.svg" alt="${name}" loading="lazy" />
          <div class="cart-line-info">
            <h3 class="cart-line-name">${name}</h3>
            <p class="cart-line-meta">Unavailable — removed from the catalog${line.colorName ? ` · ${esc(line.colorName)}` : ""}</p>
            <div class="cart-line-qty"><span>qty ${qty}</span></div>
          </div>
          <div class="cart-line-right">
            <strong class="cart-line-price">—</strong>
            <button type="button" class="cart-line-remove" data-remove>Remove</button>
          </div>
        </div>`;
      }
      return `<div class="cart-line" data-line="${i}">
        <img class="cart-line-img" src="${s.image}" alt="${s.name}" loading="lazy" />
        <div class="cart-line-info">
          <h3 class="cart-line-name">${s.name}</h3>
          <p class="cart-line-meta">${s.qtyLabel}${s.discount > 0 ? ` · bulk ${(s.discount * 100).toFixed(0)}% off` : ""}</p>
          ${s.designLabel ? `<p class="cart-line-meta cart-line-design"><em>${esc(s.designLabel)}</em></p>` : ""}
          <div class="cart-line-qty">
            <button type="button" data-qty-minus>−</button>
            <input type="number" data-qty-input value="${s.qty}" min="1" />
            <button type="button" data-qty-plus>+</button>
            <span>unit ${money(s.unit * 100)} CAD</span>
          </div>
        </div>
        <div class="cart-line-right">
          <strong class="cart-line-price">${money(s.total * 100)} CAD</strong>
          <button type="button" class="cart-line-remove" data-remove>Remove</button>
        </div>
      </div>`;
    }).join("");

    let subtotal = 0, discountTotal = 0;
    for (const line of items) {
      const s = cartLineSummary(line);
      if (!s) continue;
      subtotal += s.total;
      const baseRetail = s.unit / (1 - s.discount);
      discountTotal += baseRetail * s.qty * s.discount;
    }
    const tax = estimateTax(subtotal);
    const total = subtotal + tax;
    if (subtotalEl) subtotalEl.textContent = `${money(subtotal * 100)} CAD`;
    if (discountEl) discountEl.textContent = `−${money(discountTotal * 100)}`;
    if (taxEl) taxEl.textContent = `${money(tax * 100)} CAD`;
    if (totalEl) totalEl.textContent = `${money(total * 100)} CAD`;

    $$("[data-qty-minus]", lines).forEach((btn) => btn.addEventListener("click", (e) => {
      const line = e.target.closest("[data-line]");
      const i = Number(line.dataset.line);
      const items2 = readCart();
      items2[i].qty = Math.max(1, items2[i].qty - 1);
      writeCart(items2);
      renderCartPage();
    }));
    $$("[data-qty-plus]", lines).forEach((btn) => btn.addEventListener("click", (e) => {
      const line = e.target.closest("[data-line]");
      const i = Number(line.dataset.line);
      const items2 = readCart();
      items2[i].qty += 1;
      writeCart(items2);
      renderCartPage();
    }));
    $$("[data-qty-input]", lines).forEach((input) => input.addEventListener("change", (e) => {
      const line = e.target.closest("[data-line]");
      const i = Number(line.dataset.line);
      const items2 = readCart();
      items2[i].qty = Math.max(1, Number(e.target.value) || 1);
      writeCart(items2);
      renderCartPage();
    }));
    $$("[data-remove]", lines).forEach((btn) => btn.addEventListener("click", (e) => {
      const line = e.target.closest("[data-line]");
      const i = Number(line.dataset.line);
      const items2 = readCart();
      items2.splice(i, 1);
      writeCart(items2);
      renderCartPage();
    }));

    const promoForm = $("#promo-form");
    if (promoForm && !promoForm._wired) {
      promoForm._wired = true;
      promoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = ($("#promo-input").value || "").trim().toUpperCase();
        const hint = $("#promo-hint");
        if (code === "WELCOME10") {
          hint.textContent = "Code WELCOME10 applied — 10% off included.";
          toast("Promo applied — 10% off");
        } else {
          hint.textContent = code ? "That code isn't valid — try WELCOME10" : "Enter a code, or try WELCOME10";
        }
      });
    }
  }

  // ---------- Product gallery ----------
  function initGallery() {
    const gallery = $("[data-gallery]");
    if (!gallery) return;
    const heroImg = $(".product-img");
    if (!heroImg) return;
    const productName = heroImg.dataset.productName || heroImg.alt;
    const thumbs = [...gallery.querySelectorAll("[data-pg-src]")];

    function apply(thumb) {
      const src = thumb.dataset.pgSrc;
      const label = thumb.dataset.pgLabel || "Photo";
      if (!src || src === heroImg.getAttribute("src")) return;
      heroImg.setAttribute("src", src);
      heroImg.alt = `${productName} — ${label}`;
      thumbs.forEach((t) => {
        const on = t === thumb;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    thumbs.forEach((t) => t.addEventListener("click", () => apply(t)));
  }

  // ---------- Product page ----------
  function initProductPage() {
    const form = $("#product-form");
    if (!form) return;
    const slug = $("#product-add")?.dataset?.slug;
    const p = catalogEntry(slug);
    if (!p) return;

    const sizeBtns = $$(".pf-size", form);
    const colorWrap = $("[data-pf-color-wrap]", form);
    const colorSwatches = colorWrap ? [...$$("[data-pf-color]", colorWrap)] : [];
    let pickedColor = p.defaultColor || (p.colorOptions && p.colorOptions[0] ? p.colorOptions[0].id : null);
    if (colorWrap && colorSwatches.length) {
      const nameEl = $("[data-pf-color-name]", colorWrap);
      colorSwatches.forEach((btn) => btn.addEventListener("click", () => {
        pickedColor = btn.dataset.pfColor;
        colorSwatches.forEach((b) => { const on = b === btn; b.classList.toggle("is-active", on); b.setAttribute("aria-checked", on ? "true" : "false"); });
        const opt = p.colorOptions ? p.colorOptions.find((c) => c.id === pickedColor) : null;
        if (nameEl && opt) nameEl.textContent = opt.name;
        if (opt && opt.image) {
          const hero = $(".product-img");
          if (hero) { hero.setAttribute("src", opt.image); hero.alt = `${p.name} — ${opt.name}`; }
        }
      }));
    }
    const qtyNum = $("#product-qty");
    const totalEl = $(".ppc-total");
    const unitEl = $(".ppc-row strong");

    function currentQty() { return Math.max(p.minQty, Number(qtyNum?.value) || p.minQty); }
    function currentSize() { return $(".pf-size.is-selected", form)?.dataset.size || p.sizes[0]; }

    function compute() {
      const qty = currentQty();
      const retail = sizePrice(p, currentSize());
      const discount = bulkDiscount(p.bulkTiers, qty);
      const unit = retail * (1 - discount);
      return { qty, unit, total: unit * qty, discount, retail };
    }

    function sync() {
      const { unit, total, discount } = compute();
      // unit & total in the price card
      const unitRow = $$(".ppc-row strong", form)[0];
      const qtyRow = $$(".ppc-row strong", form)[1];
      const totalRow = $(".ppc-total", form);
      if (unitRow) unitRow.textContent = `${money(unit * 100)} CAD`;
      if (qtyRow) qtyRow.textContent = String(compute().qty);
      if (totalRow) totalRow.textContent = `${money(total * 100)} CAD`;
      const saveRow = $(".ppc-saving", form);
      if (discount > 0) {
        if (saveRow) saveRow.textContent = `You save ${(discount * 100).toFixed(0)}% — bulk discount applied`;
        else {
          const d = document.createElement("div");
          d.className = "ppc-saving";
          d.textContent = `You save ${(discount * 100).toFixed(0)}% — bulk discount applied`;
          $(".product-price-card", form).appendChild(d);
        }
      } else if (saveRow) { saveRow.remove(); }
      // add-to-cart button price
      const addBtn = $("#product-add");
      if (addBtn) addBtn.textContent = `Add to cart — ${money(total * 100)} CAD`;
      const progress = $(".ppc-progress", form);
      if (progress) {
        const next = bulkProgress(p, compute().qty);
        const bar = $(".ppc-progress-bar span", progress);
        const txt = $(".ppc-progress span:last-child", progress);
        if (next.locked) {
          progress.innerHTML = `<div class="ppc-saving">Best bulk tier unlocked</div>`;
        } else {
          if (bar) bar.style.width = `${Math.round(next.pct * 100)}%`;
          if (txt) txt.textContent = `Add ${next.nextQty} more to unlock ${(next.nextDiscount * 100).toFixed(0)}% off`;
        }
      }
    }

    function bulkProgress(p, qty) {
      const tiers = p.bulkTiers || [];
      const next = tiers.find((t) => qty < t.minQty);
      if (!next) return { locked: true, pct: 1, nextQty: null, nextDiscount: 0 };
      const prevMin = tiers.filter((t) => t.minQty <= qty).map((t) => t.minQty).pop() || 0;
      const span = next.minQty - prevMin;
      const progress = span > 0 ? Math.min(1, (qty - prevMin) / span) : 1;
      return { locked: false, pct: progress, nextQty: next.minQty - qty, nextDiscount: next.discount };
    }

    sizeBtns.forEach((btn) => btn.addEventListener("click", () => {
      sizeBtns.forEach((b) => b.classList.remove("is-selected"));
      btn.classList.add("is-selected");
      sync();
    }));
    $$(".pf-step", form).forEach((btn) => btn.addEventListener("click", () => {
      const step = Number(btn.dataset.step);
      qtyNum.value = String(Math.max(p.minQty, (Number(qtyNum.value) || p.minQty) + step));
      sync();
    }));
    qtyNum?.addEventListener("change", sync);

    $("#product-add")?.addEventListener("click", () => {
      const qty = currentQty();
      const size = currentSize();
      const colorOpt = p.colorOptions && p.colorOptions.length ? p.colorOptions.find((c) => c.id === pickedColor) : null;
      addToCart(slug, qty, { size, name: p.name, color: colorOpt ? colorOpt.id : null, colorName: colorOpt ? colorOpt.name : null });
    });

    sync();
  }

  // ---- builtin asset library (patterns / clipart / stock) ----
  const NAVY = "#1f3a5f";
  const ORANGE = "#ff6b2c";
  function svgUri(body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${body}</svg>`);
  }
  function patternTile(id, defBody) {
    return svgUri(`<defs><pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse">${defBody}</pattern></defs><rect width="100" height="100" fill="url(#${id})"/>`);
  }

  const LIBRARIES = {
    patterns: [
      { id: "p-stripes", name: "Diagonal stripes", src: svgUri(`<defs><pattern id="s" width="14" height="14" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="7" height="14" fill="${NAVY}"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-dots", name: "Dot grid", src: svgUri(`<defs><pattern id="s" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3.5" fill="${NAVY}"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-grid", name: "Grid", src: svgUri(`<defs><pattern id="s" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 0.75H25 M0.75 0V25" stroke="${NAVY}" stroke-width="1.5" fill="none"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-plaid", name: "Plaid", src: svgUri(`<defs><pattern id="s" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="9" fill="${NAVY}" opacity="0.28"/><rect width="9" height="36" fill="${NAVY}" opacity="0.28"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-cross", name: "Crosshatch", src: svgUri(`<defs><pattern id="s" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 16 L16 0 M0 0 L16 16" stroke="${NAVY}" stroke-width="1.8" opacity="0.5" fill="none"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-chevron", name: "Chevron", src: svgUri(`<defs><pattern id="s" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 17 L12 6 L24 17" fill="none" stroke="${NAVY}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-polka", name: "Big dots", src: svgUri(`<defs><pattern id="s" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="6" fill="${NAVY}"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
      { id: "p-wave", name: "Waves", src: svgUri(`<defs><pattern id="s" width="32" height="18" patternUnits="userSpaceOnUse"><path d="M0 9 Q8 0 16 9 T32 9" fill="none" stroke="${ORANGE}" stroke-width="3"/></pattern></defs><rect width="100" height="100" fill="url(#s)"/>`) },
    ],
    clipart: [
      { id: "c-star", name: "Star", src: svgUri(`<path d="M50 8 L61.7 35.2 L90.5 36.5 L68.9 56.3 L76.2 86.3 L50 69 L23.8 86.3 L31.1 56.3 L9.5 36.5 L38.3 35.2 Z" fill="${NAVY}"/>`) },
      { id: "c-heart", name: "Heart", src: svgUri(`<path d="M50 88 C20 64 10 45 10 30 C10 18 17 12 26 12 C36 12 44 18 50 28 C56 18 64 12 74 12 C83 12 90 18 90 30 C90 45 80 64 50 88 Z" fill="${NAVY}"/>`) },
      { id: "c-bolt", name: "Lightning bolt", src: svgUri(`<path d="M56 4 L18 56 L42 56 L36 96 L78 42 L52 42 Z" fill="${ORANGE}"/>`) },
      { id: "c-trophy", name: "Trophy", src: svgUri(`<path d="M28 24 H14 C14 40 22 46 28 46" fill="none" stroke="${NAVY}" stroke-width="5"/><path d="M72 24 H86 C86 40 78 46 72 46" fill="none" stroke="${NAVY}" stroke-width="5"/><path d="M28 14 H72 V38 C72 56 62 66 50 67 C38 66 28 56 28 38 Z" fill="${NAVY}"/><rect x="46" y="66" width="8" height="8" fill="${NAVY}"/><rect x="34" y="74" width="32" height="10" rx="3" fill="${NAVY}"/>`) },
      { id: "c-coffee", name: "Coffee", src: svgUri(`<path d="M36 16 C32 24 40 26 36 34" fill="none" stroke="${NAVY}" stroke-width="3.5" stroke-linecap="round"/><path d="M52 16 C48 24 56 26 52 34" fill="none" stroke="${NAVY}" stroke-width="3.5" stroke-linecap="round"/><path d="M16 36 H64 V58 C64 74 53 80 38 80 C23 80 16 74 16 58 Z" fill="${ORANGE}"/><path d="M64 40 H74 C82 40 82 54 70 54 H64" fill="none" stroke="${NAVY}" stroke-width="5"/><rect x="12" y="82" width="60" height="7" rx="3.5" fill="${NAVY}"/>`) },
      { id: "c-rocket", name: "Rocket", src: svgUri(`<path d="M42 66 L50 88 L58 66 Z" fill="${ORANGE}"/><path d="M38 58 L22 74 H40 Z" fill="${NAVY}"/><path d="M62 58 L78 74 H60 Z" fill="${NAVY}"/><path d="M50 4 C66 18 70 42 62 62 L38 62 C30 42 34 18 50 4 Z" fill="${NAVY}"/><circle cx="50" cy="30" r="7" fill="#fff"/>`) },
      { id: "c-crown", name: "Crown", src: svgUri(`<path d="M18 64 L12 24 L34 40 L50 16 L66 40 L88 24 L82 64 Z" fill="${NAVY}"/><circle cx="50" cy="16" r="5" fill="${ORANGE}"/><circle cx="12" cy="24" r="4" fill="${ORANGE}"/><circle cx="88" cy="24" r="4" fill="${ORANGE}"/><rect x="16" y="66" width="68" height="10" rx="3" fill="${NAVY}"/>`) },
      { id: "c-flag", name: "Flag", src: svgUri(`<rect x="24" y="10" width="6" height="78" rx="3" fill="${NAVY}"/><circle cx="27" cy="10" r="5" fill="${NAVY}"/><path d="M30 16 H74 L58 33 H30 Z" fill="${ORANGE}"/>`) },
      { id: "c-flower", name: "Flower", src: svgUri(`<circle cx="50" cy="28" r="12" fill="${ORANGE}"/><circle cx="71" cy="45" r="12" fill="${ORANGE}"/><circle cx="64" cy="71" r="12" fill="${ORANGE}"/><circle cx="36" cy="71" r="12" fill="${ORANGE}"/><circle cx="29" cy="45" r="12" fill="${ORANGE}"/><circle cx="50" cy="49" r="9" fill="${NAVY}"/>`) },
      { id: "c-moon", name: "Moon", src: svgUri(`<path d="M66 12 A38 38 0 1 0 66 88 A30 30 0 0 1 66 12 Z" fill="${NAVY}"/>`) },
      { id: "c-shield", name: "Shield", src: svgUri(`<path d="M50 8 L86 20 V48 C86 68 71 82 50 92 C29 82 14 68 14 48 V20 Z" fill="${NAVY}"/><path d="M33 50 L45 62 L70 37" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`) },
      { id: "c-balloon", name: "Balloon", src: svgUri(`<path d="M50 66 C42 78 58 84 50 94" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/><path d="M45 62 L50 70 L55 62 Z" fill="${NAVY}"/><ellipse cx="50" cy="36" rx="24" ry="30" fill="${ORANGE}"/><ellipse cx="41" cy="26" rx="6" ry="10" fill="#fff" opacity=".55" transform="rotate(-18 41 26)"/>`) },
    ],
    stock: [
      { id: "s-sunset", name: "Sunset", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><circle cx="52" cy="44" r="20" fill="#fff" opacity=".92"/>`) },
      { id: "s-ocean", name: "Ocean", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#1e40af"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><path d="M0 72 Q25 60 50 72 T100 72 V100 H0 Z" fill="#fff" opacity=".85"/><path d="M0 84 Q25 74 50 84 T100 84 V100 H0 Z" fill="#e0f2fe" opacity=".9"/>`) },
      { id: "s-dusk", name: "Dusk", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#312e81"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><circle cx="50" cy="40" r="15" fill="#fff"/><circle cx="20" cy="26" r="2.2" fill="#fff"/><circle cx="76" cy="22" r="2" fill="#fff"/><circle cx="78" cy="58" r="2" fill="#fff"/><circle cx="24" cy="58" r="2" fill="#fff"/>`) },
      { id: "s-amber", name: "Amber dune", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><circle cx="50" cy="42" r="17" fill="#ffedd5"/><path d="M0 78 Q30 66 50 78 T100 78 V100 H0 Z" fill="#7c2d12" opacity=".65"/>`) },
      { id: "s-mint", name: "Mint", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#0e7490"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><path d="M50 26 L57 45 L76 45 L61 58 L66 78 L50 64 L34 78 L39 58 L24 45 L43 45 Z" fill="#fff"/>`) },
      { id: "s-cosmic", name: "Cosmic", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#312e81"/><stop offset="1" stop-color="#020617"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><circle cx="34" cy="36" r="9" fill="#fff" opacity=".85"/><circle cx="68" cy="62" r="6" fill="#fff" opacity=".6"/><circle cx="72" cy="30" r="2" fill="#fff"/><circle cx="22" cy="66" r="2" fill="#fff"/><circle cx="52" cy="24" r="1.8" fill="#fff"/>`) },
      { id: "s-rose", name: "Rose", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><path d="M50 74 C30 62 24 52 24 40 C24 31 30 26 38 26 C43 26 47 29 50 33 C53 29 57 26 62 26 C70 26 76 31 76 40 C76 52 70 62 50 74 Z" fill="#fff"/>`) },
      { id: "s-desert", name: "Desert", src: svgUri(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><rect width="100" height="100" rx="10" fill="url(#g)"/><circle cx="66" cy="34" r="10" fill="#fff7ed"/><path d="M0 76 Q35 62 60 76 T100 78 V100 H0 Z" fill="#7c2d12" opacity=".75"/>`) },
    ],
  };

  // ---------- Studio ----------
  function initStudio() {
    const studio = $("[data-studio]");
    if (!studio) return;
    const dataEl = $("#studio-data");
    if (!dataEl) return;
    let data;
    try { data = JSON.parse(dataEl.textContent); } catch { return; }
    const CAT = data.products;
    const defaultDesign = () => ({ x: 0, y: 0, scale: 1, rot: 0, safeZone: false, grid: false, font: "Arial, Helvetica, sans-serif", textColor: "#ffffff", letterSpacing: "0.04em" });

    const defaultLayers = (art, text) => ([
      { id: 'text', type: 'text', visible: !!text, locked: false },
      { id: 'art', type: 'art', visible: !!art, locked: false },
    ]);

    // Declared before any code that calls currentAreas()/designAreaOf() —
    // the saved-state restore block runs first and must not hit the TDZ.
    const DEFAULT_DESIGN_AREA = { left: 18, top: 18, width: 64, height: 64 };
    const designAreaOf = (p, areaKey) => {
      const areas = p && Array.isArray(p.printAreas) ? p.printAreas : null;
      const target = areas ? areas.find((a) => a.key === areaKey) : null;
      return (target && target.box) || (p && p.designArea) || DEFAULT_DESIGN_AREA;
    };

    const state = {
      slug: data.initial.slug,
      step: 1,
      text: "",
      art: null,
      artName: "",
      artOriginal: null,
      artKeyed: false,
      artSource: null, // "upload" | "asset" | null
      size: null,
      color: null,
      qty: 1,
      design: defaultDesign(),
      layers: defaultLayers(null, ""),
      activeLayer: 'art',
      view: 'mockup',
      flipH: false,
      flipV: false,
      area: 'front', // the active print area (front/back/sleeves/inside neck)
      areas: {}, // per-area snapshots — one per print area this product offers
      // Free proof — a flat PNG data URL of the design on the mockup,
      // generated when the customer reaches the Proof step.
      proof: null,
      proofAt: null, // the design context the proof was generated from
      saved: null,
    };

    const savedRaw = localStorage.getItem("mm_studio_v1");
    if (savedRaw) {
      try {
        const saved = JSON.parse(savedRaw);
        if (saved && typeof saved === "object") state.saved = saved;
      } catch {}
    }
    if (state.saved) {
      // A fresh /design (no ?product=) restores the saved product when the
      // catalog still carries it, so the customer picks up their in-progress
      // design — a blank catalog product loads every time. An explicit
      // ?product= always wins. The saved design (text/art/design/layers)
      // still travels with the visit either way.
      const freshOpen = !(data.initial && data.initial.explicit);
      if (!freshOpen) {
        state.slug = state.saved.slug || state.slug;
      } else {
        const savedSlug = state.saved && typeof state.saved.slug === "string" ? state.saved.slug : null;
        state.slug = savedSlug && CAT.some((pp) => pp.slug === savedSlug) ? savedSlug : data.initial.slug;
      }
      state.text = state.saved.text || "";
      state.art = state.saved.art || null;
      state.artName = state.saved.artName || "";
      state.artOriginal = state.saved.artOriginal || null;
      state.size = state.saved.size || null;
      state.color = state.saved.color || null;
      state.qty = typeof state.saved.qty === "number" && state.saved.qty >= 1 ? state.saved.qty : state.qty;
      if (state.saved.design) state.design = { ...defaultDesign(), ...state.saved.design };
      state.artKeyed = !!state.saved.artKeyed;
      state.artSource = state.saved.artSource === 'asset' ? 'asset' : (state.art ? 'upload' : null);
      state.layers = defaultLayers(state.art, state.text).map((dl) => ({
        ...dl,
        ...(Array.isArray(state.saved.layers) ? state.saved.layers.find((l) => l.id === dl.id) || {} : {}),
      }));
      state.activeLayer = state.saved.activeLayer || (state.art ? 'art' : 'text');
      state.view = state.saved.view === 'flat' ? 'flat' : 'mockup';
      state.flipH = !!state.saved.flipH;
      state.flipV = !!state.saved.flipV;
      state.areas = (state.saved.areas && typeof state.saved.areas === "object") ? state.saved.areas : {};
      state.proof = typeof state.saved.proof === "string" ? state.saved.proof : null;
      state.proofAt = typeof state.saved.proofAt === "string" ? state.saved.proofAt : null;
      // Restore the saved area, clamped to the areas this product offers.
      state.area = state.saved.area || "front";
      const savedAreasList = currentAreas();
      if (!savedAreasList.some((a) => a.key === state.area)) state.area = savedAreasList[0].key;
      const savedSnap = (state.areas[state.slug] || {})[state.area];
      if (savedSnap) restoreFlatFrom(savedSnap);
    }

    // Explicit ?product= URL param wins over the saved state — a user clicking
    // "Open in Design Studio" from a product page means to design that product.
    // The saved design (text, artwork, position, size reset) is kept.
    // Resolve the active area for the (possibly explicit) product: flush the
    // previous product's active area, clamp to the areas the new product
    // offers, restore that area's snapshot, or keep the flat design (the saved
    // design, on an explicit "Open in Design Studio" switch).
    if (data.initial.explicit && data.initial.slug) {
      flushActiveArea();
      state.slug = data.initial.slug;
      state.size = null;
      const areas = currentAreas();
      const target = areas.some((a) => a.key === state.area) ? state.area : areas[0].key;
      state.area = target;
      const snap = currentAreasMap()[target];
      if (snap) restoreFlatFrom(snap);
      else currentAreasMap()[target] = snapshotArea(target);
    }
    if (!state.layers.find((l) => l.id === state.activeLayer)) state.activeLayer = state.layers[0].id;

    // ---- print-area helpers ──────────────────────────────────────────────
    // Every product carries printAreas: [{ key, label, box }] — one entry per
    // area the product offers (e.g. the sweater: front, back, left/right
    // sleeve, inside neck). The stage renders the ACTIVE area's box; the flat
    // state (text, art, design, layers, flips) always holds the active area's
    // values. Per-product, per-area snapshots live in state.areas —
    // { [slug]: { [areaKey]: snapshot } }.
    function currentAreas() {
      const p = cur();
      const list = p && Array.isArray(p.printAreas) && p.printAreas.length
        ? p.printAreas
        : [{ key: "front", label: "Front", box: p?.designArea || DEFAULT_DESIGN_AREA }];
      return list;
    }
    function currentAreasMap() {
      if (!state.slug) return {};
      if (!state.areas[state.slug]) state.areas[state.slug] = {};
      return state.areas[state.slug];
    }
    function areaLabel() {
      const a = currentAreas().find((a) => a.key === state.area);
      return a ? a.label : "Front";
    }
    function snapshotArea(key) {
      return {
        text: state.text, art: state.art, artName: state.artName, artOriginal: state.artOriginal || null,
        artKeyed: state.artKeyed, artSource: state.artSource,
        design: { ...state.design },
        layers: state.layers.map((l) => ({ ...l })), activeLayer: state.activeLayer,
        flipH: state.flipH, flipV: state.flipV,
      };
    }
    function flushActiveArea() {
      // With no product chosen there is no per-area map to flush.
      if (!state.slug) return;
      currentAreasMap()[state.area] = snapshotArea(state.area);
    }
    function restoreFlatFrom(snap) {
      state.text = snap.text || "";
      state.art = snap.art || null;
      state.artName = snap.artName || "";
      state.artOriginal = snap.artOriginal || null;
      state.artKeyed = !!snap.artKeyed;
      state.artSource = snap.artSource || (state.art ? "upload" : null);
      state.flipH = !!snap.flipH;
      state.flipV = !!snap.flipV;
      state.design = { ...defaultDesign(), ...(snap.design || {}) };
      state.layers = Array.isArray(snap.layers) && snap.layers.length >= 2
        ? snap.layers.map((l) => ({ ...l }))
        : defaultLayers(state.art, state.text);
      state.activeLayer = snap.activeLayer || (state.art ? "art" : "text");
      if (!state.layers.find((l) => l.id === state.activeLayer)) state.activeLayer = state.layers[0].id;
    }
    function setArea(key) {
      const areas = currentAreas();
      const target = areas.some((a) => a.key === key) ? key : areas[0].key;
      if (target === state.area) { renderAreaButtons(); return; }
      flushActiveArea();
      state.area = target;
      const snap = currentAreasMap()[target];
      if (snap) restoreFlatFrom(snap);
      else {
        // Fresh area — defaults.
        state.text = ""; state.art = null; state.artName = ""; state.artOriginal = null;
        state.artKeyed = false; state.artSource = null; state.flipH = false; state.flipV = false;
        state.design = defaultDesign();
        state.layers = defaultLayers(null, "");
        state.activeLayer = "art";
      }
      renderAreaButtons();
      renderAll();
      persist(true); // save the switch immediately — a quick reload restores the right area
      autoSave();
    }
    function renderAreaButtons() {
      const seg = $("[data-studio-area-group]", studio);
      if (!seg) return;
      // One delegated listener for the lifecycle of the seg — buttons are
      // recreated as areas/active states change, the container is not.
      if (!seg.dataset.bound) {
        seg.dataset.bound = "1";
        seg.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-studio-area]");
          if (!btn || btn.disabled) return;
          setArea(btn.dataset.studioArea);
        });
      }
      if (!state.slug) {
        const placeholder = '<span class="studio-area-placeholder">Pick a product</span>';
        if (seg.dataset.lastHtml !== placeholder) {
          seg.dataset.lastHtml = placeholder;
          seg.innerHTML = placeholder;
        }
        return;
      }
      const areas = currentAreas();
      const html = areas.map((a) => {
        const on = a.key === state.area;
        return `<button type="button" data-studio-area="${a.key}" class="${on ? "is-active" : ""}" aria-pressed="${on}">${escapeHtml(a.label)}</button>`;
      }).join("");
      if (seg.dataset.lastHtml !== html) {
        seg.dataset.lastHtml = html;
        seg.innerHTML = html;
      }
    }

    const productSelect = $("[data-studio-product]", studio);
    const textInput = $("[data-studio-text]", studio);
    const fontSelect = $("[data-studio-font]", studio);
    const fontCombos = $$("[data-studio-font-combo]", studio);
    const textColorSwatches = $$("[data-studio-text-color-swatch]", studio);
    const sizeSelect = $("[data-studio-size]", studio);
    const colorField = $("[data-studio-color-field]", studio);
    const colorRow = $("[data-studio-color]", studio);
    const colorNameEl = $("[data-studio-color-name]", studio);
    const qtyNum = $("[data-studio-qty]", studio);
    const mockupWrap = $(".studio-mockup-wrap", studio);
    const mockupImg = $("[data-studio-mockup]", studio);
    const stageTag = $("[data-studio-tag]", studio);
    const steps = $$("[data-studio-step]", studio);
    const kickerEl = $("[data-studio-kicker]", studio);
    const titleEl = $("[data-studio-title]", studio);
    const subEl = $("[data-studio-sub]", studio);
    const stepBodies = $$("[data-studio-step-body]", studio);
    const nextBtn = $("[data-studio-next]", studio);
    const saveBtn = $("[data-studio-save]", studio);
    const totalEl = $("[data-studio-total]", studio);
    const perEl = $("[data-studio-per]", studio);
    const toolBtns = $$("[data-studio-tool]", studio);
    const bulkEl = $("[data-studio-bulk]", studio);
    const saveStatus = $("[data-studio-save-status]", studio);
    const scaleInput = $("[data-studio-scale]", studio);
    const rotateInput = $("[data-studio-rotate]", studio);
    const centerBtn = $("[data-studio-center]", studio);
    const resetBtn = $("[data-studio-reset]", studio);
    const safeToggle = $("[data-studio-safe-toggle]", studio);
    const clearBtn = $("[data-studio-clear]", studio);
    const safeZoneEl = $("[data-studio-safe-zone]", studio);
    const artInput = $("[data-studio-art]", studio);
    const gridEl = $("[data-studio-grid]", studio);
    const gridToggle = $("[data-studio-grid-toggle]", studio);
    const previewBtn = $("[data-studio-preview]", studio);
    const keyToggle = $("[data-studio-key]", studio);
    const reviewEls = {
      product: $("[data-studio-review-product]", studio),
      size: $("[data-studio-review-size]", studio),
      design: $("[data-studio-review-design]", studio),
      qty: $("[data-studio-review-qty]", studio),
      unit: $("[data-studio-review-unit]", studio),
      total: $("[data-studio-review-total]", studio),
    };

    // ---- new design-studio hooks (topbar/rail/stage/panel) ----
    const uploadTrigger = $("[data-studio-upload-trigger]", studio);
    const quickPop = $("[data-studio-quick-pop]", studio);
    const quickChips = $$("[data-quick-preset]", studio);
    const inspector = $("[data-studio-inspector]", studio);
    const dropzone = $("[data-studio-dropzone]", studio);
    const dpiBadge = $("[data-studio-dpi]", studio);
    const handlesEl = $("[data-studio-handles]", studio);
    const handleRotate = $("[data-studio-handle-rotate]", studio);
    const handleScale = $("[data-studio-handle-scale]", studio);
    const handleLine = $(".studio-handle-line", studio);
    const layerList = $("[data-studio-layer-list]", studio);
    const undoBtn = $("[data-studio-undo]", studio);
    const redoBtn = $("[data-studio-redo]", studio);
    const publishBtn = $("[data-studio-publish]", studio);
    const viewBtns = $$("[data-studio-view]", studio);
    const flipHBtn = $("[data-studio-flip-h]", studio);
    const flipVBtn = $("[data-studio-flip-v]", studio);
    const alignBtn = $("[data-studio-align]", studio);
    const replaceBtn = $("[data-studio-replace]", studio);

    // ---- free proof panel ----
    const proofWrap = $("[data-studio-proof-wrap]", studio);
    const proofImg = $("[data-studio-proof-img]", studio);
    const proofEmpty = $("[data-studio-proof-empty]", studio);
    const proofDownload = $("[data-studio-proof-download]", studio);
    const proofRegen = $("[data-studio-proof-regen]", studio);
    const proofStatus = $("[data-studio-proof-status]", studio);
    const reviewProof = $("[data-studio-review-proof]", studio);
    const reviewProofImg = $("[data-studio-review-proof-img]", studio);
    const reviewProofLink = $("[data-studio-review-proof-link]", studio);
    let proofGenerating = false;

    // The proof is tied to a design state — a text edit, a new artwork, a
    // color swap or a transform all change it, so track the context and
    // regenerate when it moves.
    function proofContext() {
      return JSON.stringify({
        t: state.text, artLen: state.art ? state.art.length : 0, artName: state.artName,
        font: state.design && state.design.font ? state.design.font : "",
        textColor: state.design && state.design.textColor ? state.design.textColor : "",
        letterSpacing: state.design && state.design.letterSpacing ? state.design.letterSpacing : "",
        color: state.color, area: state.area,
        x: state.design.x, y: state.design.y, s: state.design.scale, r: state.design.rot,
        fh: state.flipH, fv: state.flipV,
      });
    }

    // Render the flat preview: the garment (picked color) + the design
    // (text with the chosen font, or the uploaded artwork — rotated,
    // scaled, flipped, exactly like the stage shows it). Same transform
    // structure as applyDesign(), drawn onto a 900x900 canvas.
    function renderProofImage(imgEl, textEl, artEl, area) {
      const W = 900, H = 900;
      const canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext("2d");
      // Garment — cover the canvas, cropping overflow.
      if (imgEl && imgEl.naturalWidth > 0) {
        const iw = imgEl.naturalWidth, ih = imgEl.naturalHeight;
        const scale = Math.max(W / iw, H / ih);
        const dw = iw * scale, dh = ih * scale;
        const dx = (W - dw) / 2, dy = (H - dh) / 2;
        ctx.drawImage(imgEl, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = "#eef1f6";
        ctx.fillRect(0, 0, W, H);
      }
      const cx = ((area.left + area.width / 2) / 100) * W;
      const cy = ((area.top + area.height / 2) / 100) * H;
      const d = state.design || { scale: 1, rot: 0, x: 0, y: 0 };
      const flipX = state.flipH ? -1 : 1;
      const flipY = state.flipV ? -1 : 1;
      // CSS d.x/d.y live in wrap pixels (max ~620px); scale into the 900px canvas.
      const k = W / 620;
      ctx.save();
      ctx.translate(cx + (d.x || 0) * k, cy + (d.y || 0) * k);
      ctx.rotate(((d.rot || 0) * Math.PI) / 180);
      ctx.scale((d.scale || 1) * flipX, (d.scale || 1) * flipY);
      // Text — the exact stage text treatment: uppercase, bold, the picked font.
      if (textEl && textEl.textContent && textEl.textContent.trim()) {
        const text = textEl.textContent.trim().toUpperCase();
        const font = state.design && state.design.font ? state.design.font : "Arial, Helvetica, sans-serif";
        const color = state.design && state.design.textColor ? state.design.textColor : "#ffffff";
        const spacing = state.design && state.design.letterSpacing ? state.design.letterSpacing : "0.04em";
        const fontSize = Math.round(58 * (d.scale || 1));
        ctx.font = `800 ${fontSize}px ${font}`;
        if ("letterSpacing" in ctx) ctx.letterSpacing = spacing;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,.4)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        // Wrap to the area width so long text stays inside the print area.
        const maxWidth = Math.max(area.width / 100 * W - 40, 180);
        const words = text.split(/\s+/);
        const lines = [];
        let line = "";
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
          else line = test;
        }
        if (line) lines.push(line);
        const lineHeight = fontSize * 1.2;
        const totalH = lines.length * lineHeight;
        lines.forEach((l, i) => {
          ctx.fillStyle = color;
          ctx.fillText(l, 0, -totalH / 2 + lineHeight / 2 + i * lineHeight);
        });
      }
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      // Artwork — the uploaded/library art, contained like the stage.
      if (artEl && artEl.naturalWidth > 0 && !textEl) {
        const maxW = Math.min(Math.max(area.width / 100 * W * 0.62, 200), 520);
        const maxH = Math.max(maxW * (artEl.naturalHeight / artEl.naturalWidth), 120);
        const drawH = Math.min(maxH, 380);
        const drawW = Math.min(maxW, drawH * (artEl.naturalWidth / artEl.naturalHeight));
        ctx.drawImage(artEl, -drawW / 2, -drawH / 2, drawW, drawH);
      }
      ctx.restore();
      return canvas.toDataURL("image/png");
    }

    function generateProof() {
      const p = cur();
      if (!p || proofGenerating) return;
      if (!state.text && !state.art) { state.proof = null; state.proofAt = null; renderProofPanel(); return; }
      const area = designAreaOf(p, state.area);
      const img = mockupImg;
      const textEl = textOverlay && !textOverlay.hidden ? textOverlay : null;
      const artEl = artOverlay && !artOverlay.hidden ? artOverlay : null;
      if (!img || img.naturalWidth === 0) {
        // Mockup still loading — try again on load. Retry a few times.
        proofGenerating = true;
        let tries = 0;
        const retry = () => {
          tries += 1;
          if (img && img.naturalWidth > 0) {
            state.proof = renderProofImage(img, textEl, artEl, area);
            state.proofAt = proofContext();
            proofGenerating = false;
            renderProofPanel();
            return;
          }
          if (tries >= 12) {
            proofGenerating = false;
            if (proofStatus) proofStatus.textContent = "The mockup is still loading — hit Regenerate in a moment.";
            return;
          }
          setTimeout(retry, 250);
        };
        const onLoad = () => { setTimeout(retry, 0); };
        if (img && !img.complete) {
          img.addEventListener("load", onLoad, { once: true });
        } else {
          setTimeout(retry, 50);
        }
        return;
      }
      state.proof = renderProofImage(img, textEl, artEl, area);
      state.proofAt = proofContext();
      renderProofPanel();
    }

    // ---- proof panel (step 3) + review thumbnail (step 4) ----
    function renderProofPanel() {
      const has = !!state.proof;
      if (proofImg) { proofImg.hidden = !has; if (has) proofImg.src = state.proof; }
      if (proofEmpty) proofEmpty.hidden = has;
      if (proofDownload) {
        proofDownload.hidden = !has;
        if (has) proofDownload.href = state.proof;
      }
      if (proofStatus) {
        proofStatus.textContent = has
          ? "Free proof — the exact garment, in the picked color, with your design."
          : "The proof renders automatically as soon as you reach this step — or hit Regenerate.";
      }
      if (reviewProof) reviewProof.hidden = !has;
      if (has) {
        if (reviewProofImg) reviewProofImg.src = state.proof;
        if (reviewProofLink) reviewProofLink.href = state.proof;
      }
    }

    // ---- proof panel events ----
    proofRegen?.addEventListener("click", () => {
      state.proof = null;
      generateProof();
      autoSave();
    });

    function cur() {
      if (!state.slug) return null;
      return CAT.find((p) => p.slug === state.slug) || null;
    }
    function sizeFor(p) {
      if (!p) return "—";
      if (state.size && p.sizes.includes(state.size)) return state.size;
      return p.sizes[0] || "One size";
    }
    function compute() {
      const p = cur();
      if (!p) return { p: null, retail: 0, discount: 0, unit: 0, total: 0 };
      const retail = sizePrice(p, sizeFor(p));
      const discount = bulkDiscount(p.bulkTiers, state.qty);
      const unit = retail * (1 - discount);
      return { p, retail, discount, unit, total: unit * state.qty };
    }

    // ---- design overlays ----
    let textOverlay = $("[data-studio-text-overlay]", studio);
    if (!textOverlay) {
      textOverlay = document.createElement("div");
      textOverlay.className = "studio-stage-text";
      textOverlay.dataset.studioTextOverlay = "";
      textOverlay.setAttribute("aria-hidden", "true");
      mockupWrap.insertAdjacentElement("beforeend", textOverlay);
    }
    let artOverlay = $("[data-studio-art-overlay]", studio);
    if (!artOverlay) {
      artOverlay = document.createElement("img");
      artOverlay.className = "studio-stage-art";
      artOverlay.dataset.studioArtOverlay = "";
      artOverlay.alt = "Your artwork";
      artOverlay.hidden = true;
      mockupWrap.insertAdjacentElement("beforeend", artOverlay);
    }
    let artNameEl = $("[data-studio-art-name]", studio);
    if (!artNameEl) {
      artNameEl = document.createElement("p");
      artNameEl.className = "studio-art-name";
      artNameEl.dataset.studioArtName = "";
      artNameEl.hidden = true;
      mockupWrap.insertAdjacentElement("beforeend", artNameEl);
    }

    // ---- persistence ----
    function persist(silent) {
      // Always flush the active area's current flat state into the per-area map
      // before saving — the map is what gets restored on load.
      flushActiveArea();
      try {
        localStorage.setItem("mm_studio_v1", JSON.stringify({
          slug: state.slug, area: state.area, areas: state.areas,
          text: state.text, art: state.art, artName: state.artName,
          artOriginal: state.artOriginal || null, artKeyed: state.artKeyed, artSource: state.artSource,
          size: sizeFor(cur()), color: state.color, qty: state.qty, design: { ...state.design },
          view: state.view, flipH: state.flipH, flipV: state.flipV,
          layers: state.layers.map((l) => ({ ...l })), activeLayer: state.activeLayer,
          proof: state.proof || null,
          proofAt: state.proofAt || null,
        }));
        if (!silent) toast("Design saved");
      } catch {}
    }
    let autoSaveTimer = null;
    function autoSave() {
      if (saveStatus) saveStatus.textContent = "Auto-saving…";
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => {
        persist(true);
        if (saveStatus) saveStatus.textContent = "✓ Auto-saved";
      }, 450);
    }

    // ---- sync helpers ----
    function syncProductSelect() {
      if (!productSelect) return;
      const opts = Array.from(productSelect.querySelectorAll("option"));
      // With no product chosen the dropdown keeps its placeholder selected.
      const target = state.slug && opts.some((o) => o.value === state.slug) ? state.slug : "";
      if (productSelect.value !== target) productSelect.value = target;
    }
    let lastSlug = null;
    let lastColorSlug = null;
    // ---- color options (knit wear) ----
    function activeColor(p) {
      if (!p || !p.colorOptions || !p.colorOptions.length) return null;
      const opts = p.colorOptions;
      if (!state.color || !opts.some((c) => c.id === state.color)) {
        state.color = p.defaultColor || opts[0].id;
      }
      return state.color;
    }
    function colorImage(p) {
      const cur2 = p || cur();
      if (!cur2) return "";
      // The picked color swaps the stage to the matching, logo-stripped
      // mockup, so the swatch the customer actually sees is the garment they
      // picked. Falls back to the clean studio image when the color has no
      // local mockup (e.g. colors with no front shot).
      const opts = cur2.colorOptions;
      if (opts && opts.length) {
        const id = activeColor(cur2);
        const opt = opts.find((c) => c.id === id);
        if (opt && opt.image) return opt.image;
      }
      return cur2.studioImage || cur2.image;
    }
    function colorNameFor(p) {
      if (!p || !p.colorOptions || !p.colorOptions.length) return null;
      const id = activeColor(p);
      const opt = p.colorOptions.find((c) => c.id === id);
      return opt ? opt.name : null;
    }
    function setColor(id) {
      const p = cur();
      if (!p || !p.colorOptions) return;
      if (!p.colorOptions.some((c) => c.id === id)) return;
      state.color = id;
      syncColorOptions();
      renderStage();
      autoSave();
    }
    function syncColorOptions() {
      if (!colorField || !colorRow) return;
      const p = cur();
      const opts = p && p.colorOptions && p.colorOptions.length ? p.colorOptions : null;
      if (!opts) {
        colorField.hidden = true;
        lastColorSlug = null;
        return;
      }
      colorField.hidden = false;
      if (lastColorSlug !== p.slug) {
        colorRow.innerHTML = opts.map((c) => `<button type="button" class="studio-color-swatch" role="radio" data-studio-color-id="${c.id}" aria-label="${c.name}" title="${c.name}" style="background:${c.hex}"></button>`).join("");
        lastColorSlug = p.slug;
      }
      const active = activeColor(p);
      colorRow.querySelectorAll("[data-studio-color-id]").forEach((btn) => {
        const on = btn.dataset.studioColorId === active;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-checked", String(on));
      });
      const opt = opts.find((c) => c.id === active);
      if (colorNameEl) colorNameEl.textContent = opt ? opt.name : "";
    }
    function syncSizeOptions() {
      if (!sizeSelect) return;
      const p = cur();
      if (!p) {
        if (lastSlug !== null) {
          sizeSelect.innerHTML = '<option value="">Pick a product</option>';
          lastSlug = null;
        }
        sizeSelect.value = "";
        sizeSelect.disabled = true;
        return;
      }
      sizeSelect.disabled = false;
      const size = sizeFor(p);
      if (lastSlug !== p.slug) {
        sizeSelect.innerHTML = p.sizes.map((s) => `<option value="${s}">${s}</option>`).join("");
        lastSlug = p.slug;
      }
      sizeSelect.value = size;
    }

    // ---- design overlay transforms ----
    const GRID_STEP = 8; // translation snap step (px)
    const snapVal = (v) => {
      const s = Math.round(v / GRID_STEP) * GRID_STEP;
      return Math.abs(s) < 10 ? 0 : s; // magnetic center
    };
    function layerOf(id) { return state.layers.find((l) => l.id === id) || null; }
    function layerLocked(id) { const l = layerOf(id); return !!l && l.locked; }
    function layerVisible(id) { const l = layerOf(id); return !!l && l.visible; }

    function applyDesign() {
      const d = state.design;
      // Font selection — applied to the overlay so the customer sees the
      // exact font the order will print.
      const fontFamily = d.font || "Arial, Helvetica, sans-serif";
      textOverlay.style.fontFamily = fontFamily;
      textOverlay.style.color = d.textColor || "#ffffff";
      textOverlay.style.letterSpacing = d.letterSpacing || "0.04em";
      const area = designAreaOf(cur(), state.area);
      const areaCx = area.left + area.width / 2;
      const areaCy = area.top + area.height / 2;
      // Flips ride along with rotation/scale inside-out on the local box.
      const flipX = state.flipH ? -1 : 1;
      const flipY = state.flipV ? -1 : 1;
      const zFor = (id) => {
        const order = state.layers.map((l) => l.id);
        return 2 + order.indexOf(id);
      };

      if (state.art) {
        const show = layerVisible('art');
        artOverlay.hidden = !show;
        artOverlay.style.zIndex = String(zFor('art'));
        artOverlay.style.left = `${areaCx}%`;
        artOverlay.style.top = `${areaCy}%`;
        artOverlay.style.transform = `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px)) rotate(${d.rot}deg) scale(${d.scale}) scaleX(${flipX}) scaleY(${flipY})`;
        const locked = layerLocked('art');
        artOverlay.style.pointerEvents = locked ? 'none' : '';
        artOverlay.tabIndex = locked ? -1 : 0;
        artOverlay.classList.toggle('is-locked', locked);
      } else {
        artOverlay.hidden = true;
      }

      if (state.text && !state.art) {
        const show = layerVisible('text');
        textOverlay.hidden = !show;
        textOverlay.classList.remove('is-nameplate');
        textOverlay.style.zIndex = String(zFor('text'));
        textOverlay.style.left = `${areaCx}%`;
        textOverlay.style.top = `${areaCy}%`;
        textOverlay.style.transform = `translate(calc(-50% + ${d.x}px), calc(-50% + ${d.y}px)) rotate(${d.rot}deg) scale(${d.scale}) scaleX(${flipX}) scaleY(${flipY})`;
        const locked = layerLocked('text');
        textOverlay.style.pointerEvents = locked ? 'none' : '';
        textOverlay.tabIndex = locked ? -1 : 0;
        textOverlay.classList.toggle('is-locked', locked);
      } else if (state.text && state.art) {
        const show = layerVisible('text');
        textOverlay.hidden = !show;
        textOverlay.classList.add('is-nameplate');
        textOverlay.style.zIndex = String(zFor('text'));
        textOverlay.style.left = `${areaCx}%`;
        textOverlay.style.top = "";
        textOverlay.style.transform = "translateX(-50%)";
        const locked = layerLocked('text');
        textOverlay.style.pointerEvents = locked ? 'none' : '';
        textOverlay.tabIndex = locked ? -1 : 0;
        textOverlay.classList.toggle('is-locked', locked);
      } else {
        textOverlay.hidden = true;
      }

      if (scaleInput) scaleInput.value = d.scale;
      if (rotateInput) rotateInput.value = d.rot;
      if (safeZoneEl) {
        if (d.safeZone) {
          safeZoneEl.style.left = `${area.left}%`;
          safeZoneEl.style.top = `${area.top}%`;
          safeZoneEl.style.width = `${area.width}%`;
          safeZoneEl.style.height = `${area.height}%`;
          safeZoneEl.style.transform = "none";
        }
        safeZoneEl.hidden = !d.safeZone;
      }
      if (safeToggle) safeToggle.setAttribute("aria-pressed", String(!!d.safeZone));
      if (gridToggle) gridToggle.setAttribute("aria-pressed", String(!!d.grid));
      if (gridEl) gridEl.classList.toggle("is-on", !!d.grid);
      if (artOverlay) artOverlay.classList.toggle("is-keyed", !!state.artKeyed && !!state.art);
      if (keyToggle) {
        const hasArt = !!state.art;
        const isBuiltin = state.artSource === 'asset';
        keyToggle.disabled = !hasArt || isBuiltin;
        keyToggle.setAttribute("aria-pressed", String(!!state.artKeyed && !!state.art && !isBuiltin));
        keyToggle.textContent = isBuiltin ? "Built-in asset" : (state.artKeyed && state.art ? "Background keyed" : "Remove background");
      }

      // Inspector appears once something is on the stage.
      if (inspector) inspector.hidden = !(state.art || state.text);
      // Empty-state dropzone appears only when the stage is empty.
      if (dropzone) dropzone.hidden = !!(state.art || state.text);
      if (flipHBtn) flipHBtn.setAttribute("aria-pressed", String(!!state.flipH));
      if (flipVBtn) flipVBtn.setAttribute("aria-pressed", String(!!state.flipV));

      if (activeLayerEl) layoutHandles();
    }

    // Snap-on-release settle: the overlay eases onto the grid.
    function settleSnap(el) {
      if (!el) return;
      el.classList.add("is-snapping");
      setTimeout(() => el.classList.remove("is-snapping"), 260);
    }

    // ---- layer helpers, handles, layers panel, quick actions ----
    function activeLayerEl() {
      const id = state.activeLayer;
      const layer = layerOf(id);
      if (!layer || !layer.visible || layer.locked) return null;
      if (id === 'text') return state.text ? textOverlay : null;
      return state.art ? artOverlay : null;
    }

    function layoutHandles() {
      if (!handlesEl) return;
      const el = activeLayerEl();
      if (!el) { handlesEl.hidden = true; return; }
      handlesEl.hidden = false;
      const wrapRect = mockupWrap.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 - wrapRect.left;
      if (handleLine) {
        handleLine.style.left = `${cx}px`;
        handleLine.style.top = `${r.top - wrapRect.top - 15}px`;
        handleLine.style.height = '15px';
      }
      if (handleRotate) {
        handleRotate.style.left = `${cx}px`;
        handleRotate.style.top = `${r.top - wrapRect.top - 31}px`;
      }
      if (handleScale) {
        handleScale.style.left = `${r.right - wrapRect.left}px`;
        handleScale.style.top = `${r.bottom - wrapRect.top}px`;
      }
    }

    function renderLayers() {
      if (!layerList) return;
      const rows = state.layers.map((l) => {
        const isArt = l.id === 'art';
        const name = isArt
          ? (state.artName ? state.artName : 'Add artwork')
          : (state.text ? state.text.toUpperCase().slice(0, 24) : 'Add text');
        const glyph = isArt ? '🖼' : 'T';
        const active = state.activeLayer === l.id;
        const label = isArt ? 'Artwork' : 'Text';
        return `<li class="studio-layer ${active ? 'is-active' : ''} ${l.visible ? '' : 'is-hidden'}" data-layer="${l.id}" draggable="true" role="listitem" aria-label="${label} layer">
          <span class="layer-glyph" aria-hidden="true">${glyph}</span>
          <span class="layer-name">${escapeHtml(name)}</span>
          <button type="button" class="studio-layer-btn" data-layer-eye="${l.id}" aria-pressed="${l.visible}" aria-label="${l.visible ? `Hide ${label}` : `Show ${label}`} layer">${l.visible ? '👁' : '🚫'}</button>
          <button type="button" class="studio-layer-btn" data-layer-lock="${l.id}" aria-pressed="${l.locked}" aria-label="${l.locked ? `Unlock ${label}` : `Lock ${label}`} layer">${l.locked ? '🔒' : '🔓'}</button>
        </li>`;
      }).join('');
      if (layerList.dataset.lastHtml === rows) return;
      layerList.dataset.lastHtml = rows;
      layerList.innerHTML = rows;
    }

    function toggleLayer(id, prop) {
      pushHistory();
      const l = layerOf(id);
      if (!l) return;
      l[prop] = !l[prop];
      renderLayers();
      applyDesign();
      autoSave();
    }

    function moveLayer(id, targetId) {
      pushHistory();
      const from = state.layers.findIndex((l) => l.id === id);
      const to = state.layers.findIndex((l) => l.id === targetId);
      if (from < 0 || to < 0 || from === to) return;
      const [moved] = state.layers.splice(from, 1);
      const insertAt = state.layers.findIndex((l) => l.id === targetId);
      state.layers.splice(insertAt, 0, moved);
      renderLayers();
      applyDesign();
      autoSave();
    }

    function nominalPrintIn(category) {
      return category === 'apparel' ? 12 : category === 'headwear' ? 6 : category === 'stickers' ? 6 : 8;
    }

    function updateDpiBadge() {
      if (!dpiBadge) return;
      if (!state.art || state.artSource !== 'upload') { dpiBadge.hidden = true; return; }
      const naturalW = artOverlay ? artOverlay.naturalWidth : 0;
      if (!naturalW) { dpiBadge.hidden = true; return; }
      const dpi = Math.round(naturalW / nominalPrintIn(cur() ? cur().category : "apparel"));
      const warn = dpi < 150;
      dpiBadge.hidden = false;
      dpiBadge.textContent = `≈ ${dpi} DPI · ${warn ? 'low — larger file recommended' : 'print ready'}`;
      dpiBadge.classList.toggle('is-warn', warn);
    }

    function handleArtFile(file) {
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Please choose a PNG, JPG or SVG image'); return; }
      if (file.size > 1.5 * 1024 * 1024) { toast('File is too large — keep it under 1.5 MB'); return; }
      if (artInput) artInput.value = '';
      const reader = new FileReader();
      reader.onload = async () => {
        pushHistory();
        const original = reader.result;
        state.artName = file.name;
        state.artOriginal = original;
        state.art = original;
        state.artKeyed = false;
        state.artSource = 'upload';
        state.layers = state.layers.map((l) => (l.id === 'art' ? { ...l, visible: true, locked: false } : l));
        state.activeLayer = 'art';
        renderAll();
        autoSave();
        if (keyToggle) { keyToggle.disabled = true; keyToggle.textContent = 'Keying…'; }
        state.art = await keyArtwork(original);
        state.artKeyed = state.art !== original;
        renderAll();
        autoSave();
        toast(state.artKeyed ? 'Background keyed' : 'Artwork added');
      };
      reader.readAsDataURL(file);
    }

    // ---- undo / redo ----
    let history = [];
    let future = [];
    function snapshot() {
      return JSON.stringify({
        text: state.text, art: state.art, artName: state.artName, artOriginal: state.artOriginal || null,
        artKeyed: state.artKeyed, artSource: state.artSource, slug: state.slug, size: state.size, qty: state.qty,
        design: { ...state.design },
        layers: state.layers.map((l) => ({ ...l })), activeLayer: state.activeLayer,
        view: state.view, flipH: state.flipH, flipV: state.flipV, area: state.area,
      });
    }
    function renderUndoButtons() {
      if (undoBtn) undoBtn.disabled = !history.length;
      if (redoBtn) redoBtn.disabled = !future.length;
    }
    function pushHistory(override) {
      history.push(override || snapshot());
      if (history.length > 30) history.shift();
      future = [];
      renderUndoButtons();
    }
    function applySnapshot(snap) {
      const data = typeof snap === 'string' ? JSON.parse(snap) : snap;
      state.text = data.text || '';
      state.art = data.art || null;
      state.artName = data.artName || '';
      state.artOriginal = data.artOriginal || null;
      state.artKeyed = !!data.artKeyed;
      state.artSource = data.artSource === 'asset' ? 'asset' : (state.art ? 'upload' : null);
      state.slug = data.slug || state.slug;
      state.size = data.size || null;
      state.qty = data.qty || state.qty;
      state.design = { ...defaultDesign(), ...data.design };
      state.layers = Array.isArray(data.layers) && data.layers.length >= 2
        ? data.layers.map((l) => ({ ...l }))
        : defaultLayers(state.art, state.text);
      state.activeLayer = data.activeLayer || (state.art ? 'art' : 'text');
      state.view = data.view === 'flat' ? 'flat' : 'mockup';
      state.flipH = !!data.flipH;
      state.flipV = !!data.flipV;
      // Restore the area the snapshot was taken in, clamped to what this
      // product offers.
      const areas = currentAreas();
      state.area = (data.area && areas.some((a) => a.key === data.area)) ? data.area : areas[0].key;
      if (!state.layers.find((l) => l.id === state.activeLayer)) state.activeLayer = state.layers[0].id;
      // The restored flat state is authoritative for the active area.
      currentAreasMap()[state.area] = snapshotArea(state.area);
      renderAll();
      autoSave();
    }
    function undo() { if (!history.length) return; future.push(snapshot()); applySnapshot(history.pop()); renderUndoButtons(); }
    function redo() { if (!future.length) return; history.push(snapshot()); applySnapshot(future.pop()); renderUndoButtons(); }

    // ---- keyboard nudge (accessibility) ----
    function bindNudge(el) {
      if (!el) return;
      el.tabIndex = 0;
      el.addEventListener("keydown", (e) => {
        const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
        if (!keys.includes(e.key)) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const d = state.design;
        const snap = snapshot();
        if (e.key === "ArrowLeft") d.x -= step;
        if (e.key === "ArrowRight") d.x += step;
        if (e.key === "ArrowUp") d.y -= step;
        if (e.key === "ArrowDown") d.y += step;
        pushHistory(snap);
        applyDesign();
        autoSave();
      });
    }
    bindNudge(artOverlay);
    bindNudge(textOverlay);

    // ---- rotate + scale handles ----
    function bindHandles() {
      if (handleRotate) handleRotate.addEventListener("pointerdown", (e) => {
        const el = activeLayerEl();
        if (!el) return;
        e.preventDefault();
        const snap = snapshot();
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
        const baseRot = state.design.rot;
        try { handleRotate.setPointerCapture(e.pointerId); } catch {}
        const move = (ev) => {
          const ang = Math.atan2(ev.clientY - cy, ev.clientX - cx);
          let deg = baseRot + ((ang - startAngle) * 180) / Math.PI;
          deg = ((deg % 360) + 360) % 360;
          const snapTarget = Math.round(deg / 45) * 45;
          if (Math.abs(deg - snapTarget) < 4) deg = snapTarget;
          state.design.rot = Math.round(deg);
          applyDesign();
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          pushHistory(snap);
          autoSave();
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      });
      if (handleScale) handleScale.addEventListener("pointerdown", (e) => {
        const el = activeLayerEl();
        if (!el) return;
        e.preventDefault();
        const snap = snapshot();
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const baseScale = state.design.scale;
        const baseLen = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
        try { handleScale.setPointerCapture(e.pointerId); } catch {}
        const move = (ev) => {
          const len = Math.hypot(ev.clientX - cx, ev.clientY - cy);
          const newScale = Math.max(0.35, Math.min(3.2, baseScale * (len / baseLen)));
          state.design.scale = Math.round(newScale * 100) / 100;
          applyDesign();
        };
        const up = () => {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          pushHistory(snap);
          autoSave();
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      });
    }
    bindHandles();
    window.addEventListener("resize", () => layoutHandles());

    function bindDrag(el) {
      if (!el) return;
      let drag = null;
      el.addEventListener("pointerdown", (e) => {
        if (el.classList && el.classList.contains("is-nameplate")) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        drag = { startX: e.clientX, startY: e.clientY, baseX: state.design.x, baseY: state.design.y, snapshot: snapshot() };
        state.activeLayer = el === artOverlay ? 'art' : 'text';
        try { el.setPointerCapture(e.pointerId); } catch {}
        if (mockupWrap) mockupWrap.classList.add("is-dragging");
        e.preventDefault();
      });
      el.addEventListener("pointermove", (e) => {
        if (!drag) return;
        const snap = state.design.grid && !e.shiftKey;
        const rawX = drag.baseX + (e.clientX - drag.startX);
        const rawY = drag.baseY + (e.clientY - drag.startY);
        state.design.x = snap ? snapVal(rawX) : Math.round(rawX);
        state.design.y = snap ? snapVal(rawY) : Math.round(rawY);
        applyDesign();
      });
      const end = () => {
        if (!drag) return;
        const dragSnap = drag.snapshot;
        drag = null;
        if (mockupWrap) mockupWrap.classList.remove("is-dragging");
        if (state.design.grid) {
          state.design.x = snapVal(state.design.x);
          state.design.y = snapVal(state.design.y);
          settleSnap(el);
          applyDesign();
        }
        pushHistory(dragSnap);
        renderLayers();
        autoSave();
      };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
    }
    bindDrag(artOverlay);
    bindDrag(textOverlay);

    // ---- background keying (artwork) ----
    function escapeHtml(str) {
      return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    // Key out the border background of an uploaded image: sample the four
    // corners, flood-fill from the edges within a tolerance, then feather
    // the boundary into transparency. Already-transparent artwork is left
    // untouched.
    function keyArtwork(sourceDataURL) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          try {
            const naturalW = img.naturalWidth || 800;
            const naturalH = img.naturalHeight || 800;
            const scale = Math.min(1, 1024 / Math.max(naturalW, naturalH));
            const w = Math.max(1, Math.round(naturalW * scale));
            const h = Math.max(1, Math.round(naturalH * scale));
            const canvas = document.createElement("canvas");
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(img, 0, 0, w, h);
            const imageData = ctx.getImageData(0, 0, w, h);
            const data = imageData.data;

            const inset = Math.max(1, Math.floor(Math.min(w, h) * 0.04));
            const pts = [
              [inset, inset], [w - 1 - inset, inset],
              [inset, h - 1 - inset], [w - 1 - inset, h - 1 - inset],
            ];
            const colors = [];
            for (const [x, y] of pts) {
              const i = (y * w + x) * 4;
              if (data[i + 3] > 16) colors.push([data[i], data[i + 1], data[i + 2]]);
            }
            if (!colors.length) { resolve(sourceDataURL); return; }
            const bg = [0, 1, 2].map((ch) => {
              const vals = colors.map((c) => c[ch]).sort((a, b) => a - b);
              return vals[Math.floor(vals.length / 2)];
            });
            const tol = 26;
            const fade = 24;
            const dist = (r, g, b) => Math.sqrt((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2);

            const visited = new Uint8Array(w * h);
            const queue = [];
            const within = (x, y) => {
              const i = (y * w + x) * 4;
              if (data[i + 3] === 0) return true; // already transparent
              return dist(data[i], data[i + 1], data[i + 2]) < tol;
            };
            const pushIf = (x, y) => {
              if (x < 0 || y < 0 || x >= w || y >= h) return;
              const idx = y * w + x;
              if (visited[idx]) return;
              if (within(x, y)) { visited[idx] = 1; queue.push(idx); }
            };
            for (let x = 0; x < w; x++) { pushIf(x, 0); pushIf(x, h - 1); }
            for (let y = 0; y < h; y++) { pushIf(0, y); pushIf(w - 1, y); }
            let qi = 0;
            while (qi < queue.length) {
              const idx = queue[qi++];
              const x = idx % w, y = Math.floor(idx / w);
              pushIf(x + 1, y); pushIf(x - 1, y); pushIf(x, y + 1); pushIf(x, y - 1);
            }
            for (let idx = 0; idx < w * h; idx++) {
              if (!visited[idx]) continue;
              const i = idx * 4;
              if (data[i + 3] === 0) continue;
              const d = dist(data[i], data[i + 1], data[i + 2]);
              data[i + 3] = Math.round(d <= tol ? 0 : 255 * Math.max(0, Math.min(1, 1 - (d - tol) / fade)));
            }
            ctx.putImageData(imageData, 0, 0);
            resolve(canvas.toDataURL("image/png"));
          } catch { resolve(sourceDataURL); }
        };
        img.onerror = () => resolve(sourceDataURL);
        img.src = sourceDataURL;
      });
    }

    // ---- preview mockups modal ----
    let previewOverlay = null;
    let previewTrigger = null;

    function relatedProducts(p, n) {
      if (!p) return [];
      const used = new Set([p.slug]);
      const sameCat = CAT.filter((q) => !used.has(q.slug) && q.category === p.category);
      const sameSupplier = CAT.filter((q) => !used.has(q.slug) && q.supplier === p.supplier && !sameCat.some((q) => q.slug === q.slug));
      const rest = CAT.filter((q) => !used.has(q.slug) && !sameCat.some((q) => q.slug === q.slug) && !sameSupplier.some((q) => q.slug === q.slug));
      return [...sameCat, ...sameSupplier, ...rest].slice(0, n);
    }

    // ---- builtin asset library ----
    let libraryOverlay = null;
    let libraryTrigger = null;

    function closeLibrary() {
      if (!libraryOverlay) return;
      const overlay = libraryOverlay;
      libraryOverlay = null;
      const trigger = libraryTrigger;
      libraryTrigger = null;
      overlay.remove();
      if (trigger && trigger.focus) trigger.focus();
    }

    function openLibrary(tool) {
      const items = LIBRARIES[tool];
      if (!items) return;
      closePreview();
      libraryTrigger = toolBtns.find((b) => b.dataset.studioTool === tool) || null;
      const title = tool === 'patterns' ? 'Patterns' : tool === 'clipart' ? 'Clipart' : 'Stock assets';
      const overlay = document.createElement("div");
      overlay.className = "studio-library";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", `${title} — asset library`);
      overlay.innerHTML = `
        <div class="studio-library-card">
          <div class="studio-library-head">
            <h2 class="studio-library-title" id="studio-library-title">${title}</h2>
            <button type="button" class="studio-library-close" data-studio-library-close aria-label="Close library">Close</button>
          </div>
          <div class="studio-library-grid" data-studio-library-grid role="list">
            ${items.map((a) => `<button type="button" class="studio-library-item" role="listitem" data-library-item="${escapeHtml(a.id)}" aria-label="${escapeHtml(a.name)}">
              <img class="studio-library-thumb" src="${a.src}" alt="" loading="lazy" />
              <span class="studio-library-item-name">${escapeHtml(a.name)}</span>
            </button>`).join("")}
          </div>
          <p class="studio-library-foot">Click an asset to replace the artwork</p>
        </div>`;
      document.body.appendChild(overlay);
      libraryOverlay = overlay;

      const closeBtn = overlay.querySelector("[data-studio-library-close]");
      closeBtn.addEventListener("click", () => closeLibrary());
      overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLibrary(); });
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { closeLibrary(); return; }
        if (e.key === "Tab") {
          const focusables = overlay.querySelectorAll("button");
          if (focusables.length < 2) return;
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
          else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
        }
      });

      overlay.querySelector("[data-studio-library-grid]").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-library-item]");
        if (!btn) return;
        const asset = items.find((a) => a.id === btn.dataset.libraryItem);
        if (asset) useAsset(tool, asset);
      });

      const first = overlay.querySelector("[data-library-item]");
      if (first) first.focus();
    }

    function useAsset(tool, asset) {
      pushHistory();
      state.art = asset.src;
      state.artName = asset.name;
      state.artOriginal = asset.src;
      state.artKeyed = true; // builtins are already clean — no keying pass needed
      state.artSource = 'asset';
      state.layers = state.layers.map((l) => (l.id === 'art' ? { ...l, visible: true, locked: false } : l));
      state.activeLayer = 'art';
      closeLibrary();
      activeRail(tool);
      renderAll();
      autoSave();
      toast(`${asset.name} applied — replacing the artwork`);
      const art = activeLayerEl();
      if (art && art.focus) art.focus();
    }

    function closePreview() {
      if (!previewOverlay) return;
      const overlay = previewOverlay;
      previewOverlay = null;
      overlay.remove();
      if (previewTrigger) previewTrigger.focus();
      previewTrigger = null;
    }

    function openPreview() {
      if (previewOverlay) return;
      const p = cur();
      if (!p) { toast("Pick a product first"); return; }
      const related = relatedProducts(p, 3);
      if (!related.length) return;
      previewTrigger = previewBtn;
      const wrapW = mockupWrap ? mockupWrap.clientWidth : 0;
      const overlay = document.createElement("div");
      overlay.className = "studio-preview-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Design preview on mockups");
      overlay.innerHTML = `
        <div class="studio-preview-card-wrap">
          <div class="studio-preview-head">
            <strong class="studio-preview-head-title">Preview · ${escapeHtml(p.name)}</strong>
            <button type="button" class="studio-preview-close" data-studio-preview-close>Close</button>
          </div>
          <div class="studio-preview-grid">
            ${related.map((card) => `
              <div class="studio-preview-card">
                <div class="studio-preview-stage" data-studio-preview-stage>
                  <img class="studio-mockup" src="${card.slug === p.slug ? colorImage(p) : (card.studioImage || card.image)}" alt="${escapeHtml(card.name)}" loading="lazy" />
                  <span class="studio-preview-safe" hidden></span>
                  <span class="studio-preview-empty">${state.art || state.text ? "" : "Add a design to preview it here"}</span>
                </div>
                <div class="studio-preview-foot">
                  <div><strong>${escapeHtml(card.name)}</strong><span>From ${money(sizePrice(card, null) * 100)} CAD</span></div>
                  <button type="button" class="studio-preview-use" data-studio-preview-use="${escapeHtml(card.slug)}">Use this</button>
                </div>
              </div>`).join("")}
          </div>
        </div>`;
      document.body.appendChild(overlay);
      previewOverlay = overlay;

      const close = () => closePreview();
      const closeBtn = overlay.querySelector("[data-studio-preview-close]");
      closeBtn.addEventListener("click", close);
      overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { close(); return; }
        if (e.key === "Tab") {
          const focusables = overlay.querySelectorAll("button, [href]");
          if (focusables.length < 2) return;
          const first = focusables[0], last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
          else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
        }
      });
      overlay.querySelectorAll("[data-studio-preview-use]").forEach((btn) => {
        btn.addEventListener("click", () => {
          flushActiveArea();
          state.slug = btn.dataset.studioPreviewUse;
          state.size = null;
          const areas = currentAreas();
          const target = areas.some((a) => a.key === state.area) ? state.area : areas[0].key;
          state.area = target;
          const snap = currentAreasMap()[target];
          if (snap) restoreFlatFrom(snap);
          else currentAreasMap()[target] = snapshotArea(target);
          closePreview();
          renderAll();
          autoSave();
          toast(`Now designing ${cur().name}`);
        });
      });

      // Render the design into each card, scaled to the card size.
      requestAnimationFrame(() => {
        overlay.querySelectorAll("[data-studio-preview-stage]").forEach((stage, i) => {
          const cardProduct = related[i];
          if (!cardProduct) return;
          const area = designAreaOf(cardProduct, state.area);
          const areaCx = area.left + area.width / 2;
          const areaCy = area.top + area.height / 2;
          const w = stage.clientWidth;
          const ratio = wrapW ? w / wrapW : 1;
          const d = state.design;
          const tx = Math.round(d.x * ratio);
          const ty = Math.round(d.y * ratio);
          const safe = stage.querySelector(".studio-preview-safe");
          if (safe) {
            safe.style.left = `${area.left}%`;
            safe.style.top = `${area.top}%`;
            safe.style.width = `${area.width}%`;
            safe.style.height = `${area.height}%`;
            safe.style.transform = "none";
            safe.hidden = !d.safeZone;
          }
          const empty = stage.querySelector(".studio-preview-empty");
          if (state.art) {
            const img = document.createElement("img");
            img.src = state.art;
            img.className = "studio-preview-design-img" + (state.artKeyed ? " is-keyed" : "");
            img.alt = "Your design";
            img.style.left = `${areaCx}%`;
            img.style.top = `${areaCy}%`;
            img.style.maxWidth = `${Math.min(42, area.width * 0.92)}%`;
            img.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${d.rot}deg) scale(${d.scale})`;
            stage.appendChild(img);
            if (empty) empty.hidden = true;
            if (state.text) {
              const pill = document.createElement("span");
              pill.className = "studio-preview-text is-nameplate";
              pill.textContent = state.text.toUpperCase();
              pill.style.left = `${areaCx}%`;
              pill.style.top = "";
              pill.style.transform = "translateX(-50%)";
              pill.style.fontFamily = d.font || "Arial, Helvetica, sans-serif";
              pill.style.color = d.textColor || "#ffffff";
              pill.style.letterSpacing = d.letterSpacing || "0.04em";
              stage.appendChild(pill);
            }
          } else if (state.text) {
            const pill = document.createElement("span");
            pill.className = "studio-preview-text";
            pill.textContent = state.text.toUpperCase();
            pill.style.left = `${areaCx}%`;
            pill.style.top = `${areaCy}%`;
            pill.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${d.rot}deg) scale(${d.scale})`;
            pill.style.fontFamily = d.font || "Arial, Helvetica, sans-serif";
            pill.style.color = d.textColor || "#ffffff";
            pill.style.letterSpacing = d.letterSpacing || "0.04em";
            stage.appendChild(pill);
            if (empty) empty.hidden = true;
          }
        });
      });
      closeBtn.focus();
    }

    function renderStep() {
      steps.forEach((btn, i) => {
        const n = i + 1;
        btn.classList.toggle("is-active", n === state.step);
        btn.classList.toggle("is-done", n < state.step);
        if (n === state.step) btn.setAttribute("aria-current", "step");
        else btn.removeAttribute("aria-current");
      });
      stepBodies.forEach((body) => { body.hidden = Number(body.dataset.studioStepBody) !== state.step; });
    }
    function renderHead() {
      const p = cur();
      if (kickerEl) kickerEl.textContent = `Step ${state.step} of 4 · ${["Design", "Quantity", "Proof", "Review"][state.step - 1]}`;
      if (titleEl) titleEl.textContent = !p ? "Pick a product" : state.step === 1 ? `Design your ${p.name}` : state.step === 2 ? "How many?" : state.step === 3 ? "Your proof — free preview" : "Ready to order?";
      if (subEl) subEl.textContent = !p ? "Pick a product, then upload artwork or add text." : state.step === 1 ? "Pick a product, then upload artwork or add text." : state.step === 2 ? "Add to your order — bulk discounts kick in at scale." : state.step === 3 ? "The exact garment, in the picked color, with your design — free." : "Check everything over, then add to cart.";
      if (nextBtn) nextBtn.textContent = state.step === 4 ? "Add to cart →" : "Next →";
    }
    function syncViewSeg() {
      viewBtns.forEach((v) => {
        const on = v.dataset.studioView === state.view;
        v.classList.toggle("is-active", on);
        v.setAttribute("aria-pressed", String(on));
      });
    }

    function renderStage() {
      const p = cur();
      // Show the blank product image (no branding, no mockups over it) so the
      // customer can design a fresh product.
      if (mockupImg) {
        if (p) {
          const src = colorImage(p);
          if (mockupImg.getAttribute("src") !== src) mockupImg.src = src;
          if (mockupImg.alt !== p.name) mockupImg.alt = p.name;
          mockupImg.hidden = false;
        } else {
          if (mockupImg.getAttribute("src") !== "") mockupImg.removeAttribute("src");
          if (mockupImg.alt !== "") mockupImg.alt = "";
          mockupImg.hidden = true;
        }
      }
      if (stageTag) stageTag.textContent = p ? `${areaLabel()} · ${p.tag || "Print Geek"}` : "Pick a product to begin";
      renderAreaButtons();
      if (state.art) {
        artOverlay.src = state.art;
        artOverlay.hidden = false;
      } else {
        artOverlay.hidden = true;
      }
      if (state.text) {
        textOverlay.textContent = state.text.toUpperCase();
        textOverlay.hidden = false;
      } else {
        textOverlay.hidden = true;
      }
      if (artNameEl) {
        const prefix = state.artSource === 'asset' ? 'Library' : 'Uploaded';
        artNameEl.textContent = state.artName ? `${prefix} · ${state.artName}` : "";
        artNameEl.hidden = !state.artName;
      }
      if (studio) studio.classList.toggle("is-flat", state.view === "flat");
      syncViewSeg();
      renderLayers();
      updateDpiBadge();
      applyDesign();
    }
    // Mark the matching font-style chip and text-color swatch active.
    function syncCombos() {
      if (!fontCombos.length) return;
      fontCombos.forEach((chip) => {
        const on = chip.dataset.font === state.design.font && chip.dataset.spacing === state.design.letterSpacing;
        chip.classList.toggle("is-active", !!on);
        chip.setAttribute("aria-checked", String(!!on));
      });
    }
    function syncTextColors() {
      if (!textColorSwatches.length) return;
      textColorSwatches.forEach((sw) => {
        const on = sw.dataset.color === state.design.textColor;
        sw.classList.toggle("is-active", !!on);
        sw.setAttribute("aria-checked", String(!!on));
      });
    }
    function renderPanel() {
      const p = cur();
      const size = sizeFor(p);
      const { unit, total, discount } = compute();
      syncProductSelect();
      syncSizeOptions();
      syncColorOptions();
      if (state.step === 1) {
        if (textInput && textInput.value !== state.text) textInput.value = state.text;
        if (fontSelect && fontSelect.value !== state.design.font) fontSelect.value = state.design.font;
        syncCombos();
        syncTextColors();
      }
      if (qtyNum && qtyNum.value !== String(state.qty)) qtyNum.value = String(state.qty);
      if (state.step === 2) {
        if (bulkEl) {
          if (!p) {
            bulkEl.innerHTML = "";
          } else {
            const tiers = p.bulkTiers || [];
            const next = tiers.find((t) => state.qty < t.minQty);
            if (next) {
              bulkEl.innerHTML = `<strong>Add ${next.minQty - state.qty} more to unlock ${(next.discount * 100).toFixed(0)}% off</strong>`;
            } else {
              bulkEl.innerHTML = `<strong>${discount > 0 ? `Best bulk tier applied — ${(discount * 100).toFixed(0)}% off` : "Best tier unlocked"}</strong>`;
            }
          }
        }
      }
      if (state.step === 3) {
        // The free proof — keep it in sync with the design, regenerating
        // when the text, artwork, color or transform changed since it was cut.
        const stale = state.proof && state.proofAt !== proofContext();
        if (state.proof && !stale) renderProofPanel();
        else if (!proofGenerating && (state.text || state.art) && p) generateProof();
        else renderProofPanel();
      }
      if (state.step === 4) {
        // Keep the proof visible in the review step.
        renderProofPanel();
        const designLabel = state.art
          ? (state.artSource === 'asset'
            ? `Library · ${state.artName}`
            : (state.text ? `Uploaded artwork + “${state.text}”` : "Uploaded artwork"))
          : (state.text || "Untitled design");
        if (reviewEls.product) reviewEls.product.textContent = p ? p.name : "—";
        if (reviewEls.size) reviewEls.size.textContent = size;
        if (reviewEls.design) reviewEls.design.textContent = designLabel;
        if (reviewEls.qty) reviewEls.qty.textContent = String(state.qty);
        if (reviewEls.unit) reviewEls.unit.textContent = `${money(unit * 100)} CAD`;
        if (reviewEls.total) reviewEls.total.textContent = `${money(total * 100)} CAD`;
      }
      if (totalEl) totalEl.textContent = `${money(total * 100)} CAD`;
      if (perEl) perEl.textContent = `${money(unit * 100)} CAD / unit`;
    }
    function renderAll() {
      renderStep();
      renderHead();
      renderStage();
      renderPanel();
    }

    function saveDesign() {
      persist(false);
    }
    function nextStep() {
      if (state.step === 4) {
        const p = cur();
        if (!p) { toast("Pick a product first"); return; }
        // Carry the design through the whole flow — the label is what the
        // review step shows; the order and cart both read from it.
        const designLabel = state.art
          ? (state.artSource === 'asset'
            ? `Library · ${state.artName}`
            : (state.text ? `Uploaded artwork + “${state.text}”` : "Uploaded artwork"))
          : (state.text || "Untitled design");
        addToCart(state.slug, state.qty, {
          size: sizeFor(p), name: p.name, color: state.color, colorName: colorNameFor(p),
          design: {
            label: designLabel,
            text: state.text || null,
            artName: state.artName || null,
            artSource: state.artSource || null,
            art: state.art || null,
            layers: state.layers.length,
            scale: state.design.scale,
            rot: state.design.rot,
            font: state.design.font,
            textColor: state.design.textColor || null,
            letterSpacing: state.design.letterSpacing || null,
            flipH: state.flipH,
            flipV: state.flipV,
            proofImage: state.proof || null,
          },
        });
        return;
      }
      state.step += 1;
      renderAll();
      autoSave();
    }
    function goStep(n) {
      state.step = n;
      renderAll();
    }
    function toolClick(tool) {
      if (tool === 'uploads') {
        activeRail(tool);
        artInput && artInput.click();
        return;
      }
      if (tool === 'text') {
        activeRail(tool);
        textInput && textInput.focus();
        return;
      }
      if (tool === 'quick') {
        activeRail(tool);
        if (quickPop) quickPop.hidden = !quickPop.hidden;
        return;
      }
      if (tool === 'patterns' || tool === 'clipart' || tool === 'stock') {
        activeRail(tool);
        openLibrary(tool);
        return;
      }
      goStep(1);
      toolBtns.forEach((b) => b.classList.toggle("is-lit", b.dataset.studioTool === tool));
    }
    function activeRail(tool) {
      toolBtns.forEach((b) => b.classList.toggle("is-lit", b.dataset.studioTool === tool));
    }

    // ---- events ----
    productSelect?.addEventListener("change", () => {
      pushHistory();
      flushActiveArea();
      state.slug = productSelect.value;
      state.size = null;
      const areas = currentAreas();
      const target = areas.some((a) => a.key === state.area) ? state.area : areas[0].key;
      state.area = target;
      const snap = currentAreasMap()[target];
      if (snap) restoreFlatFrom(snap);
      else currentAreasMap()[target] = snapshotArea(target); // keep the design
      renderAll();
      autoSave();
    });
    textInput?.addEventListener("input", () => {
      state.text = textInput.value;
      const textLayer = state.layers.find((l) => l.id === 'text');
      if (textLayer && textInput.value.trim()) textLayer.visible = true;
      if (!state.art && textInput.value.trim()) state.activeLayer = 'text';
      renderAll();
      autoSave();
    });
    fontSelect?.addEventListener("change", () => {
      state.design.font = fontSelect.value;
      renderAll();
      autoSave();
    });
    fontCombos.forEach((chip) => chip.addEventListener("click", () => {
      pushHistory();
      state.design = { ...state.design, font: chip.dataset.font, letterSpacing: chip.dataset.spacing };
      if (fontSelect) fontSelect.value = chip.dataset.font;
      renderAll();
      autoSave();
    }));
    textColorSwatches.forEach((sw) => sw.addEventListener("click", () => {
      pushHistory();
      state.design = { ...state.design, textColor: sw.dataset.color };
      renderAll();
      autoSave();
    }));
    sizeSelect?.addEventListener("change", () => {
      pushHistory();
      state.size = sizeSelect.value;
      renderAll();
      autoSave();
    });
    colorRow?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-studio-color-id]");
      if (btn) setColor(btn.dataset.studioColorId);
    });
    qtyNum?.addEventListener("change", () => {
      pushHistory();
      state.qty = Math.max(1, Number(qtyNum.value) || 1);
      renderAll();
      autoSave();
    });
    $("[data-studio-qty-minus]", studio)?.addEventListener("click", () => {
      pushHistory();
      state.qty = Math.max(1, state.qty - 1);
      renderAll();
      autoSave();
    });
    $("[data-studio-qty-plus]", studio)?.addEventListener("click", () => {
      pushHistory();
      state.qty += 1;
      renderAll();
      autoSave();
    });
    steps?.forEach((btn) => btn?.addEventListener("click", () => {
      const n = Number(btn.dataset.studioStep);
      if (n) { state.step = n; renderAll(); }
    }));

    nextBtn?.addEventListener("click", nextStep);
    saveBtn?.addEventListener("click", saveDesign);
    publishBtn?.addEventListener("click", () => {
      const p = cur();
      if (!p) return;
      // Same design carried into the cart — the label is what the review shows.
      const designLabel = state.art
        ? (state.artSource === 'asset'
          ? `Library · ${state.artName}`
          : (state.text ? `Uploaded artwork + “${state.text}”` : "Uploaded artwork"))
        : (state.text || "Untitled design");
      addToCart(state.slug, state.qty, {
        size: sizeFor(p), name: p.name, color: state.color, colorName: colorNameFor(p),
        design: {
          label: designLabel, text: state.text || null, artName: state.artName || null,
          artSource: state.artSource || null, art: state.art || null, layers: state.layers.length,
          scale: state.design.scale, rot: state.design.rot,
          font: state.design.font,
          flipH: state.flipH, flipV: state.flipV,
          proofImage: state.proof || null,
        },
      });
      toast("Design published — added to your cart");
    });

    toolBtns.forEach((b) => b.addEventListener("click", () => toolClick(b.dataset.studioTool)));
    viewBtns.forEach((b) => b.addEventListener("click", () => {
      pushHistory();
      state.view = b.dataset.studioView === 'flat' ? 'flat' : 'mockup';
      viewBtns.forEach((v) => {
        const on = v === b;
        v.classList.toggle("is-active", on);
        v.setAttribute("aria-pressed", String(on));
      });
      renderAll();
      autoSave();
    }));

    undoBtn?.addEventListener("click", undo);
    redoBtn?.addEventListener("click", redo);
    flipHBtn?.addEventListener("click", () => { pushHistory(); state.flipH = !state.flipH; applyDesign(); autoSave(); });
    flipVBtn?.addEventListener("click", () => { pushHistory(); state.flipV = !state.flipV; applyDesign(); autoSave(); });
    alignBtn?.addEventListener("click", () => { pushHistory(); state.design.x = 0; state.design.y = 0; applyDesign(); autoSave(); });
    replaceBtn?.addEventListener("click", () => artInput?.click());
    uploadTrigger?.addEventListener("click", () => artInput?.click());
    dropzone?.addEventListener("click", () => artInput?.click());

    quickChips.forEach((chip) => chip.addEventListener("click", () => {
      pushHistory();
      state.text = chip.dataset.quickPreset || "";
      // Ready-to-use quotes — each chip also carries a styled font + spacing.
      const presetFont = chip.dataset.presetFont;
      const presetSpacing = chip.dataset.presetSpacing;
      if (presetFont) state.design = { ...state.design, font: presetFont };
      if (presetSpacing) state.design = { ...state.design, letterSpacing: presetSpacing };
      if (textInput) textInput.value = state.text;
      const textLayer = state.layers.find((l) => l.id === 'text');
      if (textLayer) textLayer.visible = true;
      if (!state.art) state.activeLayer = 'text';
      if (quickPop) quickPop.hidden = true;
      renderAll();
      autoSave();
    }));
    if (quickPop) {
      quickPop.addEventListener("click", (e) => { if (e.target === quickPop) quickPop.hidden = true; });
    }
    document.addEventListener("click", (e) => {
      if (!quickPop || quickPop.hidden) return;
      if (quickPop.contains(e.target)) return;
      if (toolBtns.some((b) => b.contains(e.target))) return;
      quickPop.hidden = true;
    });

    // Drag & drop artwork onto the stage.
    if (mockupWrap) {
      let dragDepth = 0;
      mockupWrap.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth += 1; mockupWrap.classList.add("is-drop"); });
      mockupWrap.addEventListener("dragover", (e) => e.preventDefault());
      mockupWrap.addEventListener("dragleave", () => { dragDepth = Math.max(0, dragDepth - 1); if (dragDepth === 0) mockupWrap.classList.remove("is-drop"); });
      mockupWrap.addEventListener("drop", (e) => {
        e.preventDefault();
        dragDepth = 0;
        mockupWrap.classList.remove("is-drop");
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleArtFile(f);
      });
    }

    // Layer list interactions: select, visibility, lock, drag-reorder.
    if (layerList) {
      layerList.addEventListener("click", (e) => {
        const eye = e.target.closest("[data-layer-eye]");
        const lock = e.target.closest("[data-layer-lock]");
        const row = e.target.closest(".studio-layer");
        if (eye) { toggleLayer(eye.dataset.layerEye, "visible"); return; }
        if (lock) { toggleLayer(lock.dataset.layerLock, "locked"); return; }
        if (row) { state.activeLayer = row.dataset.layer || state.activeLayer; renderLayers(); applyDesign(); }
      });
      let draggedLayer = null;
      layerList.addEventListener("dragstart", (e) => {
        const row = e.target.closest(".studio-layer");
        if (!row) return;
        draggedLayer = row.dataset.layer;
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", draggedLayer);
        row.classList.add("is-dragging");
      });
      layerList.addEventListener("dragover", (e) => {
        e.preventDefault();
        const row = e.target.closest(".studio-layer");
        if (row) row.classList.add("studio-layer-drop");
      });
      layerList.addEventListener("dragleave", (e) => {
        const row = e.target.closest(".studio-layer");
        if (row) row.classList.remove("studio-layer-drop");
      });
      layerList.addEventListener("drop", (e) => {
        e.preventDefault();
        const row = e.target.closest(".studio-layer");
        if (row && draggedLayer && row.dataset.layer !== draggedLayer) moveLayer(draggedLayer, row.dataset.layer);
        layerList.querySelectorAll(".studio-layer-drop").forEach((el) => el.classList.remove("studio-layer-drop"));
      });
      layerList.addEventListener("dragend", () => {
        draggedLayer = null;
        layerList.querySelectorAll(".studio-layer-drop").forEach((el) => el.classList.remove("studio-layer-drop"));
      });
    }

    // Slider snapshots: capture the pre-drag state on the first input, then
    // push it on change so undo restores the real start position.
    let pendingSlider = null;
    function sliderInput(el, prop, applyFn) {
      el?.addEventListener("input", () => {
        if (pendingSlider === null) pendingSlider = snapshot();
        applyFn();
      });
      el?.addEventListener("change", () => {
        if (pendingSlider) pushHistory(pendingSlider);
        pendingSlider = null;
        autoSave();
      });
    }
    sliderInput(scaleInput, "scale", () => { state.design.scale = Number(scaleInput.value) || 1; applyDesign(); });
    sliderInput(rotateInput, "rot", () => { state.design.rot = Number(rotateInput.value) || 0; applyDesign(); });
    resetBtn?.addEventListener("click", () => { state.design = defaultDesign(); renderAll(); autoSave(); toast("Design reset"); });
    safeToggle?.addEventListener("click", () => { state.design.safeZone = !state.design.safeZone; applyDesign(); autoSave(); });
    clearBtn?.addEventListener("click", () => {
      pushHistory();
      state.text = ""; state.art = null; state.artName = "";
      state.artOriginal = null; state.artKeyed = false;
      state.design = defaultDesign();
      state.layers = defaultLayers(null, "");
      state.activeLayer = "art";
      state.flipH = false; state.flipV = false;
      if (textInput) textInput.value = "";
      if (artInput) artInput.value = "";
      renderAll();
      autoSave();
      toast("Design cleared");
    });
    gridToggle?.addEventListener("click", () => { state.design.grid = !state.design.grid; applyDesign(); autoSave(); });
    previewBtn?.addEventListener("click", () => { closeLibrary(); openPreview(); });
    artInput?.addEventListener("change", () => {
      const f = artInput.files && artInput.files[0];
      if (f) handleArtFile(f);
    });
    artOverlay?.addEventListener("load", updateDpiBadge);
    keyToggle?.addEventListener("click", async () => {
      if (!state.art) return;
      if (state.artKeyed) {
        pushHistory();
        state.art = state.artOriginal || state.art;
        state.artKeyed = false;
        toast("Background restored");
      } else {
        if (!state.artOriginal) {
          toast("Re-upload the artwork to remove its background");
          return;
        }
        pushHistory();
        keyToggle.disabled = true;
        keyToggle.textContent = "Keying…";
        state.art = await keyArtwork(state.artOriginal);
        state.artKeyed = true;
        toast("Background keyed");
      }
      renderAll();
      autoSave();
    });

    renderAll();
  }

  // ---------- FAQ ----------
  function initFAQ() {
    $$(".faq-item").forEach((item) => {
      const q = $(".faq-q", item);
      q?.addEventListener("click", () => item.classList.toggle("is-open"));
    });
  }

  // ---------- Nav search ----------
  function initNav() {
    const btn = $("[data-nav-search]");
    const row = $("[data-nav-search-row]");
    btn?.addEventListener("click", () => {
      if (!row) return;
      row.hidden = !row.hidden;
      if (!row.hidden) $("[data-search-input]")?.focus();
    });
  }

  // Drawer (mobile) — toggled by the hamburger; closes on Esc or link click.
  function initDrawer() {
    const btn = $("[data-nav-hamburger]");
    const drawer = $("[data-nav-drawer]");
    if (!btn || !drawer) return;
    const close = () => {
      drawer.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Open menu");
    };
    const toggle = () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (!open) btn.focus();
    };
    btn.addEventListener("click", toggle);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.hidden) { close(); btn.focus(); }
    });
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  }

  // ---------- Contact form ----------
  function initContactForm() {
    const form = $("#contact-form");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const button = form.querySelector("button[type=submit]");
      if (button) button.disabled = true;
      const payload = {
        firstName: $("#cf-first")?.value?.trim(),
        lastName: $("#cf-last")?.value?.trim(),
        email: $("#cf-email")?.value?.trim(),
        subject: $("#cf-subject")?.value?.trim(),
        message: $("#cf-message")?.value?.trim(),
      };
      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.ok) {
          form.innerHTML = `<div class="cart-empty"><h2>Message sent</h2><p>We&rsquo;ll get back to you soon — thanks for reaching out.</p><a href="/" class="btn btn-primary">Back home →</a></div>`;
        } else {
          if (button) button.disabled = false;
          toast(json.error || "Could not send your message");
        }
      } catch {
        if (button) button.disabled = false;
        toast("Could not send your message");
      }
    });
  }

  // ---------- Newsletter form ----------
  function initNewsletter() {
    $$(".footer-news-form").forEach((form) => {
      if (form.dataset.wired) return;
      form.dataset.wired = "1";
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = form.querySelector("input[name=email]")?.value?.trim();
        if (!email) return;
        try {
          const res = await fetch("/api/newsletter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          const json = await res.json();
          if (json.ok) { toast("You're on the list — 10% off your first order"); form.reset(); }
          else toast(json.error || "Could not sign you up");
        } catch { toast("Could not sign you up"); }
      });
    });
  }

  // ---------- Track form ----------
  function initTrackForm() {
    const form = $("#track-form");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = $("#track-input").value.trim();
      const result = $("#track-result");
      if (!id) return;
      result.hidden = false;
      result.innerHTML = `<strong>${id.toUpperCase()}</strong><p>Checking our order records…</p>`;
      try {
        const res = await fetch(`/api/track?id=${encodeURIComponent(id)}`);
        const json = await res.json();
        if (!json.found) {
          result.innerHTML = `<strong>${id.toUpperCase()}</strong><p>No order found for that number. Check the order number and try again.</p>`;
          return;
        }
        const method = json.method === "paypal" ? "PayPal" : "Stripe";
        const statusLabel = json.status === "demo" ? "Demo order — recorded" : json.status;
        result.innerHTML = `<strong>${json.id}</strong><p>${statusLabel} · ${method} · $${Number(json.total).toFixed(2)} CAD</p><p class="track-note">Orders are checked in the next step of the pipeline (Printful webhook ingest). We'll send tracking after print.</p>`;
      } catch {
        result.innerHTML = `<strong>${id.toUpperCase()}</strong><p>Could not reach the order service — try again.</p>`;
      }
    });
  }

  // ---------- Checkout form ----------
  function initCheckout() {
    const form = $("#checkout-form");
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const lines = readCart();
      if (lines.length === 0) { toast("Your cart is empty — add a product first"); return; }
      const email = $("#co-email").value.trim();
      if (!email) { toast("Please enter your email"); return; }
      const customer = {
        firstName: $("#co-first").value.trim(),
        lastName: $("#co-last").value.trim(),
        address1: $("#co-address").value.trim(),
        city: $("#co-city").value.trim(),
        province: $("#co-province").value,
        zip: $("#co-zip").value.trim(),
        phone: $("#co-phone").value.trim(),
      };
      const items = lines.map((line) => {
        const s = cartLineSummary(line);
        return {
          slug: line.slug, name: s?.name, qty: line.qty, size: line.size,
          colorName: line.colorName || null,
          unit: s?.unit || 0, total: s?.total || 0,
          design: line.design?.label || null,
          designArt: line.design?.art || null,
          designText: line.design?.text || null,
          designFont: line.design?.font || null,
          proofImage: line.design?.proofImage || null,
        };
      });
      const subtotal = items.reduce((sum, i) => sum + i.total, 0);
      const tax = estimateTax(subtotal);
      const total = subtotal + tax;
      const method = $('input[name="method"]:checked')?.value || "stripe";
      const body = { items, email, customer, cartTotal: total, method };
      const submit = $("#checkout-submit");
      submit.disabled = true;
      submit.textContent = "Processing…";
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (json.ok && json.demo) {
          toast("Order recorded — demo mode");
          window.location.href = `/order?id=${json.id}`;
        } else if (json.ok && json.url) {
          window.location.href = json.url;
        } else {
          submit.disabled = false;
          submit.textContent = "Pay securely →";
          toast(json.error || "Checkout failed — try again");
        }
      } catch (err) {
        submit.disabled = false;
        submit.textContent = "Pay securely →";
        toast("Network error — try again");
      }
    });

    // Reflect the selected payment method in the secure note
    const secureNote = $(".checkout-secure");
    const methodRadios = $$('input[name="method"]', form);
    function syncMethodNote() {
      const m = $('input[name="method"]:checked', form)?.value || "stripe";
      if (secureNote) {
        secureNote.innerHTML = m === "paypal"
          ? "🔒 Secured by PayPal · Nothing charges until you confirm"
          : "🔒 Secured by Stripe · Nothing charges until you confirm";
      }
    }
    methodRadios.forEach((r) => r.addEventListener("change", syncMethodNote));
    syncMethodNote();

    // populate order summary on checkout page
    const linesEl = $("#checkout-lines");
    if (linesEl) {
      const lines = readCart();
      const subtotalEl = $("#co-subtotal");
      const taxEl = $("#co-tax");
      const totalEl = $("#co-total");
      if (lines.length === 0) {
        linesEl.innerHTML = `<p style="color:var(--ink-soft);margin:0 0 .6rem">Your cart is empty — <a href="/shop">add a product</a> first.</p>`;
        if (subtotalEl) subtotalEl.textContent = "$0.00";
        if (taxEl) taxEl.textContent = "$0.00";
        if (totalEl) totalEl.textContent = "$0.00 CAD";
      } else {
        linesEl.innerHTML = lines.map((line) => {
          const s = cartLineSummary(line);
          return `<div class="cl-item"><span>${s.name} ×${line.qty}${s.colorName ? ` · ${s.colorName}` : ""}</span><span>${money(s.total * 100)} CAD</span></div>`;
        }).join("");
        const subtotal = lines.reduce((sum, line) => { const s = cartLineSummary(line); return sum + (s?.total || 0); }, 0);
        const tax = estimateTax(subtotal);
        const total = subtotal + tax;
        if (subtotalEl) subtotalEl.textContent = `${money(subtotal * 100)} CAD`;
        if (taxEl) taxEl.textContent = `${money(tax * 100)} CAD`;
        if (totalEl) totalEl.textContent = `${money(total * 100)} CAD`;
      }
    }
  }

  // ---------- Boot ----------
  // The catalog slug/name/image table is injected into the page as window.__MM_CATALOG__
  refreshCount();
  renderCartPage();
  initProductPage();
  initGallery();
  initStudio();
  initFAQ();
  initNav();
  initDrawer();
  initContactForm();
  initNewsletter();
  initTrackForm();
  initCheckout();
})();

