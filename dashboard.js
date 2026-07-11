/* ============================================================
   dashboard.js — manager dashboard: analytics, inventory CRUD,
   bulk CSV import.
   ============================================================ */

var dashProducts = [];

function refreshDashboard() {
  return Promise.all([dbGetAll("products"), dbGetAll("invoices")]).then(function (results) {
    dashProducts = results[0];
    var invoices = results[1];
    renderInventoryTable(dashProducts);
    renderAnalytics(invoices);
    renderCategoryBreakdown(invoices);
    refreshSyncQueueCount();
  });
}

/* ---------------- Analytics ---------------- */

function renderAnalytics(invoices) {
  var revenue = 0, cost = 0;
  invoices.forEach(function (inv) { revenue += inv.revenue; cost += inv.cost; });
  document.getElementById("statRevenue").textContent = revenue.toFixed(2);
  document.getElementById("statCost").textContent = cost.toFixed(2);
  document.getElementById("statProfit").textContent = (revenue - cost).toFixed(2);
  document.getElementById("statInvoices").textContent = String(invoices.length);
}

function renderCategoryBreakdown(invoices) {
  var byCategory = {};
  invoices.forEach(function (inv) {
    inv.items.forEach(function (item) {
      if (!byCategory[item.category]) byCategory[item.category] = { revenue: 0, cost: 0 };
      byCategory[item.category].revenue += item.qty * item.sellPrice;
      byCategory[item.category].cost += item.qty * item.buyPrice;
    });
  });

  var body = document.getElementById("categoryBreakdownBody");
  body.innerHTML = "";
  var categories = Object.keys(byCategory);
  if (!categories.length) {
    body.innerHTML = '<tr><td colspan="4" style="color:#9aa5b8;">لا توجد مبيعات مسجلة بعد</td></tr>';
    return;
  }
  categories.forEach(function (cat) {
    var data = byCategory[cat];
    var profit = data.revenue - data.cost;
    var row = document.createElement("tr");
    row.innerHTML =
      "<td>" + cat + "</td>" +
      "<td>" + data.revenue.toFixed(2) + "</td>" +
      "<td>" + data.cost.toFixed(2) + "</td>" +
      "<td>" + profit.toFixed(2) + "</td>";
    body.appendChild(row);
  });
}

/* ---------------- Inventory table ---------------- */

function renderInventoryTable(products) {
  var body = document.getElementById("inventoryBody");
  body.innerHTML = "";
  products.forEach(function (p) {
    var row = document.createElement("tr");
    if (p.stock <= p.reorderLimit) row.classList.add("lowStock");
    row.innerHTML =
      "<td>" + p.id + "</td>" +
      "<td>" + p.sku + "</td>" +
      "<td>" + p.name + "</td>" +
      "<td>" + p.category + "</td>" +
      "<td>" + p.buyPrice.toFixed(2) + "</td>" +
      "<td>" + p.sellPrice.toFixed(2) + "</td>" +
      "<td>" + p.stock + "</td>" +
      "<td>" +
        '<button type="button" class="btnEdit" data-id="' + p.id + '">تعديل</button>' +
        '<button type="button" class="btnDanger" data-id="' + p.id + '">حذف</button>' +
      "</td>";
    row.querySelector(".btnEdit").addEventListener("click", function () { openProductForm(p); });
    row.querySelector(".btnDanger").addEventListener("click", function () { deleteProduct(p.id); });
    body.appendChild(row);
  });
}

function openProductForm(product) {
  var form = document.getElementById("productForm");
  form.classList.remove("hidden");
  if (product) {
    document.getElementById("pf_editingId").value = product.id;
    document.getElementById("pf_id").value = product.id;
    document.getElementById("pf_sku").value = product.sku;
    document.getElementById("pf_name").value = product.name;
    document.getElementById("pf_category").value = product.category;
    document.getElementById("pf_buyPrice").value = product.buyPrice;
    document.getElementById("pf_sellPrice").value = product.sellPrice;
    document.getElementById("pf_stock").value = product.stock;
    document.getElementById("pf_reorderLimit").value = product.reorderLimit;
  } else {
    form.reset();
    document.getElementById("pf_editingId").value = "";
  }
}

function closeProductForm() {
  var form = document.getElementById("productForm");
  form.reset();
  form.classList.add("hidden");
}

function saveProductFromForm(e) {
  e.preventDefault();
  var product = {
    id: document.getElementById("pf_id").value.trim(),
    sku: document.getElementById("pf_sku").value.trim(),
    name: document.getElementById("pf_name").value.trim(),
    category: document.getElementById("pf_category").value.trim(),
    buyPrice: parseFloat(document.getElementById("pf_buyPrice").value) || 0,
    sellPrice: parseFloat(document.getElementById("pf_sellPrice").value) || 0,
    stock: parseInt(document.getElementById("pf_stock").value, 10) || 0,
    reorderLimit: parseInt(document.getElementById("pf_reorderLimit").value, 10) || 0
  };
  dbPut("products", product).then(function () {
    closeProductForm();
    refreshDashboard();
    loadPosProducts();
  });
}

function deleteProduct(id) {
  if (!window.confirm("تأكيد حذف المنتج؟")) return;
  dbDelete("products", id).then(function () {
    refreshDashboard();
    loadPosProducts();
  });
}

/* ---------------- Bulk CSV import ---------------- */

function importCsvProducts() {
  var raw = document.getElementById("csvInput").value.trim();
  var resultBox = document.getElementById("csvResult");
  if (!raw) { resultBox.textContent = "لا توجد بيانات لاستيرادها."; return; }

  var lines = raw.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
  var imported = [];
  var errors = 0;

  lines.forEach(function (line) {
    var parts = line.split(",").map(function (p) { return p.trim(); });
    if (parts.length < 8) { errors++; return; }
    var product = {
      id: parts[0], sku: parts[1], name: parts[2], category: parts[3],
      buyPrice: parseFloat(parts[4]) || 0, sellPrice: parseFloat(parts[5]) || 0,
      stock: parseInt(parts[6], 10) || 0, reorderLimit: parseInt(parts[7], 10) || 0
    };
    if (!product.id || !product.name) { errors++; return; }
    imported.push(product);
  });

  if (!imported.length) {
    resultBox.textContent = "لم يتم استيراد أي منتج. تحقق من صيغة البيانات.";
    return;
  }

  dbBulkPut("products", imported).then(function () {
    resultBox.textContent = "تم استيراد " + imported.length + " منتج بنجاح" + (errors ? (" (" + errors + " سطر تم تجاهله)") : ".");
    document.getElementById("csvInput").value = "";
    refreshDashboard();
    loadPosProducts();
  });
}

/* ---------------- Init ---------------- */

function initDashboardUI() {
  document.getElementById("btnShowAddProduct").addEventListener("click", function () { openProductForm(null); });
  document.getElementById("productForm").addEventListener("submit", saveProductFromForm);
  document.getElementById("pf_cancel").addEventListener("click", closeProductForm);
  document.getElementById("btnImportCsv").addEventListener("click", importCsvProducts);
  refreshDashboard();
}
