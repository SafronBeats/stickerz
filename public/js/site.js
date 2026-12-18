// MakeMerch — site JS: cart, studio, checkout, FAQ, search, forms.
(function () {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const cartKey = "mm_cart_v1";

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
    const key = `${slug}:${meta.size || ""}:${meta.finish || ""}`;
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

  // Size-specific retail price — matches the server-side fallback formula.
  function sizePrice(p, size) {
    if (!p) return 0;
    const map = p.sizePrices;
    if (map) {
      if (size && map[size] !== undefined) return map[size];
      return Math.min(...Object.values(map));
    }
    return Math.ceil(p.basePrice * p.margin * 2) / 2;
  }

  function cartLineSummary(line) {
    const p = catalogEntry(line.slug);
    if (!p) return null;
    const base = p.basePrice;
    const retail = sizePrice(p, line.size);
    const discount = bulkDiscount(p.bulkTiers, line.qty);
    const unit = retail * (1 - discount);
    return {
      slug: p.slug,
      name: p.name,
      image: p.image || "/assets/placeholder.svg",
      qty: line.qty,
      qtyLabel: line.size ? `Size ${line.size}` : p.sizesNote,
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
      if (!s) return "";
      return `<div class="cart-line" data-line="${i}">
        <img class="cart-line-img" src="${s.image}" alt="${s.name}" loading="lazy" />
        <div class="cart-line-info">
          <h3 class="cart-line-name">${s.name}</h3>
          <p class="cart-line-meta">${s.qtyLabel}${s.discount > 0 ? ` · bulk ${(s.discount * 100).toFixed(0)}% off` : ""}</p>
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

  // ---------- Product page ----------
  function initProductPage() {
    const form = $("#product-form");
    if (!form) return;
    const slug = $("#product-add")?.dataset?.slug;
    const p = catalogEntry(slug);
    if (!p) return;

    const sizeBtns = $$(".pf-size", form);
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
      addToCart(slug, qty, { size, name: p.name });
    });

    sync();
  }

  // ---------- Studio ----------
  function initStudio() {
    const studio = $("[data-studio]");
    if (!studio) return;
    const dataEl = $("#studio-data");
    if (!dataEl) return;
    let data;
    try { data = JSON.parse(dataEl.textContent); } catch { return; }
    const CAT = data.products;

    const state = {
      slug: data.initial.slug,
      step: 1,
      text: "",
      art: null,
      size: null,
      qty: 10,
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
      state.slug = state.saved.slug || state.slug;
      state.text = state.saved.text || "";
      state.art = state.saved.art || null;
      state.size = state.saved.size || null;
      state.qty = state.saved.qty || state.qty;
    }

    const productSelect = $("[data-studio-product]", studio);
    const textInput = $("[data-studio-text]", studio);
    const sizeSelect = $("[data-studio-size]", studio);
    const qtyNum = $("[data-studio-qty]", studio);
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
    const reviewEls = {
      product: $("[data-studio-review-product]", studio),
      size: $("[data-studio-review-size]", studio),
      design: $("[data-studio-review-design]", studio),
      qty: $("[data-studio-review-qty]", studio),
      unit: $("[data-studio-review-unit]", studio),
      total: $("[data-studio-review-total]", studio),
    };
    const artInput = $("[data-studio-art]", studio);

    function cur() { return CAT.find((p) => p.slug === state.slug) || CAT[0]; }
    function sizeFor(p) { return state.size || (p.sizes[0] || "One size"); }

    function compute() {
      const p = cur();
      const retail = sizePrice(p, sizeFor(p));
      const discount = bulkDiscount(p.bulkTiers, state.qty);
      const unit = retail * (1 - discount);
      return { p, retail, discount, unit, total: unit * state.qty };
    }

    function renderStep() {
      steps.forEach((li, i) => {
        const n = i + 1;
        li.classList.toggle("is-active", n === state.step);
        li.classList.toggle("is-done", n < state.step);
      });
      stepBodies.forEach((body) => { body.hidden = Number(body.dataset.studioStepBody) !== state.step; });
    }

    function renderHead() {
      const p = cur();
      if (kickerEl) kickerEl.textContent = `Step ${state.step} of 3 · ${["Design", "Quantity", "Review"][state.step - 1]}`;
      if (titleEl) titleEl.textContent = state.step === 1 ? `Design your ${p.name}` : state.step === 2 ? "How many?" : "Ready to order?";
      if (subEl) subEl.textContent = state.step === 1 ? "Pick a product, then upload artwork or add text." : state.step === 2 ? "Add to your order — bulk discounts kick in at scale." : "Check everything over, then add to cart.";
      if (nextBtn) nextBtn.textContent = state.step === 3 ? "Add to cart →" : "Next →";
    }

    function renderStage() {
      const p = cur();
      if (mockupImg) {
        mockupImg.src = p.image || "/assets/placeholder.svg";
        mockupImg.alt = p.name;
        mockupImg.onerror = () => { mockupImg.src = "/assets/placeholder.svg"; };
      }
      if (stageTag) stageTag.textContent = `Product mockup · ${p.supplier === "printful" ? "Printful" : p.supplier === "printify" ? "Printify" : p.supplier}`;
      // one design only: uploaded artwork wins, text is the fallback
      const overlay = $("[data-studio-art-overlay]", studio);
      if (overlay) {
        if (state.art) { overlay.src = state.art; overlay.hidden = false; }
        else overlay.hidden = true;
      }
      const artName = $("[data-studio-art-name]", studio);
      if (artName) artName.textContent = state.artName || "";
      let textOverlay = $("[data-studio-text-overlay]", studio);
      if (!textOverlay && mockupImg) {
        textOverlay = document.createElement("div");
        textOverlay.className = "studio-stage-text";
        textOverlay.dataset.studioTextOverlay = "";
        textOverlay.setAttribute("aria-hidden", "true");
        mockupImg.insertAdjacentElement("afterend", textOverlay);
      }
      if (textOverlay) {
        const showText = state.text && !state.art;
        if (showText) {
          textOverlay.textContent = state.text.toUpperCase();
          textOverlay.hidden = false;
        } else {
          textOverlay.hidden = true;
        }
      }
    }

    function renderPanel() {
      const p = cur();
      const size = sizeFor(p);
      const { unit, total, discount } = compute();

      if (state.step === 1) {
        if (textInput) { textInput.value = state.text; }
        if (sizeSelect) {
          const opts = $$("option", sizeSelect);
          opts.forEach((o) => { o.hidden = o.value !== size; });
          const match = opts.find((o) => o.value === size);
          if (match) sizeSelect.value = match.value;
        }
      }
      if (state.step === 2) {
        if (qtyNum) qtyNum.value = state.qty;
        if (bulkEl) {
          const next = (() => {
            const tiers = p.bulkTiers || [];
            const n = tiers.find((t) => state.qty < t.minQty);
            return n ? { minQty: n.minQty, discount: n.discount } : null;
          })();
          if (next) {
            bulkEl.innerHTML = `<strong>${state.qty < next.minQty ? `Add ${next.minQty - state.qty} more to unlock ${(next.discount * 100).toFixed(0)}% off` : ""}</strong>`;
          } else {
            bulkEl.innerHTML = `<strong>${discount > 0 ? `Best bulk tier applied — ${(discount * 100).toFixed(0)}% off` : "Best tier unlocked"}</strong>`;
          }
        }
      }
      if (state.step === 3) {
        const p2 = cur();
        if (reviewEls.product) reviewEls.product.textContent = p2.name;
        if (reviewEls.size) reviewEls.size.textContent = size;
        if (reviewEls.design) reviewEls.design.textContent = state.art ? (state.artName ? `Uploaded · ${state.artName}` : "Uploaded artwork") : (state.text || "Untitled design");
        if (reviewEls.qty) reviewEls.qty.textContent = String(state.qty);
        if (reviewEls.unit) reviewEls.unit.textContent = `${money(unit * 100)} CAD`;
        if (reviewEls.total) reviewEls.total.textContent = `${money(total * 100)} CAD`;
      }

      if (totalEl) totalEl.textContent = `${money(total * 100)} CAD`;
      if (perEl) perEl.textContent = `${money(unit * 100)} CAD / unit`;
    }

    function renderAll() {
      renderStep(); renderHead(); renderStage(); renderPanel();
    }

    function saveDesign() {
      const p = cur();
      localStorage.setItem("mm_studio_v1", JSON.stringify({
        slug: state.slug, text: state.text, art: state.art,
        artName: state.artName, size: sizeFor(p), qty: state.qty,
      }));
      toast("Design saved");
    }

    function nextStep() {
      if (state.step === 3) {
        const p = cur();
        addToCart(state.slug, state.qty, { size: sizeFor(p), name: p.name });
        return;
      }
      state.step += 1;
      renderAll();
    }

    function goStep(n) {
      state.step = n;
      renderAll();
    }

    function toolClick(tool) {
      const map = { product: 1, design: 1, quantity: 2, review: 3 };
      goStep(map[tool] || 1);
      toolBtns.forEach((b) => b.classList.toggle("is-lit", b.dataset.studioTool === tool));
    }

    // bind panel inputs
    productSelect?.addEventListener("change", () => {
      state.slug = productSelect.value;
      state.size = null;
      renderAll();
    });
    textInput?.addEventListener("input", () => { state.text = textInput.value; renderAll(); });
    sizeSelect?.addEventListener("change", () => { state.size = sizeSelect.value; renderAll(); });
    qtyNum?.addEventListener("change", () => { state.qty = Math.max(1, Number(qtyNum.value) || 1); renderAll(); });

    $("[data-studio-qty-minus]", studio)?.addEventListener("click", () => { state.qty = Math.max(1, state.qty - 1); renderAll(); });
    $("[data-studio-qty-plus]", studio)?.addEventListener("click", () => { state.qty += 1; renderAll(); });

    // art upload
    artInput?.addEventListener("change", () => {
      const file = artInput.files?.[0];
      if (!file) return;
      if (file.size > 1.5 * 1024 * 1024) {
        toast("File is too large — keep it under 1.5 MB");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.art = reader.result;
        state.artName = file.name;
        renderAll();
      };
      reader.readAsDataURL(file);
    });

    nextBtn?.addEventListener("click", nextStep);
    saveBtn?.addEventListener("click", saveDesign);
    toolBtns.forEach((b) => b.addEventListener("click", () => toolClick(b.dataset.studioTool)));

    // review button
    $("[data-studio-add]", studio)?.addEventListener("click", nextStep);

    // art overlay element (create if missing)
    if (!$("[data-studio-art-overlay]", studio)) {
      const overlay = document.createElement("img");
      overlay.className = "studio-stage-art";
      overlay.dataset.studioArtOverlay = "";
      overlay.alt = "Your artwork";
      overlay.hidden = true;
      mockupImg.insertAdjacentElement("afterend", overlay);
      // add a label element so text shows
      const name = document.createElement("p");
      name.className = "studio-art-name";
      name.dataset.studioArtName = "";
      name.textContent = "";
      mockupImg.insertAdjacentElement("afterend", name);
    }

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
        result.innerHTML = `<strong>${json.id}</strong><p>${statusLabel} · ${method} · $${Number(json.total).toFixed(2)} CAD</p><p class="track-note">Orders are checked in the next step of the pipeline (Printful / Printify webhook ingest). We'll send tracking after print.</p>`;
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
          unit: s?.unit || 0, total: s?.total || 0,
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
          return `<div class="cl-item"><span>${s.name} ×${line.qty}</span><span>${money(s.total * 100)} CAD</span></div>`;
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
  initStudio();
  initFAQ();
  initNav();
  initContactForm();
  initNewsletter();
  initTrackForm();
  initCheckout();
})();
