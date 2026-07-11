/* ============================================================
   sync.js — online/offline detection + background sync of
   queued offline invoices to the "manager server" (simulated).
   ============================================================ */

function updateConnectionBadge() {
  var badge = document.getElementById("connBadge");
  if (!badge) return;
  if (navigator.onLine) {
    badge.textContent = "متصل";
    badge.classList.remove("offline");
    badge.classList.add("online");
  } else {
    badge.textContent = "غير متصل";
    badge.classList.remove("online");
    badge.classList.add("offline");
  }
}

function addSyncLogEntry(text, status) {
  var log = document.getElementById("syncLog");
  if (!log) return;
  var li = document.createElement("li");
  li.className = status || "pending";
  var time = new Date().toLocaleTimeString("ar-EG");
  li.textContent = "[" + time + "] " + text;
  log.insertBefore(li, log.firstChild);
}

/**
 * Simulate a POST of an invoice to a central server.
 * Uses fetch() when possible; if the network call fails for any reason
 * (no real backend exists in this offline-first demo), it still resolves
 * after a short simulated delay so the sync flow can be demonstrated end
 * to end without needing an actual server.
 */
function simulateServerPush(invoice) {
  return new Promise(function (resolve) {
    try {
      fetch("/api/sync-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invoice)
      })
        .then(function () { resolve(true); })
        .catch(function () {
          setTimeout(function () { resolve(true); }, 400);
        });
    } catch (e) {
      setTimeout(function () { resolve(true); }, 400);
    }
  });
}

function queueInvoiceForSync(invoice) {
  invoice.synced = false;
  return dbPut("syncQueue", invoice).then(function () {
    addSyncLogEntry("فاتورة #" + invoice.id + " بانتظار الاتصال بالإنترنت", "pending");
    return refreshSyncQueueCount();
  });
}

function refreshSyncQueueCount() {
  return dbGetAll("syncQueue").then(function (queue) {
    var el = document.getElementById("statQueue");
    if (el) el.textContent = String(queue.length);
    return queue.length;
  });
}

function processSyncQueue() {
  if (!navigator.onLine) return Promise.resolve();
  return dbGetAll("syncQueue").then(function (queue) {
    if (!queue.length) return;
    var chain = Promise.resolve();
    queue.forEach(function (invoice) {
      chain = chain.then(function () {
        return simulateServerPush(invoice).then(function () {
          invoice.synced = true;
          return dbPut("invoices", invoice)
            .then(function () { return dbDelete("syncQueue", invoice.id); })
            .then(function () {
              addSyncLogEntry("تمت مزامنة فاتورة #" + invoice.id + " مع لوحة المدير", "synced");
              return refreshSyncQueueCount();
            });
        });
      });
    });
    return chain.then(function () {
      if (typeof refreshDashboard === "function") refreshDashboard();
    });
  });
}

function initSyncListeners() {
  updateConnectionBadge();
  refreshSyncQueueCount();

  window.addEventListener("online", function () {
    updateConnectionBadge();
    addSyncLogEntry("تم استعادة الاتصال بالإنترنت — جاري المزامنة...", "pending");
    processSyncQueue();
  });

  window.addEventListener("offline", function () {
    updateConnectionBadge();
    addSyncLogEntry("انقطع الاتصال بالإنترنت — سيتم حفظ الفواتير محليًا", "pending");
  });

  // Attempt an initial sync in case there were queued invoices from a
  // previous offline session and we are already online now.
  processSyncQueue();
}
