/* ============================================================
   app.js — application bootstrap + view router
   ============================================================ */

function switchView(target) {
  var dashboardView = document.getElementById("dashboardView");
  var cashierView = document.getElementById("cashierView");
  var navDashboard = document.getElementById("navDashboard");
  var navCashier = document.getElementById("navCashier");

  if (target === "cashier") {
    dashboardView.classList.remove("active");
    cashierView.classList.add("active");
    navDashboard.classList.remove("active");
    navCashier.classList.add("active");
    var searchInput = document.getElementById("posSearchInput");
    if (searchInput) searchInput.focus();
  } else {
    cashierView.classList.remove("active");
    dashboardView.classList.add("active");
    navCashier.classList.remove("active");
    navDashboard.classList.add("active");
    refreshDashboard();
  }
}

function initApp() {
  document.getElementById("navDashboard").addEventListener("click", function () { switchView("dashboard"); });
  document.getElementById("navCashier").addEventListener("click", function () { switchView("cashier"); });

  openDB()
    .then(seedProductsIfEmpty)
    .then(function () {
      initSyncListeners();
      initDashboardUI();
      return loadPosProducts();
    })
    .then(function () {
      initCashierUI();
    })
    .catch(function (err) {
      console.error("فشل تهيئة النظام:", err);
      alert("تعذر تهيئة قاعدة البيانات المحلية: " + err.message);
    });
}

document.addEventListener("DOMContentLoaded", initApp);
