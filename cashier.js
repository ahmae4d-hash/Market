/* ============================================================
   cashier.js — POS cashier screen: cart, keyboard shortcuts,
   short-code (SKU) entry, flexible search, hold/park, checkout.
   ============================================================ */

var posProducts = [];
var activeCart = [];   // [{ product, qty }]
var skuBuffer = "";

function loadPosProducts() {
  return dbGetAll("products").then(function (products) {
    posProducts = products;
    renderProductGrid(posProducts);
    return posProducts;
  });
}

/* ---------------- Rendering ---------------- */

function renderProductGrid(products) {
  var grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = "";
  products.forEach(function (p) {
    var tile = document.createElement("div");
    tile.className = "prodTile" + (p.stock <= p.reorderLimit ? " lowStock" : "");
    tile.innerHTML =
      '<span class="prodSku">' + p.sku + "</span>" +
      "<span>" + p.name + "</span>" +
      '<span class="prodPrice">' + p.sellPrice.toFixed(2) + "</span>";
    tile.addEventListener("click", function () { addProductToCart(p); });
    grid.appendChild(tile);
  });
}

function renderSuggestions(products) {
  var box = document.getElementById("suggestions");
  if (!box) return;
  box.innerHTML = "";
  if (!products.length) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  products.forEach(function (p) {
    var item = document.createElement("div");
    item.className = "sugItem";
    item.innerHTML = "<span>" + p.name + "</span><span>" + p.sellPrice.toFixed(2) + "</span>";
    item.addEventListener("click", function () {
      addProductToCart(p);
      box.innerHTML = "";
      box.classList.add("hidden");
      var input = document.getElementById("posSearchInput");
      if (input) { input.value = ""; input.focus(); }
    });
    box.appendChild(item);
  });
}

function renderCart() {
  var list = document.getElementById("cartList");
  if (!list) return;
  list.innerHTML = "";
  activeCart.forEach(function (line, idx) {
    var row = document.createElement("div");
    row.className = "cartRow";
    row.innerHTML =
      "<span>" + line.product.name + "</span>" +
      '<div class="qtyBtns">' +
        '<button type="button" data-idx="' + idx + '" data-action="dec">-</button>' +
        "<span>" + line.qty + "</span>" +
        '<button type="button" data-idx="' + idx + '" data-action="inc">+</button>' +
      "</div>" +
      '<span class="lineTotal">' + (line.qty * line.product.sellPrice).toFixed(2) + "</span>" +
      '<button type="button" class="removeBtn" data-idx="' + idx + '" data-action="remove">×</button>';
    list.appendChild(row);
  });

  list.querySelectorAll("button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var idx = Number(btn.getAttribute("data-idx"));
      var action = btn.getAttribute("data-action");
      if (action === "inc") changeQty(idx, 1);
      if (action === "dec") changeQty(idx, -1);
      if (action === "remove") removeCartLine(idx);
    });
  });

  document.getElementById("cartTotal").textContent = calcCartTotal().toFixed(2);
}

function renderParkedList() {
  var ul = document.getElementById("parkedList");
  if (!ul) return;
  dbGetAll("parked").then(function (parked) {
    ul.innerHTML = "";
    if (!parked.length) {
      ul.innerHTML = '<li style="justify-content:center;color:#999;">لا توجد فواتير معلقة</li>';
      return;
    }
    parked.forEach(function (bill) {
      var li = document.createElement("li");
      li.innerHTML =
        "<span>فاتورة #" + bill.id + " (" + bill.items.length + " عناصر)</span>" +
        '<button type="button" class="btnPrimary" data-id="' + bill.id + '">استرجاع</button>';
      li.querySelector("button").addEventListener("click", function () {
        recallBill(bill.id);
      });
      ul.appendChild(li);
    });
  });
}

/* ---------------- Cart operations ---------------- */

function addProductToCart(product) {
  var existing = activeCart.find(function (l) { return l.product.id === product.id; });
  if (existing) {
    existing.qty += 1;
  } else {
    activeCart.push({ product: product, qty: 1 });
  }
  renderCart();
}

function changeQty(idx, delta) {
  var line = activeCart[idx];
  if (!line) return;
  line.qty += delta;
  if (line.qty <= 0) activeCart.splice(idx, 1);
  renderCart();
}

function removeCartLine(idx) {
  activeCart.splice(idx, 1);
  renderCart();
}

function calcCartTotal() {
  return activeCart.reduce(function (sum, l) { return sum + l.qty * l.product.sellPrice; }, 0);
}

function clearCart() {
  activeCart = [];
  renderCart();
}

/* ---------------- Hold / Park bills ---------------- */

function holdCurrentBill() {
  if (!activeCart.length) return;
  var bill = { id: "P" + Date.now(), items: activeCart, createdAt: new Date().toISOString() };
  dbPut("parked", bill).then(function () {
    clearCart();
    renderParkedList();
  });
}

function recallBill(id) {
  dbGetAll("parked").then(function (parked) {
    var bill = parked.find(function (b) { return b.id === id; });
    if (!bill) return;
    activeCart = bill.items;
    renderCart();
    dbDelete("parked", id).then(renderParkedList);
  });
}

function startNewBill() {
  if (activeCart.length) {
    var confirmHold = window.confirm("توجد فاتورة نشطة. هل تريد تعليقها قبل بدء فاتورة جديدة؟");
    if (confirmHold) {
      holdCurrentBill();
      return;
    }
  }
  clearCart();
}

/* ---------------- Checkout / receipt ---------------- */

function checkoutCart() {
  if (!activeCart.length) return;
  var revenue = calcCartTotal();
  var cost = activeCart.reduce(function (sum, l) { return sum + l.qty * l.product.buyPrice; }, 0);
  var invoice = {
    id: String(Date.now()),
    date: new Date().toISOString(),
    items: activeCart.map(function (l) {
      return {
        id: l.product.id, name: l.product.name, category: l.product.category,
        qty: l.qty, buyPrice: l.product.buyPrice, sellPrice: l.product.sellPrice
      };
    }),
    revenue: revenue,
    cost: cost,
    profit: revenue - cost,
    synced: navigator.onLine
  };

  var savePromise = navigator.onLine
    ? dbPut("invoices", invoice).then(function () { return simulateServerPush(invoice); })
    : queueInvoiceForSync(invoice);

  savePromise.then(function () {
    // decrement stock locally
    activeCart.forEach(function (line) {
      line.product.stock = Math.max(0, line.product.stock - line.qty);
      dbPut("products", line.product);
    });
    showReceipt(invoice);
    clearCart();
    loadPosProducts();
    if (typeof refreshDashboard === "function") refreshDashboard();
  });
}

function showReceipt(invoice) {
  var content = document.getElementById("receiptContent");
  var html = "<div class='receiptLine'><strong>فاتورة #" + invoice.id + "</strong></div>";
  invoice.items.forEach(function (item) {
    html += "<div class='receiptLine'><span>" + item.name + " × " + item.qty + "</span><span>" +
      (item.qty * item.sellPrice).toFixed(2) + "</span></div>";
  });
  html += "<div class='receiptTotal'>الإجمالي: " + invoice.revenue.toFixed(2) + "</div>";
  content.innerHTML = html;
  document.getElementById("receiptModal").classList.remove("hidden");
}

/* ---------------- Keyboard handling ---------------- */

function initCashierKeyboard() {
  var searchInput = document.getElementById("posSearchInput");

  document.addEventListener("keydown", function (e) {
    var cashierVisible = document.getElementById("cashierView").classList.contains("active");
    if (!cashierVisible) return;

    if (e.key === "F1") {
      e.preventDefault();
      startNewBill();
      return;
    }
    if (e.key === "F2") {
      e.preventDefault();
      if (searchInput) searchInput.focus();
      return;
    }
    if (e.key === "F5") {
      e.preventDefault();
      checkoutCart();
      return;
    }

    var typingInInput = document.activeElement === searchInput;

    if (!typingInInput) {
      if (e.key === "+") {
        e.preventDefault();
        if (activeCart.length) changeQty(activeCart.length - 1, 1);
        return;
      }
      if (e.key === "-") {
        e.preventDefault();
        if (activeCart.length) changeQty(activeCart.length - 1, -1);
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        skuBuffer += e.key;
        document.getElementById("skuBuffer").textContent = skuBuffer;
        return;
      }
      if (e.key === "Enter" && skuBuffer) {
        var product = findProductBySku(skuBuffer, posProducts);
        if (product) addProductToCart(product);
        skuBuffer = "";
        document.getElementById("skuBuffer").textContent = "";
        return;
      }
      if (e.key === "Escape") {
        skuBuffer = "";
        document.getElementById("skuBuffer").textContent = "";
      }
    }
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var query = searchInput.value.trim();
      if (!query) { renderSuggestions([]); return; }
      renderSuggestions(searchProducts(query, posProducts));
    });

    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var query = searchInput.value.trim();
        // Try exact SKU first, then fall back to the top flexible match.
        var bySku = findProductBySku(query, posProducts);
        var results = bySku ? [bySku] : searchProducts(query, posProducts);
        if (results.length) {
          addProductToCart(results[0]);
          searchInput.value = "";
          renderSuggestions([]);
        }
      }
    });
  }
}

function initCashierUI() {
  document.getElementById("btnHoldBill").addEventListener("click", holdCurrentBill);
  document.getElementById("btnNewBill").addEventListener("click", startNewBill);
  document.getElementById("btnCheckout").addEventListener("click", checkoutCart);
  document.getElementById("btnCloseReceipt").addEventListener("click", function () {
    document.getElementById("receiptModal").classList.add("hidden");
  });
  initCashierKeyboard();
  renderCart();
  renderParkedList();
}
