// MAKEMERCH client. Cart lives in localStorage; every price is re-quoted by the
// server before it is shown in the cart or charged at checkout.

const CART_KEY = "sz_cart_v1";
const PROMO_KEY = "sz_promo_v1";
const TICK = 50;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const money = (cents) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format((Number(cents) || 0) / 100);

const roundTick = (cents) => Math.max(0, Math.round(cents / TICK) * TICK);

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* private mode */
  }
}

const getCart = () => (Array.isArray(readJSON(CART_KEY, [])) ? readJSON(CART_KEY, []) : []);
const setCart = (items) => {
  writeJSON(CART_KEY, items);
  refreshCount();
};
const getPromo = () => localStorage.getItem(PROMO_KEY) || "";
const setPromo = (code) => {
  if (code) localStorage.setItem(PROMO_KEY, code);
  else localStorage.removeItem(PROMO_KEY);
};

function refreshCount() {
  const n = getCart().reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
  $$("[data-cart-count]").forEach((el) => {
    el.textContent = n > 99 ? "99+" : String(n);
  });
}

let toastTimer;
function toast(msg) {
  const el = $("[data-toast]");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function designKeyOf(design) {
  if (!design) return "";
  return `${design.text || ""}|${design.font || ""}|${design.color || ""}|${design.imageName || ""}|${design.image ? "img" : ""}`;
}
const designKey = designKeyOf;

function addToCart(line) {
  const cart = getCart();
  const key = (l) => `${l.slug}|${l.size}|${l.finish}|${designKey(l.design)}`;
  const i = cart.findIndex((l) => key(l) === key(line));
  if (i >= 0) cart[i].qty = Math.max(1, Number(cart[i].qty) + Number(line.qty));
  else cart.push({ slug: line.slug, size: line.size, finish: line.finish, qty: Number(line.qty), ...(line.design ? { design: line.design } : {}) });
  setCart(cart);
}

// ------------------------------------------------------------------ design panel
// Customer sticker design: text, font, color, optional image. The panel lives on
// every sticker product page; the current design is attached to the cart line.
let currentDesign = null;

function initDesignPanel() {
  const panel = $("[data-design-panel]");
  if (!panel) return;
  const circle = $("[data-design-circle]", panel);
  const previewText = $("[data-design-text-preview]", panel);
  const imageWrap = $("[data-design-image-wrap]", panel);
  const previewImage = $("[data-design-image-preview]", panel);
  const textInput = $("[data-design-text]", panel);
  const fontSelect = $("[data-design-font]", panel);
  const fontSearch = $("[data-design-font-search]", panel);
  const fontCount = $("[data-design-font-count]", panel);
  const imageInput = $("[data-design-image]", panel);
  const colors = $$("[data-design-colors] [data-color]", panel);
  let image = null;
  let imageName = null;

  function stageControls() {
    return {
      controls: $("[data-stage-controls]"),
      note: $("[data-stage-note]"),
    };
  }

  // Honest size reference per inch. Only defensible comparisons — no invented
  // measurements.
  function stickerCompare(inches) {
    const n = Math.round(inches);
    if (n <= 2) return "smaller than a credit card";
    if (n === 3) return "about the size of a credit card";
    if (n === 4) return "a little bigger than a credit card";
    if (n === 5) return "bigger than a credit card";
    return "about the size of a CD";
  }

  // Sticker art: overlay the uploaded art on the static product photo at the
  // selected size. Hidden when no art is set. Also updates the honest size
  // reference and shows the placement controls.
  function updateStageArt() {
    const stageArt = $("[data-stage-art]");
    if (!stageArt) return;
    const { controls, note } = stageControls();
    const previewImg = $("[data-design-image-preview]");
    const src = previewImg && !previewImg.hidden ? previewImg.getAttribute("src") : "";
    if (!src) {
      stageArt.hidden = true;
      if (controls) controls.hidden = true;
      if (note) note.hidden = true;
      return;
    }
    const dataEl = $("#product-data");
    const page = $("[data-product-page]");
    let p = null;
    try { if (dataEl) p = JSON.parse(dataEl.textContent); } catch { p = null; }
    const pressed = page ? $("[data-size-chips] .size-chip[aria-pressed=\"true\"]") : null;
    const key = pressed ? pressed.getAttribute("data-size") : (p ? p.sizes[0].key : null);
    const size = p ? (p.sizes || []).find((s) => s.key === key) : null;
    const stage = $("[data-stage]");
    const stageW = stage ? stage.getBoundingClientRect().width : 400;
    const inches = size ? (Number(size.w) || 4) : 4;
    const px = Math.min(Math.max(Math.round(stageW * (inches / 14)), 44), 240);
    stageArt.hidden = false;
    stageArt.setAttribute("src", src);
    stageArt.style.width = px + "px";
    stageArt.style.height = "auto";
    if (controls) controls.hidden = false;
    if (note) {
      note.hidden = false;
      if (size && size.label) {
        note.textContent = "Your sticker is " + size.label + " — " + stickerCompare(inches) + ".";
      } else {
        note.textContent = "Your sticker is about " + inches + "″ — " + stickerCompare(inches) + ".";
      }
    }
  }

  const state = () => ({
    text: (textInput?.value || "").trim().slice(0, 30),
    font: fontSelect?.value || "Anton",
    color: panel.getAttribute("data-design-color") || "#12100e",
    image,
    imageName,
  });

  function paint() {
    const text = (textInput?.value || "").trim();
    previewText.textContent = text || "YOUR TEXT";
    previewText.style.fontFamily = state().font + ", sans-serif";
    previewText.style.color = state().color;
    circle.style.setProperty("--design-ink", state().color);
    previewImage.hidden = !image;
    if (image) previewImage.src = image;
    imageWrap.hidden = !image;
    currentDesign = state();
    if (!text && !image) currentDesign = null; // empty panel means no custom design
    updateStageArt();
  }

  textInput?.addEventListener("input", paint);
  fontSelect?.addEventListener("change", paint);

  // Live font search: filter options by label/family, hide empty optgroups
  if (fontSearch && fontSelect) {
    const applyFontFilter = () => {
      const q = fontSearch.value.trim().toLowerCase();
      let visible = 0;
      for (const opt of fontSelect.querySelectorAll("option")) {
        const text = opt.textContent.toLowerCase();
        const fam = opt.value.toLowerCase();
        const match = !q || text.includes(q) || fam.includes(q);
        opt.hidden = !match;
        if (match) visible++;
      }
      for (const group of fontSelect.querySelectorAll("optgroup")) {
        const groupOpts = group.querySelectorAll("option");
        const groupVisible = [...groupOpts].some((o) => !o.hidden);
        group.hidden = !groupVisible;
      }
      if (fontCount) fontCount.textContent = String(visible);
      // If the selected option got filtered out, jump to the first visible one
      const current = fontSelect.selectedOptions[0];
      if (current?.hidden) {
        const firstVisible = fontSelect.querySelector("option:not([hidden])");
        if (firstVisible) {
          fontSelect.value = firstVisible.value;
          paint();
        }
      }
    };
    fontSearch.addEventListener("input", applyFontFilter);
    applyFontFilter();
  }
  colors.forEach((btn) => {
    btn.addEventListener("click", () => {
      colors.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      panel.setAttribute("data-design-color", btn.getAttribute("data-color"));
      paint();
    });
  });
  imageInput?.addEventListener("change", () => {
    const file = imageInput.files?.[0];
    if (!file) { image = null; imageName = null; paint(); return; }
    if (file.size > 1500 * 1024) {
      toast("That image is over 1.5 MB.");
      imageInput.value = "";
      image = null; imageName = null; paint(); return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      image = String(reader.result);
      imageName = file.name;
      paint();
    };
    reader.readAsDataURL(file);
  });

  // Re-size the stage art when the size chip changes. The paint() of the
  // product page runs first (registered later), so defer by a tick.
  $$("[data-size-chips] .size-chip").forEach((btn) => {
    btn.addEventListener("click", () => setTimeout(() => updateStageArt(), 0));
  });
  window.updateStageArt = updateStageArt;

  // Apply the default swatch
  const first = colors[0];
  if (first) {
    panel.setAttribute("data-design-color", first.getAttribute("data-color"));
    paint();
  }
  updateStageArt();
}

// ------------------------------------------------------------------ pricing mirror
// Same formula as lib/pricing.js: size-scaled ladder value, finish multiplier,
// size upcharge, then rounded to the $0.50 tick.
function priceFor(p, sizeKey, finishKey, rawQty) {
  const size = p.sizes.find((s) => s.key === sizeKey) || p.sizes[0];
  const finish = (p.finishes || []).find((f) => f.key === finishKey) || (p.finishes || [])[0];
  const step = p.step || 1;
  const q = Math.max(p.minQty || 1, Math.min(p.maxQty || 5000, Math.round((Number(rawQty) || p.minQty) / step) * step));
  const ladder = p.ladder?.[size.key] || {};
  let sized = ladder[String(q)];
  if (sized == null) {
    const keys = Object.keys(ladder).map(Number).sort((a, b) => a - b);
    const near = keys.filter((k) => k <= q).pop();
    sized = near != null ? ladder[String(near)] : 0;
  }
  const total = roundTick(sized * (finish?.mult || 1) + (size.add || 0) * q);
  const minQty = p.minQty || 1;
  const refSized = ladder[String(minQty)] ?? sized;
  const refTotal = roundTick(refSized * (finish?.mult || 1) + (size.add || 0) * minQty);
  const refUnit = refTotal / minQty;
  const unit = q > 0 ? total / q : 0;
  return {
    qty: q,
    total,
    unit,
    size,
    finish,
    savingsPct: refUnit > 0 ? Math.max(0, Math.round((1 - unit / refUnit) * 100)) : 0,
  };
}

// ------------------------------------------------------------------ chrome
function initChrome() {
  refreshCount();

  // Sticky mobile bar: hide it once the footer is on screen.
  const sticky = $("[data-sticky-cta]");
  const footer = $(".footer");
  if (sticky && footer) {
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => sticky.classList.toggle("show", !e.isIntersecting));
      }, { rootMargin: "0px 0px -80px 0px" });
      io.observe(footer);
    } else {
      sticky.classList.add("show");
    }
  }

  const burger = $("[data-burger]");
  const mobile = $("[data-mobile-menu]");
  if (burger && mobile) {
    burger.addEventListener("click", () => {
      const open = mobile.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
  }

  const shopBtn = $(".nav-link-shop");
  const menu = $("#shop-menu");
  if (shopBtn && menu) {
    shopBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const open = menu.classList.toggle("open");
      shopBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!menu.contains(e.target) && !shopBtn.contains(e.target)) {
        menu.classList.remove("open");
        shopBtn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        menu.classList.remove("open");
        shopBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  $$("[data-faq] .faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  $$("[data-newsletter]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const note = form.parentElement.querySelector("[data-news-note]") || form.querySelector("[data-news-note]");
      if (!input || !input.value.includes("@")) {
        if (note) note.textContent = "Enter a valid email.";
        return;
      }
      try {
        const res = await fetch("/api/newsletter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: input.value, source: location.pathname }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Try again.");
        if (note) note.textContent = data.already ? "You're already on the list." : "You're in. Code MAKEMERCH10 is yours.";
        input.value = "";
      } catch (err) {
        if (note) note.textContent = err.message;
      }
    });
  });

  const contact = $("[data-contact-form]");
  if (contact) {
    contact.addEventListener("submit", async (e) => {
      e.preventDefault();
      const note = $("[data-contact-note]");
      const fd = Object.fromEntries(new FormData(contact));
      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fd),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Try again.");
        contact.reset();
        if (note) note.textContent = "Sent. The crew will get back to you.";
      } catch (err) {
        if (note) note.textContent = err.message;
      }
    });
  }

  // one-click add buttons (samples, crew pass)
  $$("[data-sample-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slug = btn.getAttribute("data-slug");
      addToCart({ slug, size: null, finish: null, qty: 1 });
      toast("Added to cart");
    });
  });
}

// ------------------------------------------------------------------ product configurator
function initProductPage() {
  const root = $("[data-product-page]");
  const dataEl = $("#product-data");
  if (!root || !dataEl) return;

  let p;
  try {
    p = JSON.parse(dataEl.textContent);
  } catch {
    return;
  }

  const state = { size: p.sizes[0].key, finish: (p.finishes[0] || {}).key, qty: p.minQty || 1 };
  const totalEl = $("[data-buy-total]");
  const perEl = $("[data-buy-per]");
  const saveEl = $("[data-buy-save]");
  const qtyInput = $("[data-qty-input]");

  function paintMatrix() {
    $$("[data-matrix] td button").forEach((btn) => {
      const q = Number(btn.getAttribute("data-qty"));
      const sizeKey = btn.getAttribute("data-size");
      const priced = priceFor(p, sizeKey, state.finish, q);
      const priceEl = btn.querySelector("[data-cell-price]");
      const per = btn.querySelector("small");
      if (priceEl) priceEl.textContent = money(priced.total);
      if (per) per.textContent = `${money(priced.unit)}/ea`;
      btn.setAttribute("aria-pressed", String(sizeKey === state.size && q === state.qty));
    });
  }

  function paint() {
    const q = priceFor(p, state.size, state.finish, state.qty);
    state.qty = q.qty;
    if (totalEl) totalEl.textContent = money(q.total);
    if (perEl) perEl.textContent = `${money(q.unit)} each`;
    if (saveEl) {
      saveEl.hidden = q.savingsPct <= 0;
      saveEl.textContent = `Save ${q.savingsPct}%`;
    }
    if (qtyInput) qtyInput.value = String(q.qty);
    $$("[data-size-chips] .size-chip").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.getAttribute("data-size") === state.size))
    );
    $$("[data-finish-chips] .finish-chip").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.getAttribute("data-finish") === state.finish))
    );
    paintMatrix();
  }

  $$("[data-size-chips] .size-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.size = btn.getAttribute("data-size");
      paint();
    });
  });

  $$("[data-finish-chips] .finish-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.finish = btn.getAttribute("data-finish");
      paint();
    });
  });

  $$("[data-matrix] td button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.size = btn.getAttribute("data-size");
      state.qty = Number(btn.getAttribute("data-qty"));
      paint();
      $(".buy-box")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  $("[data-qty-apply]")?.addEventListener("click", () => {
    if (!qtyInput) return;
    state.qty = Number(qtyInput.value);
    paint();
  });
  qtyInput?.addEventListener("change", () => {
    state.qty = Number(qtyInput.value);
    paint();
  });

  $("[data-add-to-cart]")?.addEventListener("click", () => {
    addToCart({ slug: p.slug, size: state.size, finish: state.finish, qty: state.qty, ...(currentDesign ? { design: currentDesign } : {}) });
    toast(`${p.name} added — ${state.qty} pcs`);
  });

  $$("[data-thumb]").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      const img = $("[data-stage-img]");
      if (img) img.src = thumb.getAttribute("data-thumb");
      $$("[data-thumb]").forEach((t) => t.setAttribute("aria-pressed", String(t === thumb)));
    });
  });

  paint();
}

// ------------------------------------------------------------------ homepage builder
function initBuilder() {
  const root = $("[data-builder]");
  const payload = $("#quote-data");
  if (!root || !payload) return;

  let products;
  try {
    products = JSON.parse(payload.textContent);
  } catch {
    return;
  }

  const selProduct = $("[data-qb-product]", root);
  const selSize = $("[data-qb-size]", root);
  const selFinish = $("[data-qb-finish]", root);
  const inputQty = $("[data-qb-qty]", root);
  const outTotal = $("[data-qb-total]", root);
  const outPer = $("[data-qb-per]", root);
  const outSave = $("[data-qb-save]", root);
  const outName = $("[data-qb-name]", root);
  const outSize = $("[data-qb-size-out]", root);
  const outFinish = $("[data-qb-finish-out]", root);
  const outUnit = $("[data-qb-unit]", root);

  const current = () => products.find((x) => x.slug === selProduct.value) || products[0];

  function fillOptions() {
    const p = current();
    selSize.innerHTML = p.sizes.map((s) => `<option value="${s.key}">${s.label}</option>`).join("");
    selFinish.innerHTML = p.finishes.length
      ? p.finishes.map((f) => `<option value="${f.key}">${f.label}${f.mult > 1 ? ` (+${Math.round((f.mult - 1) * 100)}%)` : ""}</option>`).join("")
      : `<option value="">Standard</option>`;
    inputQty.min = String(p.minQty);
    inputQty.max = String(p.maxQty);
    inputQty.step = String(p.step || 1);
    inputQty.value = String(Math.max(p.minQty, Math.min(p.maxQty, 100)));
    paint();
  }

  function paint() {
    const p = current();
    const q = priceFor(p, selSize.value, selFinish.value, inputQty.value);
    outTotal.textContent = money(q.total);
    outPer.textContent = `${money(q.unit)} each · ${q.qty.toLocaleString("en-US")} total`;
    if (outSave) {
      outSave.hidden = q.savingsPct <= 0;
      outSave.textContent = `Save ${q.savingsPct}% vs the smallest run`;
    }
    outName.textContent = p.name;
    outSize.textContent = q.size.label;
    outFinish.textContent = q.finish?.label || "Standard";
    outUnit.textContent = money(q.unit);
  }

  selProduct.addEventListener("change", fillOptions);
  [selSize, selFinish].forEach((el) => el.addEventListener("change", paint));
  inputQty.addEventListener("input", paint);
  $$("[data-qb-presets] .chip", root).forEach((chip) => {
    chip.addEventListener("click", () => {
      inputQty.value = chip.getAttribute("data-qty");
      paint();
    });
  });

  $("[data-qb-add]", root)?.addEventListener("click", () => {
    const p = current();
    const q = priceFor(p, selSize.value, selFinish.value, inputQty.value);
    addToCart({ slug: p.slug, size: q.size.key, finish: q.finish?.key, qty: q.qty });
    toast(`${p.name} added — ${q.qty} pcs`);
  });

  fillOptions();
}

// ------------------------------------------------------------------ cart page
function initCartPage() {
  const root = $("[data-cart-page]");
  if (!root) return;
  const linesEl = $("[data-cart-lines]");
  const promoForm = $("[data-promo-form]");
  const promoNote = $("[data-promo-note]");
  let last = null;

  if (promoForm) promoForm.querySelector("input").value = getPromo();

  async function render() {
    const items = getCart();
    if (!items.length) {
      linesEl.innerHTML = `<div class="empty"><h2>Nothing in the cart.</h2><p>The run starts with one design.</p><a class="btn btn-primary" href="/shop">Shop every format</a></div>`;
      $$("[data-sum-subtotal]").forEach((e) => (e.textContent = money(0)));
      $$("[data-sum-total]").forEach((e) => (e.textContent = money(0)));
      $("[data-sum-discount-row]")?.setAttribute("hidden", "");
      $("[data-checkout-link]")?.setAttribute("aria-disabled", "true");
      return;
    }
    let data;
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, promo: getPromo() }),
      });
      data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not price the cart.");
    } catch (err) {
      linesEl.innerHTML = `<div class="empty"><h2>Couldn’t price that.</h2><p>${err.message}</p></div>`;
      return;
    }
    last = data;

    // prune lines the server rejected
    if (data.errors?.length) {
      setCart(data.items.map((i) => ({ slug: i.slug, size: i.size, finish: i.finish, qty: i.qty })));
    }

    linesEl.innerHTML = data.items
      .map(
        (i) => `<div class="cart-line" data-line="${encodeURIComponent(i.slug)}|${encodeURIComponent(i.size)}|${encodeURIComponent(i.finish)}">
        <div class="cart-line-art"><img src="/assets/stickers/${i.art}.svg" alt="" /></div>
        <div>
          <h3>${i.name}</h3>
          <div class="cl-meta">${i.sizeLabel}${i.finishLabel ? ` · ${i.finishLabel}` : ""} · ${money(i.unit)} each</div>
          <div class="cl-controls">
            <div class="qty-stepper">
              <button type="button" data-dec aria-label="Decrease quantity">−</button>
              <input type="number" value="${i.qty}" min="1" step="${i.kind === "apparel" ? 1 : 10}" data-qty aria-label="Quantity" />
              <button type="button" data-inc aria-label="Increase quantity">+</button>
            </div>
            <button class="link-danger" type="button" data-remove>Remove</button>
          </div>
        </div>
        <div class="cl-price">${money(i.line)}</div>
      </div>`
      )
      .join("");

    $$("[data-sum-subtotal]").forEach((e) => (e.textContent = data.formatted.subtotal));
    $$("[data-sum-total]").forEach((e) => (e.textContent = data.formatted.total));
    const dRow = $("[data-sum-discount-row]");
    if (data.discount > 0) {
      dRow?.removeAttribute("hidden");
      $("[data-sum-discount]").textContent = `−${data.formatted.discount}`;
    } else dRow?.setAttribute("hidden", "");
    if (promoNote) {
      promoNote.textContent = data.promo ? `${data.promo.code} — ${data.promo.label}` : data.promoError || "";
      promoNote.className = `promo-note ${data.promo ? "ok" : data.promoError ? "err" : ""}`;
    }

    linesEl.querySelectorAll(".cart-line").forEach((row) => {
      const key = row.getAttribute("data-line");
      const [slug, size, finish] = key.split("|").map(decodeURIComponent);
      const input = row.querySelector("[data-qty]");
      const update = (qty) => {
        const cart = getCart();
        const line = cart.find((l) => l.slug === slug && l.size === size && l.finish === finish);
        if (!line) return;
        line.qty = Math.max(1, qty);
        setCart(cart);
        render();
      };
      row.querySelector("[data-inc]")?.addEventListener("click", () => update(Number(input.value) + Number(input.step || 10)));
      row.querySelector("[data-dec]")?.addEventListener("click", () => update(Number(input.value) - Number(input.step || 10)));
      input?.addEventListener("change", () => update(Number(input.value)));
      row.querySelector("[data-remove]")?.addEventListener("click", () => {
        setCart(getCart().filter((l) => !(l.slug === slug && l.size === size && l.finish === finish)));
        render();
      });
    });
  }

  promoForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = promoForm.querySelector("input").value.trim().toUpperCase();
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: getCart(), promo: code }),
    });
    const data = await res.json();
    if (data.promo) {
      setPromo(code);
      toast(`${code} applied`);
    } else {
      setPromo("");
      if (promoNote) {
        promoNote.textContent = data.promoError || "That code didn’t land.";
        promoNote.className = "promo-note err";
      }
    }
    render();
  });

  render();
}

// ------------------------------------------------------------------ checkout page
function initCheckoutPage() {
  const form = $("[data-checkout-form]");
  if (!form) return;
  const placeBtn = $("[data-place-order]");
  const errorEl = $("[data-checkout-error]");

  $$(".pay-method").forEach((label) => {
    const radio = label.querySelector("input");
    const sync = () => $$(".pay-method").forEach((l) => l.setAttribute("data-active", String(l.querySelector("input").checked)));
    radio?.addEventListener("change", sync);
    sync();
  });

  async function cartRequest(promoCode) {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: getCart(), promo: promoCode ?? getPromo() }),
    });
    return res.json();
  }

  function renderSummary(data) {
    $("[data-mini-lines]").innerHTML = (data.items || [])
      .map(
        (i) => `<div class="summary-row" style="font-size:.78rem"><span>${i.name} · ${i.sizeLabel} × ${i.qty}</span><span>${money(i.line)}</span></div>`
      )
      .join("");
    $$("[data-sum-subtotal]").forEach((e) => (e.textContent = data.formatted.subtotal));
    $$("[data-sum-total]").forEach((e) => (e.textContent = data.formatted.total));
    const dRow = $("[data-sum-discount-row]");
    if (data.discount > 0) {
      dRow?.removeAttribute("hidden");
      $("[data-sum-discount]").textContent = `−${data.formatted.discount}`;
    } else dRow?.setAttribute("hidden", "");
  }

  // Promo code in the checkout summary: pre-fill from the cart, allow a fresh attempt here.
  const coPromoForm = $("[data-co-promo-form]");
  const coPromoNote = $("[data-co-promo-note]");
  const setCoPromoNote = (text, cls) => {
    if (!coPromoNote) return;
    coPromoNote.textContent = text;
    coPromoNote.className = `promo-note ${cls || ""}`.trim();
  };

  (async () => {
    const items = getCart();
    if (!items.length) {
      location.href = "/cart";
      return;
    }
    if (coPromoForm) {
      const existing = getPromo();
      coPromoForm.querySelector("input").value = existing;
      if (existing) setCoPromoNote(`${existing} applied`, "ok");
    }
    renderSummary(await cartRequest());
  })();

  coPromoForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = coPromoForm.querySelector("input").value.trim().toUpperCase();
    const data = await cartRequest(code);
    if (data.promo) {
      setPromo(code);
      toast(`${code} applied`);
      setCoPromoNote(`${data.promo.code} — ${data.promo.label}`, "ok");
    } else {
      setPromo("");
      setCoPromoNote(data.promoError || "That code didn’t land.", "err");
    }
    renderSummary(data);
  });

  const artInput = $("[data-art-input]");
  const artStatus = $("[data-art-status]");
  artInput?.addEventListener("change", () => {
    const f = artInput.files?.[0];
    if (!artStatus) return;
    artStatus.textContent = f ? `${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB attached` : "";
  });

  function readArt(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(new Error("Could not read that file."));
      reader.readAsDataURL(file);
    });
  }

  async function place() {
    if (errorEl) errorEl.textContent = "";
    const fd = Object.fromEntries(new FormData(form));
    const required = ["email", "firstName", "lastName", "address1", "city", "state", "zip", "country"];
    const missing = required.filter((k) => !String(fd[k] || "").trim());
    if (missing.length) {
      if (errorEl) errorEl.textContent = "Fill in the highlighted fields before you place the order.";
      form.querySelector(`[name="${missing[0]}"]`)?.focus();
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fd.email)) {
      if (errorEl) errorEl.textContent = "Enter a valid email — the proof goes there.";
      form.querySelector('[name="email"]')?.focus();
      return;
    }

    const file = artInput?.files?.[0];
    if (file && file.size > 8 * 1024 * 1024) {
      if (errorEl) errorEl.textContent = "That artwork is over 8 MB. Email it to art@makemerch.ca after you order.";
      return;
    }

    placeBtn.disabled = true;
    placeBtn.textContent = file ? "Uploading art…" : "Working…";
    try {
      let artwork = null;
      if (file) {
        artwork = { name: file.name, type: file.type, data: await readArt(file) };
        placeBtn.textContent = "Working…";
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: fd,
          method: fd.method,
          promo: getPromo(),
          notes: fd.notes,
          artwork,
          items: getCart(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed.");
      setCart([]);
      setPromo("");
      location.href = data.url;
    } catch (err) {
      if (errorEl) errorEl.textContent = err.message;
      placeBtn.disabled = false;
      placeBtn.textContent = "Place order";
    }
  }

  placeBtn?.addEventListener("click", place);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    place();
  });
}

// ------------------------------------------------------------------ steps (homepage journey)
function initSteps() {
  const root = $("[data-step-qtr]");
  if (!root) return;
  const chips = $$("[data-qtr-chips] .chip", root);
  const ships = $$("[data-ship-options] .ship-opt", root);
  const summary = $("[data-qtr-summary]", root);
  const labels = { us: "US", intl: "International", rush: "Rush" };
  const days = { us: "2–3 days after press", intl: "5–12 days", rush: "ask us — often possible for a fee" };
  const currentQty = () => (chips.find((c) => c.getAttribute("aria-pressed") === "true") || { dataset: { qty: "10" } }).dataset.qty;
  const currentShip = () => (ships.find((s) => s.getAttribute("aria-pressed") === "true") || { dataset: { ship: "us" } }).dataset.ship;
  const render = () => {
    const ship = currentShip();
    summary.textContent = `${currentQty()} pieces · ${labels[ship]} (${days[ship]}) · free tracked shipping · arrives in 6–7 days after approval`;
  };
  chips.forEach((c) => c.addEventListener("click", () => {
    chips.forEach((x) => x.setAttribute("aria-pressed", x === c ? "true" : "false"));
    render();
  }));
  ships.forEach((s) => s.addEventListener("click", () => {
    ships.forEach((x) => x.setAttribute("aria-pressed", x === s ? "true" : "false"));
    render();
  }));
}

// ------------------------------------------------------------------ placement
// Drag, scale and rotate the stage art. The controls only show while art is live.
function initPlacement() {
  const stageArt = $("[data-stage-art]");
  if (!stageArt) return;
  const controls = $("[data-stage-controls]");
  const scaleInput = $("[data-stage-scale]");
  const rotateInput = $("[data-stage-rotate]");
  const resetBtn = $("[data-stage-reset]");

  let tx = 0, ty = 0, scale = 1, rotate = 0;

  function apply() {
    stageArt.style.transform =
      "translate(calc(-50% + " + tx + "px), calc(-50% + " + ty + "px)) rotate(" + rotate + "deg) scale(" + scale + ")";
  }

  if (scaleInput) {
    scaleInput.addEventListener("input", () => { scale = Number(scaleInput.value) / 100; apply(); });
  }
  if (rotateInput) {
    rotateInput.addEventListener("input", () => { rotate = Number(rotateInput.value); apply(); });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      tx = 0; ty = 0; scale = 1; rotate = 0;
      if (scaleInput) scaleInput.value = "100";
      if (rotateInput) rotateInput.value = "0";
      apply();
    });
  }

  // Drag to move — pointer capture keeps the drag alive off-element.
  let dragging = false, startX = 0, startY = 0, baseTx = 0, baseTy = 0;
  stageArt.addEventListener("pointerdown", (e) => {
    dragging = true;
    stageArt.setPointerCapture?.(e.pointerId);
    startX = e.clientX;
    startY = e.clientY;
    baseTx = tx;
    baseTy = ty;
    e.preventDefault();
  });
  stageArt.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    tx = baseTx + (e.clientX - startX);
    ty = baseTy + (e.clientY - startY);
    apply();
  });
  const end = () => { dragging = false; };
  stageArt.addEventListener("pointerup", end);
  stageArt.addEventListener("pointercancel", end);
}

// ------------------------------------------------------------------ art panel
// Upload art on apparel pages — the mockup generator renders it onto a real
// garment photo and the stage swaps to the result.
function readFileAsDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

function initArtPanel() {
  const panel = $("[data-art-panel]");
  if (!panel) return;
  const page = $("[data-product-page]");
  const slug = page ? page.getAttribute("data-slug") : "";
  const input = $("[data-art-input]", panel);
  const note = $("[data-art-note]", panel);
  const statusBox = $("[data-art-status]", panel);
  const statusText = $("[data-art-status-text]", panel);
  const errorEl = $("[data-art-error]", panel);
  const stage = $("[data-stage]");
  const stageImg = $("[data-stage-img]");
  const stageTag = $("[data-stage] .stage-tag");
  if (!input || !slug) return;

  const originalStageSrc = stageImg ? stageImg.getAttribute("src") : null;
  let inFlight = false;

  function showError(msg) {
    if (statusBox) statusBox.hidden = true;
    if (note) note.hidden = false;
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent = msg;
    }
  }

  function showStatus(msg) {
    if (note) note.hidden = true;
    if (errorEl) errorEl.hidden = true;
    if (statusBox) statusBox.hidden = false;
    if (statusText) statusText.textContent = msg;
  }

  function finish(url) {
    inFlight = false;
    hideApparelArt();
    if (statusBox) statusBox.hidden = true;
    if (note) note.hidden = false;
    if (errorEl) errorEl.hidden = true;
    if (stageImg) {
      stageImg.onerror = () => {
        stageImg.onerror = null;
        if (originalStageSrc) stageImg.setAttribute("src", originalStageSrc);
        if (stageTag) stageTag.textContent = "Product mock-up";
      };
      stageImg.setAttribute("src", url);
      if (stageTag) stageTag.textContent = "Your art · live mockup";
    }
  }

  function showApparelArt(dataUri) {
    const stageArt = $("[data-stage-art]");
    if (!stageArt) return;
    const stage = $("[data-stage]");
    const stageW = stage ? stage.getBoundingClientRect().width : 400;
    stageArt.setAttribute("src", dataUri);
    stageArt.style.width = Math.round(stageW * 0.42) + "px";
    stageArt.style.height = "auto";
    stageArt.hidden = false;
    const controls = $("[data-stage-controls]");
    if (controls) controls.hidden = false;
    const note = $("[data-stage-note]");
    if (note) {
      note.hidden = false;
      note.textContent = "Your art is printed on the garment — drag, scale or rotate it to place it.";
    }
  }

  function hideApparelArt() {
    const stageArt = $("[data-stage-art]");
    if (stageArt) stageArt.hidden = true;
    const controls = $("[data-stage-controls]");
    if (controls) controls.hidden = true;
    const note = $("[data-stage-note]");
    if (note) note.hidden = true;
  }

  function fail(reason) {
    inFlight = false;
    showError(reason || "Mockup unavailable — the static photo stays.");
  }

  async function pollOnce(task) {
    try {
      const r = await fetch("/api/mockup/" + encodeURIComponent(task));
      return await r.json();
    } catch {
      return null;
    }
  }

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (inFlight) return;
    if (file.size > 5 * 1024 * 1024) {
      errorEl.hidden = false;
      errorEl.textContent = "Image must be under 5 MB.";
      input.value = "";
      return;
    }
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      errorEl.hidden = false;
      errorEl.textContent = "Use a PNG or JPEG — the mockup generator does not support SVG.";
      input.value = "";
      return;
    }
    inFlight = true;
    showStatus("Generating your mockup…");
    readFileAsDataUri(file)
      .then((dataUri) => {
        showApparelArt(dataUri);
        return fetch("/api/mockup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, image: dataUri }),
        });
      })
      .then((r) => r.json())
      .then(async (data) => {
        if (data.status === "ready" && data.mockupUrl) return finish(data.mockupUrl);
        if (data.status === "pending" && data.task) {
          for (let i = 0; i < 6; i++) {
            await new Promise((r) => setTimeout(r, 10000));
            const p = await pollOnce(data.task);
            if (!p) continue;
            if (p.status === "ready" && p.mockupUrl) return finish(p.mockupUrl);
            if (p.status === "failed") return fail(p.reason || "Printful failed to generate the mockup.");
          }
          return fail("Still generating — the static photo stays. You can check back shortly.");
        }
        return fail(data.reason || "Mockup unavailable.");
      })
      .catch(() => fail("Could not generate the mockup — the static photo stays."));
  });
}

// ------------------------------------------------------------ design maker
// Canva-like studio on the design page: live art on the product, background
// keying, fonts, colors, effects, and placement controls.
function initDesignMaker() {
  const panel = $("[data-dm-panel]");
  if (!panel) return;
  const stage = $("[data-dm-stage]");
  const stack = $("[data-dm-stack]");
  const art = $("[data-dm-art]");
  const badge = $("[data-dm-badge]");
  const badgeText = $("[data-dm-badge-text]");
  const controls = $("[data-dm-controls]");
  const status = $("[data-dm-status]");
  const imageInput = $("[data-dm-image]");
  const gridToggle = $("[data-dm-grid-toggle]");
  const cleanToggle = $("[data-dm-clean-toggle]");
  const grid = $("[data-dm-grid]");
  const removeBtn = $("[data-dm-remove]");
  const keyoutBtn = $("[data-dm-keyout]");
  const textInput = $("[data-dm-text]");
  const fontSelect = $("[data-dm-font]");
  const fontSearch = $("[data-dm-font-search]");
  const fontCount = $("[data-dm-font-count]");
  const colors = $$("[data-dm-colors] [data-color]", panel);
  const effectButtons = $$("[data-dm-effects] [data-dm-effect]", panel);
  const scaleSlider = $("[data-dm-scale]");
  const rotateSlider = $("[data-dm-rotate]");
  const resetBtn = $("[data-dm-reset]");

  const state = {
    image: null,
    keyed: null,
    keyout: false,
    text: (textInput?.value || "").trim().slice(0, 30),
    font: fontSelect?.value || "Anton",
    color: "#12100e",
    effects: new Set(),
    tx: 0,
    ty: 0,
    scale: 1,
    rotate: 0,
  };

  function effectFilters() {
    const f = [];
    if (state.effects.has("shadow")) f.push("drop-shadow(0 12px 20px rgba(18,16,14,.38))");
    if (state.effects.has("glow")) f.push("drop-shadow(0 0 24px rgba(245,197,24,.9))");
    if (state.effects.has("outline")) {
      const c = state.color;
      f.push("drop-shadow(2px 0 0 " + c + ")", "drop-shadow(-2px 0 0 " + c + ")", "drop-shadow(0 2px 0 " + c + ")", "drop-shadow(0 -2px 0 " + c + ")");
    }
    if (state.effects.has("blur")) f.push("blur(2px)");
    return f.join(" ");
  }

  function apply() {
    stack.style.transform = "translate(calc(-50% + " + state.tx + "px), calc(-50% + " + state.ty + "px)) rotate(" + state.rotate + "deg) scale(" + state.scale + ")";
    stack.style.filter = effectFilters();
    badge.hidden = !state.text;
    badgeText.textContent = state.text || "";
    badge.style.fontFamily = state.font + ", sans-serif";
    badge.style.color = state.color;
    if (controls) controls.hidden = false;
  }

  function statusShow(msg) {
    if (!status) return;
    if (msg) {
      status.textContent = msg;
      status.classList.add("dm-help-active");
    } else {
      status.textContent = "Background keying works best on images with plain solid backgrounds.";
      status.classList.remove("dm-help-active");
    }
  }

  function setImage(src) {
    state.image = src;
    state.keyed = null;
    state.keyout = false;
    art.src = src;
    art.hidden = false;
    if (removeBtn) removeBtn.hidden = false;
    if (keyoutBtn) {
      keyoutBtn.disabled = false;
      keyoutBtn.setAttribute("aria-pressed", "false");
      keyoutBtn.textContent = "Remove background";
    }
    apply();
  }

  imageInput?.addEventListener("change", () => {
    const file = imageInput.files && imageInput.files[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      statusShow("That image is over 2.5 MB — pick a smaller one.");
      imageInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.onerror = () => statusShow("Could not read that image.");
    reader.readAsDataURL(file);
  });

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function keyout(dataUri) {
    const img = await loadImage(dataUri);
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    let r = 0, g = 0, b = 0, n = 0;
    const step = Math.max(1, Math.floor(Math.min(w, h) / 24));
    for (let x = 0; x < w; x += step) {
      for (const y of [0, h - 1]) { const i = (y * w + x) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    }
    for (let y = 0; y < h; y += step) {
      for (const x of [0, w - 1]) { const i = (y * w + x) * 4; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    }
    if (!n) return null;
    const br = r / n, bg = g / n, bb = b / n;
    const tol = 42;
    const visited = new Uint8Array(w * h);
    const stack = [];
    for (let x = 0; x < w; x++) { stack.push(x); stack.push((h - 1) * w + x); }
    for (let y = 1; y < h - 1; y++) { stack.push(y * w); stack.push(y * w + w - 1); }
    let transparent = 0;
    while (stack.length) {
      const idx = stack.pop();
      if (visited[idx]) continue;
      visited[idx] = 1;
      const i = idx * 4;
      const d = Math.abs(data[i] - br) + Math.abs(data[i + 1] - bg) + Math.abs(data[i + 2] - bb);
      if (d <= tol) {
        if (data[i + 3] > 0) transparent++;
        data[i + 3] = 0;
        const x = idx % w, y = Math.floor(idx / w);
        if (x > 0) stack.push(idx - 1);
        if (x < w - 1) stack.push(idx + 1);
        if (y > 0) stack.push(idx - w);
        if (y < h - 1) stack.push(idx + w);
      }
    }
    if (transparent < w * h * 0.03) return null;
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
  }

  // Remove the uploaded artwork (button or Delete key).
  function removeImage() {
    if (!state.image) return;
    state.image = null;
    state.keyed = null;
    state.keyout = false;
    art.hidden = true;
    art.removeAttribute("src");
    if (removeBtn) removeBtn.hidden = true;
    if (keyoutBtn) {
      keyoutBtn.disabled = true;
      keyoutBtn.setAttribute("aria-pressed", "false");
      keyoutBtn.textContent = "Remove background";
    }
    state.tx = 0; state.ty = 0; state.scale = 1; state.rotate = 0;
    if (scaleSlider) scaleSlider.value = "100";
    if (rotateSlider) rotateSlider.value = "0";
    apply();
    statusShow("Artwork removed — add your image above to begin.");
  }
  removeBtn?.addEventListener("click", removeImage);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Delete") return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    removeImage();
  });

  // Grid + clean stage toggles.
  gridToggle?.addEventListener("click", () => {
    const on = gridToggle.getAttribute("aria-pressed") !== "true";
    gridToggle.setAttribute("aria-pressed", String(on));
    if (grid) grid.hidden = !on;
  });
  cleanToggle?.addEventListener("click", () => {
    const on = cleanToggle.getAttribute("aria-pressed") !== "true";
    cleanToggle.setAttribute("aria-pressed", String(on));
    if (stage) stage.classList.toggle("dm-clean", on);
  });

  keyoutBtn?.addEventListener("click", async () => {
    if (!state.image) return;
    if (state.keyout) {
      state.keyout = false;
      art.src = state.image;
      keyoutBtn.setAttribute("aria-pressed", "false");
      keyoutBtn.textContent = "Remove background";
      statusShow("");
      return;
    }
    keyoutBtn.disabled = true;
    keyoutBtn.textContent = "Keying out…";
    try {
      const result = await keyout(state.image);
      if (!result) {
        keyoutBtn.disabled = false;
        keyoutBtn.textContent = "Remove background";
        statusShow("No plain background found — the image stays as uploaded.");
        return;
      }
      state.keyed = result;
      state.keyout = true;
      art.src = result;
      keyoutBtn.setAttribute("aria-pressed", "true");
      keyoutBtn.textContent = "Use original";
      keyoutBtn.disabled = false;
      statusShow("Background removed — your subject stays.");
    } catch {
      keyoutBtn.disabled = false;
      keyoutBtn.textContent = "Remove background";
      statusShow("Could not remove the background.");
    }
  });

  effectButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-dm-effect");
      if (state.effects.has(key)) state.effects.delete(key);
      else state.effects.add(key);
      btn.setAttribute("aria-pressed", String(state.effects.has(key)));
      apply();
    });
  });

  textInput?.addEventListener("input", () => {
    state.text = textInput.value.trim().slice(0, 30);
    apply();
  });

  fontSelect?.addEventListener("change", () => {
    state.font = fontSelect.value || "Anton";
    apply();
  });

  colors.forEach((btn) => {
    btn.addEventListener("click", () => {
      colors.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      state.color = btn.getAttribute("data-color") || "#12100e";
      apply();
    });
  });

  if (fontSearch && fontSelect) {
    const applyFontFilter = () => {
      const q = fontSearch.value.trim().toLowerCase();
      let visible = 0;
      for (const opt of fontSelect.querySelectorAll("option")) {
        const text = opt.textContent.toLowerCase();
        const fam = opt.value.toLowerCase();
        const match = !q || text.includes(q) || fam.includes(q);
        opt.hidden = !match;
        if (match) visible++;
      }
      for (const group of fontSelect.querySelectorAll("optgroup")) {
        const groupVisible = [...group.querySelectorAll("option")].some((o) => !o.hidden);
        group.hidden = !groupVisible;
      }
      if (fontCount) fontCount.textContent = String(visible);
      const current = fontSelect.selectedOptions[0];
      if (current?.hidden) {
        const firstVisible = fontSelect.querySelector("option:not([hidden])");
        if (firstVisible) {
          fontSelect.value = firstVisible.value;
          state.font = fontSelect.value;
          apply();
        }
      }
    };
    fontSearch.addEventListener("input", applyFontFilter);
    applyFontFilter();
  }

  let dragging = false, dragX = 0, dragY = 0;
  if (stack) {
    stack.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType !== "touch") return;
      dragging = true;
      dragX = e.clientX - state.tx;
      dragY = e.clientY - state.ty;
      try { stack.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });
    stack.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      state.tx = Math.round(e.clientX - dragX);
      state.ty = Math.round(e.clientY - dragY);
      apply();
    });
    const stopDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try { stack.releasePointerCapture(e.pointerId); } catch {}
    };
    stack.addEventListener("pointerup", stopDrag);
    stack.addEventListener("pointercancel", stopDrag);
  }

  scaleSlider?.addEventListener("input", () => { state.scale = Number(scaleSlider.value) / 100; apply(); });
  rotateSlider?.addEventListener("input", () => { state.rotate = Number(rotateSlider.value); apply(); });
  resetBtn?.addEventListener("click", () => {
    state.scale = 1; state.rotate = 0; state.tx = 0; state.ty = 0;
    if (scaleSlider) scaleSlider.value = "100";
    if (rotateSlider) rotateSlider.value = "0";
    apply();
  });

  const firstColor = colors[0];
  if (firstColor) {
    colors.forEach((b) => b.setAttribute("aria-pressed", String(b === firstColor)));
    state.color = firstColor.getAttribute("data-color") || "#12100e";
  }
  apply();
}

// ------------------------------------------------------------------ boot
initSteps();
initChrome();
initDesignMaker();
initDesignPanel();
initArtPanel();
initPlacement();
initProductPage();
initBuilder();
initCartPage();
initCheckoutPage();
