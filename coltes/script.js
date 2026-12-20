const SESSION_KEY = "atelier_auth_session";
const THEME_KEY = "atelier_theme";
const CART_KEY = "atelier_cart_items";
const CATEGORY_LIMIT = 10;
const HERO_CANDIDATES = [
  "Gemini_Generated_Image_19f96ab3d727d306.jpeg",
  "Gemini_Generated_Image_19f96ab3d727d306 - Copy.jpeg",
];

const state = {
  categories: [],
  activeCategoryId: null,
  cart: loadCart(),
};

const els = {
  authGate: document.getElementById("authGate"),
  loginForm: document.getElementById("loginForm"),
  usernameInput: document.getElementById("usernameInput"),
  passwordInput: document.getElementById("passwordInput"),
  togglePasswordBtn: document.getElementById("togglePasswordBtn"),
  authError: document.getElementById("authError"),
  appShell: document.getElementById("appShell"),
  brandBtn: document.getElementById("brandBtn"),
  categoryNav: document.getElementById("categoryNav"),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  cartToggleBtn: document.getElementById("cartToggleBtn"),
  cartCountBadge: document.getElementById("cartCountBadge"),
  heroBanner: document.getElementById("heroBanner"),
  homeView: document.getElementById("homeView"),
  detailView: document.getElementById("detailView"),
  backToHomeBtn: document.getElementById("backToHomeBtn"),
  detailCard: document.getElementById("detailCard"),
  catalogGrid: document.getElementById("catalogGrid"),
  catalogStatus: document.getElementById("catalogStatus"),
  cartBackdrop: document.getElementById("cartBackdrop"),
  cartDrawer: document.getElementById("cartDrawer"),
  closeCartBtn: document.getElementById("closeCartBtn"),
  cartFeedback: document.getElementById("cartFeedback"),
  cartItems: document.getElementById("cartItems"),
  categoryBreakdown: document.getElementById("categoryBreakdown"),
  cartTotal: document.getElementById("cartTotal"),
  clearCartBtn: document.getElementById("clearCartBtn"),
  checkoutBtn: document.getElementById("checkoutBtn"),
};

function assetUrl(fileName) {
  return encodeURI(fileName);
}

function resolveHeroImage() {
  if (!els.heroBanner) return;
  let index = 0;

  const tryNext = () => {
    if (index >= HERO_CANDIDATES.length) return;
    const candidate = HERO_CANDIDATES[index++];
    const probe = new Image();
    probe.onload = () => {
      els.heroBanner.style.backgroundImage = `url("${assetUrl(candidate)}")`;
    };
    probe.onerror = tryNext;
    probe.src = assetUrl(candidate);
  };

  tryNext();
}

function init() {
  initTheme();
  resolveHeroImage();
  bindAuthEvents();
  bindShellEvents();
  bindCartEvents();
  syncAuthGate();
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  els.themeToggleBtn.textContent = theme === "dark" ? "Light" : "Dark";
}

function isAuthenticated() {
  return sessionStorage.getItem(SESSION_KEY) === "true";
}

function syncAuthGate() {
  if (isAuthenticated()) {
    els.authGate.classList.add("hidden");
    els.appShell.classList.remove("hidden");
    resolveHeroImage();
    if (!state.categories.length) {
      loadCatalog();
    }
    renderCart();
  } else {
    els.authGate.classList.remove("hidden");
    els.appShell.classList.add("hidden");
    closeCart();
  }
}

function bindAuthEvents() {
  els.togglePasswordBtn.addEventListener("click", () => {
    const isPass = els.passwordInput.type === "password";
    els.passwordInput.type = isPass ? "text" : "password";
    els.togglePasswordBtn.textContent = isPass ? "Hide" : "Show";
    els.togglePasswordBtn.setAttribute("aria-label", isPass ? "Hide password" : "Show password");
  });

  els.loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const user = els.usernameInput.value.trim();
    const pass = els.passwordInput.value;

    if (user === "admin" && pass === "admin123") {
      sessionStorage.setItem(SESSION_KEY, "true");
      els.authError.textContent = "";
      syncAuthGate();
    } else {
      els.authError.textContent = "Invalid credentials. Use admin / admin123.";
    }
  });

  els.logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    els.loginForm.reset();
    els.passwordInput.type = "password";
    els.togglePasswordBtn.textContent = "Show";
    els.authError.textContent = "";
    syncAuthGate();
  });
}

function bindShellEvents() {
  els.brandBtn.addEventListener("click", () => showHome());
  els.backToHomeBtn.addEventListener("click", () => showHome());
  els.themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

async function loadCatalog() {
  try {
    const res = await fetch("products.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.categories = data.categories || [];
    els.catalogStatus.textContent = `${state.categories.length} categories`;
    renderNav();
    renderCatalogGrid();
    renderCart();
  } catch (err) {
    els.catalogStatus.textContent = "Failed to load products.json (run via local HTTP server).";
    els.catalogGrid.innerHTML = `<p class="muted">Could not fetch <code>products.json</code>: ${err.message}</p>`;
  }
}

function renderNav() {
  els.categoryNav.innerHTML = state.categories
    .map(
      (cat) =>
        `<button type="button" class="nav-link" data-cat-id="${cat.id}">${cat.name}</button>`
    )
    .join("");

  els.categoryNav.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => showCategoryDetail(btn.dataset.catId));
  });
}

function renderCatalogGrid() {
  els.catalogGrid.innerHTML = state.categories
    .map((cat) => {
      const firstImg = assetUrl(cat.variants[0]?.image || "");
      return `
        <button type="button" class="category-card" data-cat-id="${cat.id}">
          <img src="${firstImg}" alt="${cat.name}" loading="lazy" />
          <div class="category-card-body">
            <div class="category-card-top">
              <span>${cat.name}</span>
              <span class="price-tag">$${cat.price}</span>
            </div>
            <p class="muted">${cat.variants.length} colors · Max ${cat.limit}/category</p>
          </div>
        </button>
      `;
    })
    .join("");

  els.catalogGrid.querySelectorAll(".category-card").forEach((card) => {
    card.addEventListener("click", () => showCategoryDetail(card.dataset.catId));
  });
}

function showHome() {
  state.activeCategoryId = null;
  els.homeView.classList.remove("hidden");
  els.detailView.classList.add("hidden");
  updateActiveNav();
}

function showCategoryDetail(categoryId) {
  const cat = state.categories.find((c) => c.id === categoryId);
  if (!cat) return;

  state.activeCategoryId = categoryId;
  els.homeView.classList.add("hidden");
  els.detailView.classList.remove("hidden");
  updateActiveNav();

  let selectedIndex = 0;
  const currentQty = getCategoryQty(cat.id);

  els.detailCard.innerHTML = `
    <div class="detail-media">
      <img id="detailImg" src="${assetUrl(cat.variants[0].image)}" alt="${cat.name} - ${cat.variants[0].name}" />
    </div>
    <div class="detail-info">
      <span id="detailLimitBadge" class="limit-badge">In Cart: ${currentQty} / ${cat.limit}</span>
      <h2>${cat.name}</h2>
      <p class="price-tag" style="font-size:1.35rem;font-weight:700;">$${cat.price}</p>
      <p class="muted">${cat.description}</p>
      <div>
        <p class="muted" style="margin-bottom:8px;">Color: <strong id="detailColorName" style="color:var(--text);">${cat.variants[0].name}</strong></p>
        <div class="swatches" role="radiogroup" aria-label="Color variants">
          ${cat.variants
            .map(
              (v, idx) => `
                <label class="swatch-option">
                  <input type="radio" name="variantSwatch" value="${idx}" ${idx === 0 ? "checked" : ""} />
                  <span class="swatch-chip">
                    <span class="swatch-dot" style="background:${v.hex};"></span>
                    ${v.name}
                  </span>
                </label>
              `
            )
            .join("")}
        </div>
      </div>
      <button type="button" id="addToCartBtn" class="primary-btn">Add to Cart</button>
      <p id="detailFeedback" class="detail-feedback" role="status"></p>
    </div>
  `;

  const detailImg = document.getElementById("detailImg");
  const detailColorName = document.getElementById("detailColorName");
  const detailFeedback = document.getElementById("detailFeedback");

  els.detailCard.querySelectorAll('input[name="variantSwatch"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      selectedIndex = Number(radio.value);
      const v = cat.variants[selectedIndex];
      detailImg.src = assetUrl(v.image);
      detailImg.alt = `${cat.name} - ${v.name}`;
      detailColorName.textContent = v.name;
      detailFeedback.textContent = "";
    });
  });

  document.getElementById("addToCartBtn").addEventListener("click", () => {
    const v = cat.variants[selectedIndex];
    const result = addToCart(cat, v);
    detailFeedback.textContent = result.message;
    detailFeedback.style.color = result.ok ? "var(--success)" : "var(--danger)";
    refreshDetailBadge(cat);
  });
}

function refreshDetailBadge(cat) {
  const badge = document.getElementById("detailLimitBadge");
  if (badge) {
    badge.textContent = `In Cart: ${getCategoryQty(cat.id)} / ${cat.limit}`;
  }
}

function updateActiveNav() {
  els.categoryNav.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.catId === state.activeCategoryId);
  });
}

/* Cart Logic */
function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

function getCategoryQty(categoryId) {
  return state.cart
    .filter((item) => item.categoryId === categoryId)
    .reduce((sum, item) => sum + item.qty, 0);
}

function addToCart(cat, variant) {
  const limit = cat.limit || CATEGORY_LIMIT;
  const currentCatQty = getCategoryQty(cat.id);

  if (currentCatQty >= limit) {
    const msg = `Limit reached: max ${limit} units allowed for ${cat.name}.`;
    setCartFeedback(msg, false);
    return { ok: false, message: msg };
  }

  const key = `${cat.id}::${variant.name}`;
  const existing = state.cart.find((i) => i.key === key);

  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      key,
      categoryId: cat.id,
      categoryName: cat.name,
      unitPrice: cat.price,
      limit,
      variantName: variant.name,
      image: variant.image,
      qty: 1,
    });
  }

  saveCart();
  renderCart();
  const msg = `Added ${cat.name} (${variant.name}) to cart.`;
  setCartFeedback(msg, true);
  return { ok: true, message: msg };
}

function updateItemQty(key, delta) {
  const item = state.cart.find((i) => i.key === key);
  if (!item) return;

  if (delta > 0) {
    const catQty = getCategoryQty(item.categoryId);
    if (catQty >= item.limit) {
      setCartFeedback(`Cannot exceed ${item.limit} units in ${item.categoryName}.`, false);
      return;
    }
    item.qty += 1;
    setCartFeedback("", true);
  } else {
    item.qty -= 1;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((i) => i.key !== key);
    }
    setCartFeedback("", true);
  }

  saveCart();
  renderCart();
  if (state.activeCategoryId === item.categoryId) {
    const cat = state.categories.find((c) => c.id === item.categoryId);
    if (cat) refreshDetailBadge(cat);
  }
}

function setCartFeedback(text, ok) {
  els.cartFeedback.textContent = text;
  els.cartFeedback.classList.toggle("ok", Boolean(ok));
}

function renderCart() {
  const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);
  els.cartCountBadge.textContent = totalQty;

  if (!state.cart.length) {
    els.cartItems.innerHTML = `<p class="muted">Your cart is empty.</p>`;
    els.categoryBreakdown.innerHTML = "";
    els.cartTotal.textContent = "$0.00";
    return;
  }

  els.cartItems.innerHTML = state.cart
    .map(
      (item) => `
        <div class="cart-item">
          <img src="${assetUrl(item.image)}" alt="${item.categoryName} - ${item.variantName}" />
          <div>
            <div style="font-weight:600;">${item.categoryName}</div>
            <div class="muted">${item.variantName} · $${item.unitPrice}</div>
          </div>
          <div class="qty-controls">
            <button type="button" data-key="${item.key}" data-delta="-1" aria-label="Decrease quantity">−</button>
            <span>${item.qty}</span>
            <button type="button" data-key="${item.key}" data-delta="1" aria-label="Increase quantity">+</button>
          </div>
        </div>
      `
    )
    .join("");

  els.cartItems.querySelectorAll(".qty-controls button").forEach((btn) => {
    btn.addEventListener("click", () => updateItemQty(btn.dataset.key, Number(btn.dataset.delta)));
  });

  const grouped = new Map();
  let grandTotal = 0;

  for (const item of state.cart) {
    const prev = grouped.get(item.categoryId) || { name: item.categoryName, qty: 0, limit: item.limit, subtotal: 0 };
    prev.qty += item.qty;
    prev.subtotal += item.qty * item.unitPrice;
    grouped.set(item.categoryId, prev);
    grandTotal += item.qty * item.unitPrice;
  }

  els.categoryBreakdown.innerHTML = Array.from(grouped.values())
    .map(
      (g) => `
        <div class="breakdown-row">
          <span>${g.name} (${g.qty}/${g.limit})</span>
          <span>$${g.subtotal.toFixed(2)}</span>
        </div>
      `
    )
    .join("");

  els.cartTotal.textContent = `$${grandTotal.toFixed(2)}`;
}

function openCart() {
  els.cartBackdrop.classList.remove("hidden");
  els.cartDrawer.classList.remove("hidden");
}

function closeCart() {
  els.cartBackdrop.classList.add("hidden");
  els.cartDrawer.classList.add("hidden");
}

function bindCartEvents() {
  els.cartToggleBtn.addEventListener("click", openCart);
  els.closeCartBtn.addEventListener("click", closeCart);
  els.cartBackdrop.addEventListener("click", closeCart);

  els.clearCartBtn.addEventListener("click", () => {
    state.cart = [];
    saveCart();
    renderCart();
    setCartFeedback("Cart cleared.", true);
    if (state.activeCategoryId) {
      const cat = state.categories.find((c) => c.id === state.activeCategoryId);
      if (cat) refreshDetailBadge(cat);
    }
  });

  els.checkoutBtn.addEventListener("click", () => {
    if (!state.cart.length) {
      setCartFeedback("Add items before checking out.", false);
      return;
    }
    state.cart = [];
    saveCart();
    renderCart();
    setCartFeedback("Order placed (demo session).", true);
  });
}

init();
