/* ============================================================
   data.js — seed product catalog
   ============================================================ */

var SEED_PRODUCTS = [
  { id: "1001", sku: "10", name: "لبن جهينة كامل الدسم 1لتر", category: "ألبان", buyPrice: 18, sellPrice: 22, stock: 50, reorderLimit: 10 },
  { id: "1002", sku: "11", name: "لبن جهينة خالي الدسم 1لتر", category: "ألبان", buyPrice: 17, sellPrice: 21, stock: 40, reorderLimit: 10 },
  { id: "1003", sku: "12", name: "زبادي جهينة بلدي", category: "ألبان", buyPrice: 5, sellPrice: 7, stock: 100, reorderLimit: 20 },
  { id: "1004", sku: "13", name: "جبنة جهينة مربعات", category: "ألبان", buyPrice: 12, sellPrice: 16, stock: 60, reorderLimit: 15 },
  { id: "1019", sku: "14", name: "جبنة قريش جهينة", category: "ألبان", buyPrice: 9, sellPrice: 12, stock: 35, reorderLimit: 10 },
  { id: "1005", sku: "20", name: "كوكاكولا 1.5 لتر", category: "مشروبات", buyPrice: 10, sellPrice: 14, stock: 80, reorderLimit: 20 },
  { id: "1006", sku: "21", name: "سبرايت 1.5 لتر", category: "مشروبات", buyPrice: 10, sellPrice: 14, stock: 70, reorderLimit: 20 },
  { id: "1007", sku: "22", name: "عصير جهينة مانجو", category: "مشروبات", buyPrice: 8, sellPrice: 11, stock: 90, reorderLimit: 15 },
  { id: "1008", sku: "23", name: "مياه معدنية 600 مل", category: "مشروبات", buyPrice: 2, sellPrice: 4, stock: 200, reorderLimit: 40 },
  { id: "1020", sku: "24", name: "شاي ليبتون 100 فتلة", category: "مشروبات", buyPrice: 22, sellPrice: 28, stock: 55, reorderLimit: 10 },
  { id: "1009", sku: "30", name: "خبز توست بلدي", category: "مخبوزات", buyPrice: 6, sellPrice: 9, stock: 30, reorderLimit: 10 },
  { id: "1010", sku: "31", name: "كرواسون بالشوكولاتة", category: "مخبوزات", buyPrice: 4, sellPrice: 6, stock: 45, reorderLimit: 10 },
  { id: "1011", sku: "32", name: "كيك فانيليا", category: "مخبوزات", buyPrice: 15, sellPrice: 20, stock: 25, reorderLimit: 5 },
  { id: "1012", sku: "40", name: "شيبسي طماطم", category: "وجبات خفيفة", buyPrice: 3, sellPrice: 5, stock: 150, reorderLimit: 30 },
  { id: "1013", sku: "41", name: "بسكويت أوريو", category: "وجبات خفيفة", buyPrice: 4, sellPrice: 6, stock: 120, reorderLimit: 25 },
  { id: "1014", sku: "42", name: "شوكولاتة كيت كات", category: "وجبات خفيفة", buyPrice: 5, sellPrice: 8, stock: 100, reorderLimit: 20 },
  { id: "1015", sku: "50", name: "أرز مصري 1 كجم", category: "بقالة", buyPrice: 20, sellPrice: 26, stock: 60, reorderLimit: 15 },
  { id: "1016", sku: "51", name: "سكر 1 كجم", category: "بقالة", buyPrice: 15, sellPrice: 19, stock: 70, reorderLimit: 15 },
  { id: "1017", sku: "52", name: "زيت طعام 1 لتر", category: "بقالة", buyPrice: 35, sellPrice: 42, stock: 40, reorderLimit: 10 },
  { id: "1018", sku: "53", name: "مكرونة 400 جم", category: "بقالة", buyPrice: 8, sellPrice: 11, stock: 90, reorderLimit: 20 }
];

function seedProductsIfEmpty() {
  return dbGetAll("products").then(function (existing) {
    if (existing && existing.length > 0) return existing;
    return dbBulkPut("products", SEED_PRODUCTS).then(function () {
      return SEED_PRODUCTS;
    });
  });
}
