const SHOP_FACEBOOK_MESSAGES = "https://www.facebook.com/messages/t/61593657718795";

const siteIntro = document.querySelector("#siteIntro");
const enterSite = document.querySelector("#enterSite");

if (siteIntro instanceof HTMLDialogElement && enterSite instanceof HTMLButtonElement) {
  siteIntro.showModal();
  siteIntro.addEventListener("close", () => {
    document.body.classList.add("site-entered");
    document.querySelector("#mainContent")?.focus({ preventScroll: true });
  });
  siteIntro.addEventListener("keydown", (event) => {
    if (event.key === "Escape") siteIntro.close();
  });
  enterSite.addEventListener("click", () => siteIntro.close());
}

const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const logoLink = document.querySelector(".navbar .logo");

if (logoLink) {
  logoLink.addEventListener("click", (event) => {
    if (!window.confirm("Open Jea's Brew & Bites on Facebook?")) {
      event.preventDefault();
    }
  });
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const revealTextElements = document.querySelectorAll(
  "main h1, main h2, main h3, main p, main blockquote, main li, main figcaption, main .button, main .filter-button, main .menu-card-info > strong, .navbar .logo, .nav-links a, .site-footer a, .site-footer p, .site-footer small"
);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (revealTextElements.length && "IntersectionObserver" in window && !prefersReducedMotion) {
  const textObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("scroll-revealed", entry.isIntersecting);
    });
  }, { threshold: 0.15 });

  revealTextElements.forEach((element) => {
    element.classList.add("scroll-reveal");
    textObserver.observe(element);
  });
}

// HOMEPAGE MENU FILTERS (if present on this page)
const filterButtons = document.querySelectorAll(".filter-button");
const menuCards = document.querySelectorAll(".menu-card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedCategory = button.dataset.filter;
    filterButtons.forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-pressed", "true");
    menuCards.forEach((card) => {
      card.hidden = !(selectedCategory === "all" || card.dataset.category === selectedCategory);
    });
  });
});

const moodButtons = document.querySelectorAll(".mood-button");
const moodDrink = document.querySelector("#moodDrink");
const moodNote = document.querySelector("#moodNote");
const moodAddButton = document.querySelector("#moodAddToCart");

if (moodDrink && moodNote) {
  moodButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const isDeselecting = button.classList.contains("is-active");
      moodButtons.forEach((item) => {
        item.classList.remove("is-active");
        item.setAttribute("aria-pressed", "false");
      });
      if (isDeselecting) {
        moodDrink.textContent = "Choose a mood";
        moodNote.textContent = "Select a mood above to find a drink that fits.";
        if (moodAddButton) moodAddButton.disabled = true;
        return;
      }
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      moodDrink.textContent = button.dataset.drink;
      moodNote.textContent = button.dataset.note;
      if (moodAddButton) moodAddButton.disabled = false;
    });
  });
}

// COPYRIGHT YEAR
const yearElement = document.querySelector("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// ===== CART & ORDERING =====
(function () {
  if (!document.querySelector(".menu-card, #moodAddToCart")) return;

  const SHOP_EMAIL = "jea'sbrewandbite@gmail.com";

  const peso = (n) => "₱" + n.toLocaleString("en-PH");

  // Build the cart button and the slide-in cart
  document.body.insertAdjacentHTML("beforeend", `
    <button class="cart-fab" type="button" aria-label="Open cart">🛒 <span class="cart-count">0</span></button>
    <div class="cart-backdrop"></div>
    <aside class="cart-drawer" aria-label="Your order">
      <div class="cart-head"><h3>Your order</h3><button class="cart-close" type="button" aria-label="Close cart">✕</button></div>
      <div class="cart-items"></div>
      <div class="cart-foot">
        <div class="cart-total"><span>Total</span><strong>₱0</strong></div>
        <input id="orderName" type="text" placeholder="Your name">
        <select id="orderType"><option>Pick-up</option><option>Dine-in</option></select>
        <textarea id="orderNote" rows="2" placeholder="Notes (e.g. less sweet, no ice)"></textarea>
        <button class="cart-send cart-messenger" type="button">Message us on Facebook</button>
        <button class="cart-send cart-email" type="button">Send order via Email</button>
        <p class="cart-hint"></p>
      </div>
    </aside>`);

  const drawer = document.querySelector(".cart-drawer");
  const backdrop = document.querySelector(".cart-backdrop");
  const hint = document.querySelector(".cart-hint");
  let authClient = null;
  let authSetupError = "Authentication is not configured. Please contact the site owner.";
  const authConfig = window.SUPABASE_CONFIG;
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    authSetupError = "The sign-in service could not be loaded. Check your connection and try again.";
  } else if (authConfig && typeof authConfig.url === "string" &&
      typeof authConfig.publishableKey === "string" &&
      !authConfig.url.startsWith("YOUR_") && !authConfig.publishableKey.startsWith("YOUR_")) {
    try {
      authClient = window.supabase.createClient(authConfig.url, authConfig.publishableKey);
    } catch (error) {
      authSetupError = "Authentication could not be initialized: " + error.message;
    }
  }
  let cart = {};
  try {
    const savedCart = localStorage.getItem("jeaCart");
    if (savedCart) {
      const parsedCart = JSON.parse(savedCart);
      if (!parsedCart || typeof parsedCart !== "object" || Array.isArray(parsedCart)) {
        throw new TypeError("Saved basket has an invalid format.");
      }
      cart = parsedCart;
    }
  } catch (error) {
    hint.textContent = "Your saved basket could not be loaded. You can start a new basket.";
  }
  const save = (nextCart) => {
    try {
      localStorage.setItem("jeaCart", JSON.stringify(nextCart));
      return true;
    } catch (error) {
      hint.textContent = "Your basket could not be saved in this browser. Keep this page open while ordering.";
      return false;
    }
  };
  const openCart = () => { drawer.classList.add("open"); backdrop.classList.add("open"); };
  const closeCart = () => { drawer.classList.remove("open"); backdrop.classList.remove("open"); };
  document.querySelector(".cart-fab").addEventListener("click", openCart);
  document.querySelector(".cart-close").addEventListener("click", closeCart);
  backdrop.addEventListener("click", closeCart);

  function add(name, price) {
    const nextCart = Object.assign({}, cart);
    const existingItem = nextCart[name];
    nextCart[name] = { price: price, qty: existingItem ? existingItem.qty + 1 : 1 };
    if (!save(nextCart)) return false;
    cart = nextCart;
    render();
    return true;
  }

  const moodAddButton = document.querySelector("#moodAddToCart");
  if (moodAddButton) {
    moodAddButton.addEventListener("click", () => {
      const selectedMood = document.querySelector(".mood-button.is-active");
      const name = selectedMood ? selectedMood.dataset.drink : "";
      const price = selectedMood ? Number(selectedMood.dataset.price) : NaN;
      if (!name || !Number.isFinite(price) || price <= 0) {
        hint.textContent = "Please choose a valid drink before adding it.";
        openCart();
        return;
      }
      if (!add(name, price)) {
        openCart();
        return;
      }
      hint.textContent = `${name} added to your basket for ${peso(price)}.`;
      openCart();
    });
  }

  function render() {
    const entries = Object.entries(cart);
    const list = document.querySelector(".cart-items");
    let total = 0, count = 0;
    list.innerHTML = entries.length ? "" : "<p class='cart-empty'>Your cart is empty.</p>";
    entries.forEach(([name, item], i) => {
      total += item.price * item.qty;
      count += item.qty;
      const row = document.createElement("div");
      row.className = "cart-row";
      row.innerHTML = `<div class="cart-info"><b></b><small>${peso(item.price)} each</small></div>
        <div class="qty"><button type="button" data-i="${i}" data-d="-1">−</button><span>${item.qty}</span><button type="button" data-i="${i}" data-d="1">+</button></div>`;
      row.querySelector("b").textContent = name;
      list.appendChild(row);
    });
    document.querySelector(".cart-total strong").textContent = peso(total);
    document.querySelector(".cart-count").textContent = count;
  }

  // + and − buttons inside the cart
  document.querySelector(".cart-items").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    const name = Object.keys(cart)[Number(b.dataset.i)];
    const nextCart = Object.assign({}, cart);
    nextCart[name] = Object.assign({}, nextCart[name], {
      qty: nextCart[name].qty + Number(b.dataset.d)
    });
    if (nextCart[name].qty <= 0) delete nextCart[name];
    if (!save(nextCart)) return;
    cart = nextCart;
    render();
  });

  // Add an "Add to cart" button to every menu card
  document.querySelectorAll(".menu-card").forEach((card, index) => {
    const name = card.querySelector("h3").textContent.trim();
    const price = parseInt(card.querySelector("strong").textContent.replace(/\D/g, ""), 10);
    const details = card.querySelector(".menu-card-info");
    const toggle = document.createElement("button");
    const detailsId = `menu-card-details-${index + 1}`;
    toggle.type = "button";
    toggle.className = "menu-card-toggle";
    toggle.textContent = name;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", detailsId);
    toggle.setAttribute("aria-label", `Show details for ${name}`);
    details.id = detailsId;
    toggle.addEventListener("click", () => {
      const expanded = card.classList.toggle("details-open");
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.setAttribute("aria-label", `${expanded ? "Hide" : "Show"} details for ${name}`);
    });
    card.insertBefore(toggle, details);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "add-btn";
    btn.textContent = "+ Add to cart";
    btn.addEventListener("click", () => {
      if (!add(name, price)) {
        openCart();
        return;
      }
      btn.textContent = "Added ✓";
      setTimeout(() => (btn.textContent = "+ Add to cart"), 900);
    });
    card.appendChild(btn);
  });

  // Write the order message
  function orderText() {
    const name = document.querySelector("#orderName").value.trim();
    const type = document.querySelector("#orderType").value;
    const note = document.querySelector("#orderNote").value.trim();
    let total = 0;
    const lines = Object.entries(cart).map(([n, i]) => {
      total += i.price * i.qty;
      return "• " + i.qty + " x " + n + " - " + peso(i.price * i.qty);
    });
    return "Hi Jea's Brew & Bites! I'd like to order:\n" + lines.join("\n") +
      "\n\nTotal: " + peso(total) + "\nName: " + name + "\nOrder type: " + type +
      (note ? "\nNotes: " + note : "");
  }

  function hasItems() {
    if (!Object.keys(cart).length) { hint.textContent = "Please add an item first."; return false; }
    return true;
  }

  function ready() {
    if (!document.querySelector("#orderName").value.trim()) { hint.textContent = "Please enter your name."; return false; }
    hint.textContent = "";
    return true;
  }

  function showLoginRequired() {
    const returnTo = window.location.pathname.endsWith("/menu.html") ? "menu.html" : "index.html";
    const loginLink = document.createElement("a");
    loginLink.href = "login.html?returnTo=" + encodeURIComponent(returnTo);
    loginLink.textContent = "Log in";
    hint.replaceChildren(document.createTextNode("Please log in before placing your order. "), loginLink);
  }

  async function verifySignedIn() {
    if (!authClient) {
      hint.textContent = authSetupError;
      return false;
    }
    try {
      const sessionResult = await authClient.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      if (!sessionResult.data.session) {
        showLoginRequired();
        return false;
      }

      const userResult = await authClient.auth.getUser();
      if (userResult.error) throw userResult.error;
      if (!userResult.data.user) {
        showLoginRequired();
        return false;
      }
      return true;
    } catch (error) {
      hint.textContent = "We couldn't verify your sign-in. Please try again. " + error.message;
      return false;
    }
  }

  async function runOrderAction(button, sendOrder) {
    if (!hasItems()) return;
    button.disabled = true;
    try {
      if (!(await verifySignedIn()) || !ready()) return;
      sendOrder();
    } finally {
      button.disabled = false;
    }
  }

  const messengerButton = document.querySelector(".cart-messenger");
  messengerButton.addEventListener("click", () => {
    runOrderAction(messengerButton, () => window.location.assign(SHOP_FACEBOOK_MESSAGES));
  });

  const emailButton = document.querySelector(".cart-email");
  emailButton.addEventListener("click", () => {
    runOrderAction(emailButton, () => {
      window.location.href = "mailto:" + SHOP_EMAIL + "?subject=" +
        encodeURIComponent("New order") + "&body=" + encodeURIComponent(orderText());
    });
  });

  render();
  if (new URLSearchParams(window.location.search).get("openCart") === "1") openCart();
})();

