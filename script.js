const SHOP_MESSENGER = "yourpagename";
const SHOP_EMAIL = "hello@example.com";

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

// COPYRIGHT YEAR
const yearElement = document.querySelector("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// ===== CART & ORDERING =====
(function () {
  if (!document.querySelector(".menu-card")) return;

  // CHANGE THESE TWO LINES
  const SHOP_MESSENGER = "yourpagename";      // from facebook.com/yourpagename
  const SHOP_EMAIL = "hello@example.com";

  const peso = (n) => "₱" + n.toLocaleString("en-PH");
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem("jeaCart")) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem("jeaCart", JSON.stringify(cart)); } catch (e) {} };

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
        <button class="cart-send cart-messenger" type="button">Send order via Messenger</button>
        <button class="cart-send cart-email" type="button">Send order via Email</button>
        <p class="cart-hint"></p>
      </div>
    </aside>`);

  const drawer = document.querySelector(".cart-drawer");
  const backdrop = document.querySelector(".cart-backdrop");
  const hint = document.querySelector(".cart-hint");
  const openCart = () => { drawer.classList.add("open"); backdrop.classList.add("open"); };
  const closeCart = () => { drawer.classList.remove("open"); backdrop.classList.remove("open"); };
  document.querySelector(".cart-fab").addEventListener("click", openCart);
  document.querySelector(".cart-close").addEventListener("click", closeCart);
  backdrop.addEventListener("click", closeCart);

  function add(name, price) {
    if (!cart[name]) cart[name] = { price: price, qty: 0 };
    cart[name].qty++;
    save(); render();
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
    cart[name].qty += Number(b.dataset.d);
    if (cart[name].qty <= 0) delete cart[name];
    save(); render();
  });

  // Add an "Add to cart" button to every menu card
  document.querySelectorAll(".menu-card").forEach((card) => {
    const name = card.querySelector("h3").textContent.trim();
    const price = parseInt(card.querySelector("strong").textContent.replace(/\D/g, ""), 10);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "add-btn";
    btn.textContent = "+ Add to cart";
    btn.addEventListener("click", () => {
      add(name, price);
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

  function ready() {
    if (!Object.keys(cart).length) { hint.textContent = "Please add an item first."; return false; }
    if (!document.querySelector("#orderName").value.trim()) { hint.textContent = "Please enter your name."; return false; }
    hint.textContent = "";
    return true;
  }

  document.querySelector(".cart-messenger").addEventListener("click", async () => {
    if (!ready()) return;
    const text = orderText();
    try {
      await navigator.clipboard.writeText(text);
      hint.textContent = "Order copied! Paste it in the Messenger chat and press send.";
    } catch (e) {
      window.prompt("Copy your order, then paste it in Messenger:", text);
    }
    window.open("https://m.me/" + SHOP_MESSENGER, "_blank");
  });

  document.querySelector(".cart-email").addEventListener("click", () => {
    if (!ready()) return;
    window.location.href = "mailto:" + SHOP_EMAIL + "?subject=" +
      encodeURIComponent("New order") + "&body=" + encodeURIComponent(orderText());
  });

  render();
})();

