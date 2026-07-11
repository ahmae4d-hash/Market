/* ============================================================
   db.js — IndexedDB wrapper (offline-first storage layer)
   Stores: products, invoices, parked, syncQueue
   ============================================================ */

var DB_NAME = "hyper_db";
var DB_VERSION = 1;
var dbInstance = null;

function openDB() {
  return new Promise(function (resolve, reject) {
    if (dbInstance) return resolve(dbInstance);

    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB غير متاح في هذا المتصفح"));
      return;
    }

    var request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = function (event) {
      var db = event.target.result;
      if (!db.objectStoreNames.contains("products")) {
        db.createObjectStore("products", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("invoices")) {
        db.createObjectStore("invoices", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("parked")) {
        db.createObjectStore("parked", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("syncQueue")) {
        db.createObjectStore("syncQueue", { keyPath: "id" });
      }
    };

    request.onsuccess = function (event) {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = function (event) {
      reject(event.target.error);
    };
  });
}

function dbGetAll(storeName) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readonly");
      var store = tx.objectStore(storeName);
      var req = store.getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  });
}

function dbPut(storeName, obj) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var store = tx.objectStore(storeName);
      var req = store.put(obj);
      req.onsuccess = function () { resolve(obj); };
      req.onerror = function () { reject(req.error); };
    });
  });
}

function dbBulkPut(storeName, items) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var store = tx.objectStore(storeName);
      items.forEach(function (item) { store.put(item); });
      tx.oncomplete = function () { resolve(items); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}

function dbDelete(storeName, id) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var store = tx.objectStore(storeName);
      var req = store.delete(id);
      req.onsuccess = function () { resolve(true); };
      req.onerror = function () { reject(req.error); };
    });
  });
}

function dbClear(storeName) {
  return openDB().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, "readwrite");
      var store = tx.objectStore(storeName);
      var req = store.clear();
      req.onsuccess = function () { resolve(true); };
      req.onerror = function () { reject(req.error); };
    });
  });
}
