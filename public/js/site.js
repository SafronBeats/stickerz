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

// ------------------------------------------------------------------ design studio
// The RushOrderTees-style wizard: pick a product, design it, size the run, review.
// ?p=&s=&f=&q= deep-links the product; the design (text/font/color/art) syncs the URL
// into localStorage. One page, three steps, the same design system as the rest of the site.
function initStudio() {
  const root = $("[data-studio]");
  if (!root) return;
  const dataEl = $("#studio-data");
  if (!dataEl) return;
  let data;
  try { data = JSON.parse(dataEl.textContent); } catch { return; }

  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const stickerCompare = (inches) => {
    const n = Math.round(inches);
    if (n <= 2) return "smaller than a credit card";
    if (n === 3) return "about the size of a credit card";
    if (n === 4) return "a little bigger than a credit card";
    if (n === 5) return "bigger than a credit card";
    return "about the size of a CD";
  };

  const products = data.products;
  const params = new URLSearchParams(location.search);
  let saved = null;
  try { saved = readJSON("sz_studio_v1", null); } catch { saved = null; }
  const initial = data.initial;

  const state = {
    slug: params.get("p") || saved?.slug || initial.slug,
    size: params.get("s") || saved?.size || null,
    finish: params.get("f") || saved?.finish || null,
    qty: Number(params.get("q") || saved?.qty) || initial.qty,
    step: 1,
    tool: null,
    text: saved?.text ?? "",
    font: saved?.font ?? "Anton",
    color: saved?.color ?? "#12100e",
    image: typeof saved?.image === "string" && saved.image.startsWith("data:image/") ? saved.image : null,
    imageName: saved?.imageName ?? null,
    artDataUri: null,
    artName: null,
    mockupUrl: null,
  };

  const pub = () => products.find((p) => p.slug === state.slug) || products[0];
  const isSticker = () => !!pub().isSticker;
  const curSize = () => {
    const p = pub();
    return p.sizes.find((s) => s.key === state.size) || p.sizes[0];
  };
  const curFinish = () => {
    const p = pub();
    return (p.finishes || []).find((f) => f.key === state.finish) || p.finishes?.[0] || null;
  };
  const clampQ = (q) => {
    const p = pub();
    const min = p.minQty ?? 1;
    const max = p.maxQty ?? 5000;
    const step = p.step || 1;
    const n = Math.round((Number(q) || min) / step) * step;
    return Math.max(min, Math.min(max, n));
  };
  function syncSelection() {
    const p = pub();
    if (!p.sizes.some((s) => s.key === state.size)) state.size = p.sizes[0].key;
    if (p.finishes?.length && !p.finishes.some((f) => f.key === state.finish)) state.finish = p.finishes[0].key;
  }
  syncSelection();
  state.qty = clampQ(state.qty);

  // static fragments rendered by the server, reused on client re-renders
  const fontSelectEl = $("[data-studio-font]", root);
  const FONTS_HTML = fontSelectEl ? fontSelectEl.innerHTML : '<option value="Anton">Anton — bold display</option>';
  const swatchesEl = $("[data-studio-swatches]", root);
  const SWATCHES_HTML = swatchesEl ? swatchesEl.innerHTML : "";

  // --------------------------------------------------------- templates
  function stickerStageHTML(p) {
    const size = curSize();
    const factor = size.factor || 1;
    const width = Math.round(235 + 32 * factor);
    const note = `Your sticker is ${size.label} — ${stickerCompare(size.w || 4)}.`;
    return `<div class="studio-stage-inner">
      <div class="studio-sticker" data-studio-sticker style="--sticker-ink:${state.color};--sticker-size:${width}px">
        <span class="studio-sticker-text" data-studio-text ${state.text ? "" : "data-placeholder=\"1\""} style="font-family:'${state.font}',sans-serif;color:${state.color}" ${state.image ? "hidden" : ""}>${esc(state.text || "YOUR TEXT")}</span>
        <img class="studio-sticker-img" data-studio-image alt="Your art on the sticker" ${state.image ? `src="${state.image}"` : "hidden"} />
      </div>
      <p class="studio-sticker-note" data-studio-sticker-note>${esc(note)}</p>
    </div>`;
  }
  function apparelStageHTML(p) {
    const tag = state.mockupUrl ? "Your art · live mockup" : "Product mock-up";
    return `<div class="studio-stage-inner">
      <img class="studio-mockup" data-studio-mockup src="${state.mockupUrl || p.mockup}" alt="${esc(p.name)} with the MAKEMERCH logo" />
      <img class="studio-stage-art" data-studio-stage-art alt="Your art on the ${esc(p.name)}" ${state.artDataUri ? `src="${state.artDataUri}"` : "hidden"} />
      <span class="studio-tag" data-studio-tag>${tag}</span>
    </div>
    <div class="studio-stage-controls" data-studio-controls ${state.artDataUri ? "" : "hidden"}>
      <label class="stage-ctrl"><span>Size</span><input type="range" min="30" max="200" value="100" data-studio-scale aria-label="Preview size" /></label>
      <label class="stage-ctrl"><span>Rotate</span><input type="range" min="-180" max="180" value="0" data-studio-rotate aria-label="Preview rotation" /></label>
      <button type="button" class="btn btn-paper btn-sm" data-studio-reset>Reset</button>
    </div>`;
  }
  function footHTML() {
    const q = priceFor(pub(), state.size, state.finish, state.qty);
    return `<div class="studio-price">
        <span class="studio-price-label">Your total</span>
        <strong class="studio-price-total" data-studio-total>${money(q.total)}</strong>
        <span class="studio-price-per" data-studio-per>${money(Math.round(q.total / q.qty))}/ea</span>
      </div>
      <span class="studio-save-badge" data-studio-save-pct ${q.savingsPct > 0 ? "" : "hidden"}>Save ${q.savingsPct}%</span>`;
  }
  function stepBodyHTML(step) {
    const p = pub();
    if (step === 1) {
      if (p.isSticker) {
        return `<div class="studio-field">
            <label class="studio-label" for="studio-text">Text</label>
            <input class="studio-input" id="studio-text" data-studio-text-input type="text" maxlength="30" value="${esc(state.text)}" placeholder="YOUR TEXT" />
          </div>
          <div class="studio-field">
            <label class="studio-label" for="studio-font-search">Font <span class="studio-count" data-studio-font-count></span></label>
            <input class="studio-input" data-studio-font-search id="studio-font-search" type="search" placeholder="Search fonts…" autocomplete="off" />
            <select class="studio-select" data-studio-font id="studio-font">${FONTS_HTML}</select>
          </div>
          <div class="studio-field">
            <span class="studio-label">Color</span>
            <div class="studio-swatches" data-studio-swatches>${SWATCHES_HTML}</div>
          </div>
          <div class="studio-field">
            <label class="studio-label" for="studio-image">Image <span class="studio-hint">optional</span></label>
            <input type="file" id="studio-image" data-studio-image accept="image/png,image/jpeg,image/webp,image/svg+xml" />
            <span class="studio-note" data-studio-image-name>PNG or SVG under 1.5 MB. Leave empty to print text only.</span>
          </div>
          <p class="studio-run-note">Every sticker in this run prints this design — change it and the whole run updates.</p>`;
      }
      return `<p class="studio-step-hint">Upload your art — we render it on a real garment photo instantly.</p>
        <label class="art-drop studio-art-drop">
          <input type="file" data-studio-art-input accept="image/png,image/jpeg,image/webp" />
          <span class="art-note" data-studio-art-note>Choose a PNG, JPEG or WebP, up to 5 MB</span>
        </label>
        <div class="art-status" data-studio-art-status hidden><span class="art-spinner"></span><span data-studio-art-status-text>Generating your mockup…</span></div>
        <p class="art-error" data-studio-art-error hidden></p>
        <p class="studio-note">Hit Next when the mockup lands — the proof comes by email after you order.</p>`;
    }
    if (step === 2) {
      const sizeChips = p.sizes.map((s) => `<button class="size-chip" type="button" data-studio-size="${esc(s.key)}" aria-pressed="${s.key === state.size}">${esc(s.label)}</button>`).join("");
      const finishChips = (p.finishes || []).map((f) => `<button class="finish-chip" type="button" data-studio-finish="${esc(f.key)}" aria-pressed="${f.key === state.finish}"><span class="finish-dot" style="background:${esc(f.swatch || "#fff")}"></span>${esc(f.label)}</button>`).join("");
      return `<div class="studio-field"><span class="studio-label">Size</span><div class="size-chips" data-studio-size-chips>${sizeChips}</div></div>
        ${finishChips ? `<div class="studio-field"><span class="studio-label">Finish</span><div class="finish-chips" data-studio-finish-chips>${finishChips}</div></div>` : ""}
        <div class="studio-field">
          <span class="studio-label">Quantity</span>
          <div class="studio-ladder" data-studio-ladder></div>
          <div class="studio-qty-custom">
            <input type="number" data-studio-qty-input min="${p.minQty}" max="${p.maxQty}" step="${p.step || 1}" value="${state.qty}" aria-label="Custom quantity" />
            <button class="btn btn-paper btn-sm" type="button" data-studio-qty-apply>Price it</button>
          </div>
        </div>`;
    }
    const s = curSize();
    const f = curFinish();
    const q = priceFor(p, state.size, state.finish, state.qty);
    const designLabel = p.isSticker
      ? (state.image ? (state.imageName || "Custom art") : (state.text || "Untitled design"))
      : (state.artName || "Your art (uploaded)");
    return `<ul class="studio-review" data-studio-review>
        <li><span>Product</span><strong data-studio-review-product>${esc(p.name)}</strong></li>
        <li><span>Size</span><strong data-studio-review-size>${esc(s.label)}</strong></li>
        <li><span>Finish</span><strong data-studio-review-finish>${esc(f?.label || "—")}</strong></li>
        <li><span>Design</span><strong data-studio-review-design>${esc(designLabel)}</strong></li>
        <li><span>Quantity</span><strong data-studio-review-qty>${q.qty}</strong></li>
        <li><span>Unit</span><strong data-studio-review-unit>${money(Math.round(q.total / q.qty))}</strong></li>
        <li class="is-total"><span>Total</span><strong data-studio-review-total>${money(q.total)}</strong></li>
      </ul>
      <p class="studio-review-note">Your price includes free worldwide shipping · free human proof in ~4 hours · 100% satisfaction guarantee.</p>
      <button class="btn btn-primary btn-block" type="button" data-studio-add>Add to cart</button>
      <a class="studio-back" href="#" data-studio-back>← Back to design</a>`;
  }
  function stepKicker(step) { return `STEP ${step} OF 3 · ${["DESIGN", "QUANTITY", "REVIEW"][step - 1]}`; }
  function stepTitle(step) {
    if (step === 1) return pub().name;
    if (step === 2) return "Size the run";
    return "Ready to order?";
  }
  function stepSub(step) {
    if (step === 1) return isSticker() ? "Every sticker in this run prints your design." : "Upload your art — we render it on the garment.";
    if (step === 2) return "Pick size, finish and quantity — prices drop at every break.";
    return "Check it over, then add to cart.";
  }

  // --------------------------------------------------------- render
  function renderStage() {
    const p = pub();
    const stage = $("[data-studio-stage]", root);
    if (!stage) return;
    stage.innerHTML = p.isSticker ? stickerStageHTML(p) : apparelStageHTML(p);
    if (!p.isSticker && state.artDataUri) {
      const art = $("[data-studio-stage-art]", stage);
      const stageW = stage.getBoundingClientRect().width || 400;
      if (art) {
        art.style.width = Math.round(Math.min(stageW * 0.42, 260)) + "px";
        art.style.height = "auto";
        bindApparelControls(stage);
      }
    }
  }
  function renderPanel() {
    const panel = $("[data-studio-panel]", root);
    if (!panel) return;
    panel.innerHTML = `<div class="studio-panel-head">
        <p class="studio-panel-kicker" data-studio-step-label>${stepKicker(state.step)}</p>
        <h1 class="studio-panel-title" data-studio-panel-title>${esc(stepTitle(state.step))}</h1>
        <p class="studio-panel-sub" data-studio-panel-sub>${esc(stepSub(state.step))}</p>
      </div>
      <div class="studio-panel-step" data-studio-step-body="1" ${state.step !== 1 ? "hidden" : ""}>${stepBodyHTML(1)}</div>
      <div class="studio-panel-step" data-studio-step-body="2" ${state.step !== 2 ? "hidden" : ""}>${stepBodyHTML(2)}</div>
      <div class="studio-panel-step" data-studio-step-body="3" ${state.step !== 3 ? "hidden" : ""}>${stepBodyHTML(3)}</div>
      <div class="studio-panel-foot" data-studio-foot>${footHTML()}</div>`;
    bindPanel();
    // keep selected font/color out of stale DOM state
    const fontSel = $("[data-studio-font]", panel);
    if (fontSel) fontSel.value = state.font;
    const swatches = $$("[data-studio-swatches] [data-color]", panel);
    swatches.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-color") === state.color)));
    const img = $("[data-studio-image]", panel);
    const imgName = $("[data-studio-image-name]", panel);
    if (imgName) imgName.textContent = state.image ? state.imageName || "Your art attached." : "PNG or SVG under 1.5 MB. Leave empty to print text only.";
    renderLadder();
  }
  function renderLadder() {
    const wrap = $("[data-studio-ladder]", root);
    if (!wrap) return;
    const p = pub();
    const tiers = [...p.tiers].sort((a, b) => a[0] - b[0]);
    wrap.innerHTML = tiers.map(([q]) => {
      const qz = priceFor(p, state.size, state.finish, q);
      return `<button type="button" class="studio-ladder-row" data-studio-qty="${q}" aria-pressed="${q === state.qty}">
        <span class="studio-ladder-qty">${q.toLocaleString("en-US")}${q === state.qty ? " · current" : ""}</span>
        <strong class="studio-ladder-total">${money(qz.total)}</strong>
        <small class="studio-ladder-per">${money(Math.round(qz.total / q))}/ea</small>
      </button>`;
    }).join("");
    $$("[data-studio-qty]", wrap).forEach((b) => b.addEventListener("click", () => {
      state.qty = Number(b.getAttribute("data-studio-qty"));
      state.tool = null;
      renderStepBody(3);  // cheap live refresh of the review step (if visible)
      syncFoot();
      syncUrl();
      saveDesign();
    }));
  }
  function renderStepBody(step) {
    const wrap = $(`[data-studio-step-body="${step}"]`, root);
    if (!wrap) return;
    wrap.innerHTML = stepBodyHTML(step);
    bindStepBody(step, wrap);
  }
  function renderRail() {
    const rail = $(".studio-rail", root);
    if (!rail) return;
    const sticker = isSticker();
    rail.innerHTML = `<button class="studio-tool" type="button" data-studio-tool="products">Products</button>
      ${sticker ? `<button class="studio-tool" type="button" data-studio-tool="text">Text</button>` : ""}
      <button class="studio-tool" type="button" data-studio-tool="upload">Art</button>
      <button class="studio-tool" type="button" data-studio-tool="color">Color</button>
      ${sticker ? `<button class="studio-tool" type="button" data-studio-tool="font">Font</button>` : ""}
      <button class="studio-tool" type="button" data-studio-tool="qty">Quantity</button>
      <button class="studio-tool" type="button" data-studio-tool="review">Review</button>`;
    bindRail();
    applyRailLit();
  }
  function renderStep() {
    const steps = $$("[data-studio-step]", root);
    steps.forEach((li) => li.classList.toggle("is-active", Number(li.getAttribute("data-studio-step")) === state.step));
    $$("[data-studio-step-body]", root).forEach((b) => { b.hidden = Number(b.getAttribute("data-studio-step-body")) !== state.step; });
    applyRailLit();
    const nextBtn = $("[data-studio-next]", root);
    if (nextBtn) nextBtn.textContent = state.step < 3 ? "Next →" : "Add to cart →";
    renderPanelHead();
  }
  function renderPanelHead() {
    const kicker = $("[data-studio-step-label]", root);
    const title = $("[data-studio-panel-title]", root);
    const sub = $("[data-studio-panel-sub]", root);
    if (kicker) kicker.textContent = stepKicker(state.step);
    if (title) title.textContent = stepTitle(state.step);
    if (sub) sub.textContent = stepSub(state.step);
  }
  function renderPopoverPressed() {
    $$("[data-studio-product]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-studio-product") === state.slug)));
  }
  function syncFoot() {
    const q = priceFor(pub(), state.size, state.finish, state.qty);
    state.qty = q.qty;
    const totalEl = $("[data-studio-total]", root);
    if (totalEl) totalEl.textContent = money(q.total);
    const perEl = $("[data-studio-per]", root);
    if (perEl) perEl.textContent = `${money(Math.round(q.total / q.qty))}/ea`;
    const saveEl = $("[data-studio-save-pct]", root);
    if (saveEl) {
      saveEl.hidden = q.savingsPct <= 0;
      if (q.savingsPct > 0) saveEl.textContent = `Save ${q.savingsPct}%`;
    }
    const qi = $("[data-studio-qty-input]", root);
    if (qi && document.activeElement !== qi) qi.value = String(q.qty);
    $$("[data-studio-qty]", root).forEach((b) => {
      const on = Number(b.getAttribute("data-studio-qty")) === state.qty;
      b.setAttribute("aria-pressed", String(on));
      const qtyLabel = b.querySelector(".studio-ladder-qty");
      if (qtyLabel) {
        const q = Number(b.getAttribute("data-studio-qty"));
        qtyLabel.textContent = `${q.toLocaleString("en-US")}${on ? " · current" : ""}`;
      }
    });
    $$("[data-studio-size]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-studio-size") === state.size)));
    $$("[data-studio-finish]", root).forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-studio-finish") === state.finish)));
  }
  function renderAll() {
    syncSelection();
    state.qty = clampQ(state.qty);
    renderStage();
    renderRail();
    renderPanel();
    renderStep();
    renderPopoverPressed();
    syncFoot();
    // no URL sync on boot — the bare /design stays clean; the URL updates on state changes
  }

  // --------------------------------------------------------- events
  function bindPanel() {
    const wrap = $("[data-studio-panel]", root);
    if (!wrap) return;
    // sticker inputs
    const textInput = $("[data-studio-text-input]", wrap);
    if (textInput) {
      textInput.addEventListener("input", () => {
        state.text = textInput.value.trim().slice(0, 30);
        renderStage();
        renderReviewIfVisible();
        saveDesign();
      });
    }
    const fontSel = $("[data-studio-font]", wrap);
    if (fontSel) {
      fontSel.addEventListener("change", () => {
        state.font = fontSel.value;
        renderStage();
        renderReviewIfVisible();
        saveDesign();
      });
    }
    const fontSearch = $("[data-studio-font-search]", wrap);
    if (fontSearch && fontSel) {
      const applyFilter = () => {
        const q = fontSearch.value.trim().toLowerCase();
        let visible = 0;
        for (const opt of fontSel.querySelectorAll("option")) {
          const text = opt.textContent.toLowerCase();
          const fam = opt.value.toLowerCase();
          const match = !q || text.includes(q) || fam.includes(q);
          opt.hidden = !match;
          if (match) visible++;
        }
        for (const group of fontSel.querySelectorAll("optgroup")) {
          const groupVisible = [...group.querySelectorAll("option")].some((o) => !o.hidden);
          group.hidden = !groupVisible;
        }
        const countEl = $("[data-studio-font-count]", wrap);
        if (countEl) countEl.textContent = String(visible);
      };
      fontSearch.addEventListener("input", applyFilter);
      applyFilter();
    }
    $$("[data-studio-swatches] [data-color]", wrap).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.color = btn.getAttribute("data-color");
        $$("[data-studio-swatches] [data-color]", wrap).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        renderStage();
        renderReviewIfVisible();
        saveDesign();
      });
    });
    const imageInput = $("[data-studio-image]", wrap);
    if (imageInput) {
      imageInput.addEventListener("change", () => {
        const file = imageInput.files?.[0];
        const nameEl = $("[data-studio-image-name]", wrap);
        if (!file) {
          state.image = null; state.imageName = null;
          if (nameEl) nameEl.textContent = "PNG or SVG under 1.5 MB. Leave empty to print text only.";
          renderStage(); renderReviewIfVisible(); saveDesign();
          return;
        }
        if (file.size > 1500 * 1024) {
          toast("That image is over 1.5 MB.");
          imageInput.value = "";
          state.image = null; state.imageName = null;
          renderStage(); renderReviewIfVisible();
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          state.image = String(reader.result);
          state.imageName = file.name;
          if (nameEl) nameEl.textContent = `${file.name} attached.`;
          renderStage();
          renderReviewIfVisible();
          saveDesign();
        };
        reader.onerror = () => toast("Could not read that file.");
        reader.readAsDataURL(file);
      });
    }
    // apparel upload
    const artInput = $("[data-studio-art-input]", wrap);
    if (artInput) bindArtUpload(artInput);
    // step 2 chips + ladder + custom qty
    $$("[data-studio-size]", wrap).forEach((btn) => btn.addEventListener("click", () => {
      state.size = btn.getAttribute("data-studio-size");
      state.tool = null;
      if (isSticker()) { renderStage(); }
      renderLadder();
      syncFoot();
      renderReviewIfVisible();
      syncUrl();
      saveDesign();
    }));
    $$("[data-studio-finish]", wrap).forEach((btn) => btn.addEventListener("click", () => {
      state.finish = btn.getAttribute("data-studio-finish");
      state.tool = null;
      renderLadder();
      syncFoot();
      renderReviewIfVisible();
      syncUrl();
      saveDesign();
    }));
    const qtyApply = $("[data-studio-qty-apply]", wrap);
    if (qtyApply) qtyApply.addEventListener("click", () => applyQtyInput());
    const qtyInputEl = $("[data-studio-qty-input]", wrap);
    if (qtyInputEl) qtyInputEl.addEventListener("change", () => applyQtyInput());
    // step 3 buttons
    const addBtn = $("[data-studio-add]", wrap);
    if (addBtn) addBtn.addEventListener("click", addToCartNow);
    const backBtn = $("[data-studio-back]", wrap);
    if (backBtn) backBtn.addEventListener("click", (e) => { e.preventDefault(); goStep(1); });
  }
  function bindStepBody(step, wrap) {
    if (step !== 3 || !wrap) return;
    const addBtn = $("[data-studio-add]", wrap);
    if (addBtn) addBtn.addEventListener("click", addToCartNow);
    const backBtn = $("[data-studio-back]", wrap);
    if (backBtn) backBtn.addEventListener("click", (e) => { e.preventDefault(); goStep(1); });
  }
  function applyQtyInput() {
    const qi = $("[data-studio-qty-input]", root);
    if (!qi) return;
    const v = Number(qi.value);
    if (Number.isFinite(v)) state.qty = clampQ(v);
    renderLadder();
    syncFoot();
    renderReviewIfVisible();
    syncUrl();
    saveDesign();
  }
  function bindRail() {
    $$("[data-studio-tool]", root).forEach((btn) => btn.addEventListener("click", () => toolClick(btn.getAttribute("data-studio-tool"))));
  }
  function pulseWrap(sel) {
    const el = $(sel, root);
    if (!el) return;
    el.classList.remove("studio-pulse");
    void el.offsetWidth;
    el.classList.add("studio-pulse");
    setTimeout(() => el.classList.remove("studio-pulse"), 1100);
  }
  function toolClick(t) {
    state.tool = t;
    if (t === "products") { togglePopover(); applyRailLit(); return; }
    if (t === "text") { goStep(1); const el = $("[data-studio-text-input]", root); el?.focus(); return; }
    if (t === "upload") { goStep(1); focusArtOrImage(); return; }
    if (t === "color") { goStep(isSticker() ? 1 : 2); pulseWrap(isSticker() ? "[data-studio-swatches]" : "[data-studio-finish-chips]"); return; }
    if (t === "font") { goStep(1); $("[data-studio-font-search]", root)?.focus(); return; }
    if (t === "qty") { goStep(2); return; }
    if (t === "review") { goStep(3); return; }
  }
  function focusArtOrImage() {
    const input = isSticker() ? $("[data-studio-image]", root) : $("[data-studio-art-input]", root);
    if (input) input.click();
  }
  function applyRailLit() {
    const stepDefaultTool = state.step === 1 ? (isSticker() ? "text" : "upload") : state.step === 2 ? "qty" : "review";
    const lit = state.tool || stepDefaultTool;
    $$("[data-studio-tool]", root).forEach((b) => b.classList.toggle("is-on", b.getAttribute("data-studio-tool") === lit));
  }
  function renderReviewIfVisible() {
    if (state.step !== 3) return;
    renderStepBody(3);
  }
  function renderReviewOnly() {
    if (state.step !== 3) return;
    renderStepBody(3);
  }
  function addToCartNow() {
    const p = pub();
    const line = { slug: p.slug, size: state.size, finish: state.finish, qty: state.qty };
    if (p.isSticker) {
      line.design = { text: state.text, font: state.font, color: state.color, image: state.image, imageName: state.imageName };
    }
    addToCart(line);
    toast(`${p.name} added — ${state.qty} pcs`);
  }
  function goStep(n) {
    const prev = state.step;
    state.step = Math.max(1, Math.min(3, n));
    if (prev !== state.step) state.tool = null;
    $$("[data-studio-step]", root).forEach((li) => li.classList.toggle("is-active", Number(li.getAttribute("data-studio-step")) === state.step));
    $$("[data-studio-step-body]", root).forEach((b) => { b.hidden = Number(b.getAttribute("data-studio-step-body")) !== state.step; });
    renderPanelHead();
    renderRail();
    const nextBtn = $("[data-studio-next]", root);
    if (nextBtn) nextBtn.textContent = state.step < 3 ? "Next →" : "Add to cart →";
    renderReviewIfVisible();
  }
  function togglePopover(force) {
    const pop = $("[data-studio-popover]", root);
    if (!pop) return;
    pop.hidden = force !== undefined ? !force : !pop.hidden;
  }
  function syncUrl() {
    const q = new URLSearchParams();
    q.set("p", state.slug);
    if (state.size) q.set("s", state.size);
    if (state.finish) q.set("f", state.finish);
    q.set("q", String(state.qty));
    try { history.replaceState(null, "", `${location.pathname}?${q.toString()}`); } catch { /* noop */ }
  }
  function saveDesign() {
    try {
      writeJSON("sz_studio_v1", { slug: state.slug, size: state.size, finish: state.finish, qty: state.qty, text: state.text, font: state.font, color: state.color, image: state.image, imageName: state.imageName });
    } catch { /* private mode */ }
  }
  function setProduct(slug) {
    state.slug = slug;
    const p = pub();
    state.size = p.sizes[0].key;
    state.finish = p.finishes?.[0]?.key || null;
    state.qty = clampQ(state.qty);
    state.tool = null;
    state.step = 1;
    state.artDataUri = null;
    state.artName = null;
    state.mockupUrl = null;
    renderAll();
    togglePopover(false);
  }

  function bindApparelControls(stage) {
    const art = $("[data-studio-stage-art]", stage);
    if (!art) return;
    const scaleInput = $("[data-studio-scale]", stage);
    const rotateInput = $("[data-studio-rotate]", stage);
    const resetBtn = $("[data-studio-reset]", stage);
    let tx = 0, ty = 0, scale = 1, rotate = 0;
    const apply = () => { art.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${rotate}deg) scale(${scale})`; };
    if (scaleInput) scaleInput.addEventListener("input", () => { scale = Number(scaleInput.value) / 100; apply(); });
    if (rotateInput) rotateInput.addEventListener("input", () => { rotate = Number(rotateInput.value); apply(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { tx = 0; ty = 0; scale = 1; rotate = 0; if (scaleInput) scaleInput.value = "100"; if (rotateInput) rotateInput.value = "0"; apply(); });
    let dragging = false, sx = 0, sy = 0, btx = 0, bty = 0;
    art.addEventListener("pointerdown", (e) => { dragging = true; art.setPointerCapture?.(e.pointerId); sx = e.clientX; sy = e.clientY; btx = tx; bty = ty; e.preventDefault(); });
    art.addEventListener("pointermove", (e) => { if (!dragging) return; tx = btx + (e.clientX - sx); ty = bty + (e.clientY - sy); apply(); });
    const end = () => { dragging = false; };
    art.addEventListener("pointerup", end);
    art.addEventListener("pointercancel", end);
  }

  function showArtStatus(msg) {
    const box = $("[data-studio-art-status]", root);
    const txt = $("[data-studio-art-status-text]", root);
    const note = $("[data-studio-art-note]", root);
    const errorEl = $("[data-studio-art-error]", root);
    if (note) note.hidden = true;
    if (errorEl) errorEl.hidden = true;
    if (box) box.hidden = false;
    if (txt) txt.textContent = msg;
  }
  function showArtError(msg) {
    const box = $("[data-studio-art-status]", root);
    const note = $("[data-studio-art-note]", root);
    const errorEl = $("[data-studio-art-error]", root);
    if (box) box.hidden = true;
    if (note) note.hidden = false;
    if (errorEl) { errorEl.hidden = false; errorEl.textContent = msg; }
  }
  function hideArtOverlay() {
    const art = $("[data-studio-stage-art]", root);
    const controls = $("[data-studio-controls]", root);
    if (art) art.hidden = true;
    if (controls) controls.hidden = true;
  }
  function finishMockup(url) {
    state.mockupUrl = url;
    inFlight = false;
    const stage = $("[data-studio-stage]", root);
    const mockup = $("[data-studio-mockup]", stage);
    const tag = $("[data-studio-tag]", stage);
    hideArtOverlay();
    if (mockup) mockup.setAttribute("src", url);
    if (tag) tag.textContent = "Your art · live mockup";
    const box = $("[data-studio-art-status]", root);
    if (box) box.hidden = true;
    renderReviewIfVisible();
  }
  function failMockup(reason) {
    inFlight = false;
    showArtError(reason || "Mockup unavailable — the static photo stays.");
  }
  async function pollMockup(task) {
    try {
      const r = await fetch("/api/mockup/" + encodeURIComponent(task));
      return await r.json();
    } catch {
      return null;
    }
  }
  let inFlight = false;
  function bindArtUpload(input) {
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file || inFlight) return;
      if (file.size > 5 * 1024 * 1024) {
        showArtError("Image must be under 5 MB.");
        input.value = "";
        return;
      }
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        showArtError("Use a PNG, JPEG or WebP.");
        input.value = "";
        return;
      }
      inFlight = true;
      try {
        const dataUri = await readFileAsDataUri(file);
        state.artDataUri = dataUri;
        state.artName = file.name;
        const stage = $("[data-studio-stage]", root);
        const art = $("[data-studio-stage-art]", stage);
        const stageW = stage ? stage.getBoundingClientRect().width || 400 : 400;
        if (art) {
          art.setAttribute("src", dataUri);
          art.style.width = Math.round(Math.min(stageW * 0.42, 260)) + "px";
          art.style.height = "auto";
          art.hidden = false;
          bindApparelControls(stage);
        }
        const controls = $("[data-studio-controls]", root);
        if (controls) controls.hidden = false;
        showArtStatus("Generating your mockup…");
        const r = await fetch("/api/mockup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: state.slug, image: dataUri }),
        });
        const data = await r.json();
        if (data.status === "ready" && data.mockupUrl) return finishMockup(data.mockupUrl);
        if (data.status === "pending" && data.task) {
          for (let i = 0; i < 6; i++) {
            await new Promise((r2) => setTimeout(r2, 10000));
            const p2 = await pollMockup(data.task);
            if (!p2) continue;
            if (p2.status === "ready" && p2.mockupUrl) return finishMockup(p2.mockupUrl);
            if (p2.status === "failed") return failMockup(p2.reason || "Printful failed to generate the mockup.");
          }
          return failMockup("Still generating — the static photo stays. You can check back shortly.");
        }
        return failMockup(data.reason || "Mockup unavailable.");
      } catch {
        inFlight = false;
        showArtError("Could not generate the mockup — the static photo stays.");
      }
    });
  }

  // --------------------------------------------------------- product popover
  function bindPopover() {
    $$("[data-studio-product]", root).forEach((btn) => {
      btn.addEventListener("click", () => setProduct(btn.getAttribute("data-studio-product")));
    });
    document.addEventListener("click", (e) => {
      const pop = $("[data-studio-popover]", root);
      if (!pop || pop.hidden) return;
      if (!pop.contains(e.target) && !$("[data-studio-tool='products']", root)?.contains(e.target)) togglePopover(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") togglePopover(false);
    });
  }

  // --------------------------------------------------------- head actions
  $("[data-studio-save]", root)?.addEventListener("click", () => {
    saveDesign();
    toast("Design saved — pick it up next time.");
  });
  $("[data-studio-next]", root)?.addEventListener("click", () => {
    if (state.step < 3) goStep(state.step + 1);
    else addToCartNow();
  });
  $$("[data-studio-step]", root).forEach((li) => li.addEventListener("click", () => {
    state.tool = null;
    goStep(Number(li.getAttribute("data-studio-step")));
  }));

  // --------------------------------------------------------- boot
  bindPopover();
  renderAll();
}

// ------------------------------------------------------------------ boot
initSteps();
initChrome();
initStudio();
initDesignPanel();
initArtPanel();
initPlacement();
initProductPage();
initBuilder();
initCartPage();
initCheckoutPage();
