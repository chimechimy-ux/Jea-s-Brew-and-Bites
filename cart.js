
let cart = JSON.parse(localStorage.getItem("cart") || "[]");

const sizeSelect = document.getElementById("drinkSize");
const quantityInput = document.getElementById("quantity");
const addonInputs = document.querySelectorAll(".addon");

function calculateItemTotal() {
    const sizePrice = Number(
        sizeSelect.selectedOptions[0].dataset.price
    );

    let addonPrice = 0;

    addonInputs.forEach(addon => {
        if (addon.checked) {
            addonPrice += Number(addon.dataset.price);
        }
    });

    const quantity = Math.max(1, Number(quantityInput.value) || 1);

    document.getElementById("itemTotal").textContent =
        "Total: ₱" + (sizePrice + addonPrice) * quantity;
}

sizeSelect.addEventListener("change", calculateItemTotal);
quantityInput.addEventListener("input", calculateItemTotal);

addonInputs.forEach(addon => {
    addon.addEventListener("change", calculateItemTotal);
});

function addToCart() {
    const user = JSON.parse(localStorage.getItem("loggedInUser") || "null");

    if (!user || user.role !== "customer") {
        alert("Please log in as a customer first.");
        window.location.href = "login.html";
        return;
    }

    const size = sizeSelect.value;
    const sizePrice = Number(sizeSelect.selectedOptions[0].dataset.price);

    const selectedAddons = [];
    let addonPrice = 0;

    addonInputs.forEach(addon => {
        if (addon.checked) {
            selectedAddons.push(addon.value);
            addonPrice += Number(addon.dataset.price);
        }
    });

    const quantity = Math.max(1, Number(quantityInput.value) || 1);

    cart.push({
        name: "Iced Spanish Latte",
        size: size,
        addons: selectedAddons,
        price: sizePrice + addonPrice,
        quantity: quantity,
        subtotal: (sizePrice + addonPrice) * quantity
    });

    localStorage.setItem("cart", JSON.stringify(cart));

    displayCart();
    alert("Added to cart!");
}

function displayCart() {
    const container = document.getElementById("cartItems");
    const totalDisplay = document.getElementById("cartTotal");

    container.innerHTML = "";

    let total = 0;

    cart.forEach((item, index) => {
        total += item.subtotal;

        const div = document.createElement("div");
        div.style.cssText = "padding:12px;border-bottom:1px solid #ddd";

        const details = document.createElement("p");
        details.textContent =
            item.name + " | " + item.size +
            " | Add-ons: " + (item.addons.join(", ") || "None") +
            " | Quantity: " + item.quantity +
            " | ₱" + item.subtotal;

        const remove = document.createElement("button");
        remove.textContent = "Remove";
        remove.onclick = () => {
            cart.splice(index, 1);
            localStorage.setItem("cart", JSON.stringify(cart));
            displayCart();
        };

        div.appendChild(details);
        div.appendChild(remove);
        container.appendChild(div);
    });

    totalDisplay.textContent = "Total: ₱" + total;
}

function checkout() {
    const user = JSON.parse(localStorage.getItem("loggedInUser") || "null");

    if (!user || user.role !== "customer") {
        alert("Please log in first.");
        window.location.href = "login.html";
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    let orders = JSON.parse(localStorage.getItem("orders") || "[]");

    const total = cart.reduce((sum, item) => sum + item.subtotal, 0);

    orders.push({
        email: user.email,
        customer: user.name,
        items: cart,
        total: total,
        status: "Pending",
        date: new Date().toLocaleString()
    });

    localStorage.setItem("orders", JSON.stringify(orders));
    localStorage.removeItem("cart");
    cart = [];

    alert("Order placed successfully!");
    window.location.href = "customer-dashboard.html";
}

calculateItemTotal();
displayCart();
