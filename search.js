/* ============================================================
   search.js — flexible Arabic-aware search + SKU lookup
   ============================================================ */

function normalizeArabic(str) {
  if (!str) return "";
  return String(str)
    .replace(/[\u064B-\u0652]/g, "")   // remove tashkeel/diacritics
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim()
    .toLowerCase();
}

/**
 * Flexible reorder-insensitive token match.
 * Splits the query into tokens (whitespace separated) and requires every
 * token to appear as a substring of the normalized product name,
 * regardless of the order the tokens were typed in.
 * e.g. "جه لبن" or "لبن جه" both match "لبن جهينة".
 */
function matchesQuery(query, name) {
  var nq = normalizeArabic(query);
  if (!nq) return false;
  var nn = normalizeArabic(name);
  var tokens = nq.split(/\s+/).filter(Boolean);
  return tokens.every(function (t) { return nn.indexOf(t) !== -1; });
}

function searchProducts(query, products) {
  if (!query) return [];
  var results = products.filter(function (p) { return matchesQuery(query, p.name); });
  return results.slice(0, 10);
}

function findProductBySku(sku, products) {
  return products.find(function (p) { return p.sku === String(sku); }) || null;
}

function findProductById(id, products) {
  return products.find(function (p) { return p.id === String(id); }) || null;
}
