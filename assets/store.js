(function () {
  "use strict";

  var CART_KEY = "211-department-store-cart";
  var cart = readCart();
  var activeFilter = "all";

  function readCart() {
    try {
      var stored = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(stored)) return [];
      return stored
        .filter(function (item) {
          return item && item.id && item.name && Number(item.price) >= 0 && Number(item.quantity) > 0;
        })
        .map(function (item) {
          return {
            id: String(item.id),
            name: String(item.name),
            price: Number(item.price),
            quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
            category: String(item.category || ""),
            art: String(item.art || "art-mug")
          };
        });
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
      /* The bag still works for the current page if storage is unavailable. */
    }
  }

  function money(value) {
    return "$" + Number(value).toFixed(2);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function totalQuantity() {
    return cart.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  }

  function subtotal() {
    return cart.reduce(function (sum, item) {
      return sum + item.price * item.quantity;
    }, 0);
  }

  function updateCount() {
    var count = document.getElementById("cartCount");
    if (count) count.textContent = String(totalQuantity());
  }

  function itemMarkup(item) {
    return (
      '<div class="cart-item" data-cart-id="' + escapeHtml(item.id) + '">' +
        '<div class="cart-thumb">' +
          '<svg viewBox="0 0 120 120" aria-hidden="true"><use href="assets/product-sprite.svg#' + escapeHtml(item.art) + '"></use></svg>' +
        "</div>" +
        '<div>' +
          '<p class="cart-item-name">' + escapeHtml(item.name) + "</p>" +
          '<p class="cart-item-meta">' + escapeHtml(item.category) + "</p>" +
          '<div class="qty-controls">' +
            '<button class="qty-btn" type="button" data-qty="-1" aria-label="Decrease quantity">−</button>' +
            "<span>" + item.quantity + "</span>" +
            '<button class="qty-btn" type="button" data-qty="1" aria-label="Increase quantity">+</button>' +
          "</div>" +
          '<button class="cart-remove" type="button" data-remove>Remove</button>' +
        "</div>" +
        '<div class="cart-line-total">' + money(item.price * item.quantity) + "</div>" +
      "</div>"
    );
  }

  function renderCart() {
    var items = document.getElementById("cartItems");
    if (!items) return;

    if (!cart.length) {
      items.innerHTML = '<p class="cart-empty">Your bag is empty. Add something useful from the 211 edit.</p>';
    } else {
      items.innerHTML = cart.map(itemMarkup).join("");
    }

    var subtotalNode = document.getElementById("cartSubtotal");
    if (subtotalNode) subtotalNode.textContent = money(subtotal());

    var checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) checkoutBtn.disabled = !cart.length;
    updateCount();
  }

  function addToCart(button) {
    var id = button.getAttribute("data-id");
    var existing = cart.find(function (item) { return item.id === id; });

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        id: id,
        name: button.getAttribute("data-name") || "211 Department Store item",
        price: Number(button.getAttribute("data-price")) || 0,
        quantity: 1,
        category: button.getAttribute("data-category") || "211 Department Store",
        art: button.getAttribute("data-art") || "art-mug"
      });
    }

    saveCart();
    renderCart();
    showToast("Added to your bag");
    openCart();
  }

  function changeQuantity(id, delta) {
    var item = cart.find(function (entry) { return entry.id === id; });
    if (!item) return;

    item.quantity += delta;
    if (item.quantity <= 0) {
      cart = cart.filter(function (entry) { return entry.id !== id; });
    }
    saveCart();
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter(function (entry) { return entry.id !== id; });
    saveCart();
    renderCart();
  }

  function openCart() {
    var drawer = document.getElementById("cartDrawer");
    var overlay = document.getElementById("cartOverlay");
    var button = document.getElementById("cartOpen");
    if (!drawer || !overlay) return;
    drawer.classList.add("open");
    overlay.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    if (button) button.setAttribute("aria-expanded", "true");
  }

  function closeCart() {
    var drawer = document.getElementById("cartDrawer");
    var overlay = document.getElementById("cartOverlay");
    var button = document.getElementById("cartOpen");
    if (!drawer || !overlay) return;
    drawer.classList.remove("open");
    overlay.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    if (button) button.setAttribute("aria-expanded", "false");
  }

  var toastTimer;
  function showToast(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2200);
  }

  function applyFilter(filter) {
    activeFilter = filter || "all";
    var cards = Array.prototype.slice.call(document.querySelectorAll(".product-card"));
    var queryNode = document.getElementById("searchInput");
    var query = queryNode ? queryNode.value.trim().toLowerCase() : "";
    var visible = 0;
    var effectiveFilter = activeFilter === "gifts" ? "stationery" : activeFilter;

    cards.forEach(function (card) {
      var category = card.getAttribute("data-category") || "";
      var haystack = ((card.getAttribute("data-search") || "") + " " + card.textContent).toLowerCase();
      var categoryMatch = effectiveFilter === "all" || category === effectiveFilter;
      var searchMatch = !query || haystack.indexOf(query) !== -1;
      var show = categoryMatch && searchMatch;
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });

    Array.prototype.slice.call(document.querySelectorAll(".filter-btn")).forEach(function (button) {
      button.classList.toggle("active", button.getAttribute("data-filter") === activeFilter);
    });

    var noResults = document.getElementById("noResults");
    if (noResults) noResults.classList.toggle("show", visible === 0);
  }

  function scrollToProducts() {
    var products = document.getElementById("products");
    if (products) products.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function initShop() {
    var searchToggle = document.getElementById("searchToggle");
    var searchPanel = document.getElementById("searchPanel");
    var searchInput = document.getElementById("searchInput");
    var searchSubmit = document.getElementById("searchSubmit");
    var cartOpen = document.getElementById("cartOpen");
    var cartClose = document.getElementById("cartClose");
    var cartOverlay = document.getElementById("cartOverlay");
    var checkoutBtn = document.getElementById("checkoutBtn");

    renderCart();

    if (searchToggle && searchPanel) {
      searchToggle.addEventListener("click", function () {
        var isOpen = searchPanel.classList.toggle("open");
        searchToggle.setAttribute("aria-expanded", String(isOpen));
        if (isOpen && searchInput) searchInput.focus();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applyFilter(activeFilter);
      });
    }

    if (searchSubmit) {
      searchSubmit.addEventListener("click", function () {
        applyFilter(activeFilter);
        scrollToProducts();
      });
    }

    Array.prototype.slice.call(document.querySelectorAll(".filter-btn")).forEach(function (button) {
      button.addEventListener("click", function () {
        applyFilter(button.getAttribute("data-filter"));
      });
    });

    Array.prototype.slice.call(document.querySelectorAll("[data-jump-filter], [data-nav-filter]")).forEach(function (link) {
      link.addEventListener("click", function () {
        var filter = link.getAttribute("data-jump-filter") || link.getAttribute("data-nav-filter");
        applyFilter(filter);
        scrollToProducts();
      });
    });

    document.addEventListener("click", function (event) {
      var addButton = event.target.closest(".add-btn");
      if (addButton) {
        addToCart(addButton);
        return;
      }

      var quantityButton = event.target.closest("[data-qty]");
      if (quantityButton) {
        var itemRow = quantityButton.closest("[data-cart-id]");
        if (itemRow) changeQuantity(itemRow.getAttribute("data-cart-id"), Number(quantityButton.getAttribute("data-qty")));
        return;
      }

      var removeButton = event.target.closest("[data-remove]");
      if (removeButton) {
        var removeRow = removeButton.closest("[data-cart-id]");
        if (removeRow) removeItem(removeRow.getAttribute("data-cart-id"));
      }
    });

    if (cartOpen) cartOpen.addEventListener("click", openCart);
    if (cartClose) cartClose.addEventListener("click", closeCart);
    if (cartOverlay) cartOverlay.addEventListener("click", closeCart);
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", function () {
        if (!cart.length) return;
        saveCart();
        window.location.href = "checkout.html";
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeCart();
    });
  }

  function checkoutItemMarkup(item) {
    return (
      '<div class="order-item">' +
        '<div class="order-thumb"><svg viewBox="0 0 120 120" aria-hidden="true"><use href="assets/product-sprite.svg#' + escapeHtml(item.art) + '"></use></svg></div>' +
        "<div>" +
          '<p class="order-item-name">' + escapeHtml(item.name) + "</p>" +
          '<p class="order-item-meta">Qty ' + item.quantity + "</p>" +
        "</div>" +
        '<span class="order-item-price">' + money(item.price * item.quantity) + "</span>" +
      "</div>"
    );
  }

  function addHiddenField(container, name, value) {
    var input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value);
    container.appendChild(input);
  }

  function renderCheckout() {
    var content = document.getElementById("checkoutContent");
    var empty = document.getElementById("checkoutEmpty");
    var items = document.getElementById("checkoutItems");
    var subtotalNode = document.getElementById("checkoutSubtotal");
    var totalNode = document.getElementById("checkoutTotal");
    var fields = document.getElementById("paypalFields");
    var paypalButton = document.getElementById("paypalButton");
    var notice = document.getElementById("checkoutNotice");

    if (!content || !empty) return;

    var status = new URLSearchParams(window.location.search).get("payment");
    if (status === "success") {
      cart = [];
      saveCart();
      if (notice) {
        notice.className = "notice success show";
        notice.textContent = "Payment received. Thank you! We will email your order confirmation shortly.";
      }
    } else if (status === "cancelled") {
      if (notice) {
        notice.className = "notice cancelled show";
        notice.textContent = "Payment was cancelled. No charge was made, and your bag is still here.";
      }
    }

    if (!cart.length) {
      content.style.display = "none";
      empty.style.display = "block";
      return;
    }

    content.style.display = "";
    empty.style.display = "none";
    items.innerHTML = cart.map(checkoutItemMarkup).join("");
    var orderTotal = subtotal();
    if (subtotalNode) subtotalNode.textContent = money(orderTotal);
    if (totalNode) totalNode.textContent = money(orderTotal);
    if (fields) fields.innerHTML = "";

    if (fields) {
      if (cart.length <= 10) {
        cart.forEach(function (item, index) {
          var n = index + 1;
          addHiddenField(fields, "item_name_" + n, item.name);
          addHiddenField(fields, "item_number_" + n, item.id);
          addHiddenField(fields, "amount_" + n, item.price.toFixed(2));
          addHiddenField(fields, "quantity_" + n, item.quantity);
        });
      } else {
        addHiddenField(fields, "item_name_1", "211 Department Store order");
        addHiddenField(fields, "item_number_1", "211-STORE-ORDER");
        addHiddenField(fields, "amount_1", orderTotal.toFixed(2));
        addHiddenField(fields, "quantity_1", 1);
      }
    }

    if (paypalButton) paypalButton.disabled = false;
  }

  function initCheckout() {
    if (document.getElementById("checkoutContent")) {
      renderCheckout();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initShop();
      initCheckout();
    });
  } else {
    initShop();
    initCheckout();
  }
})();
