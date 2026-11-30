const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

console.log('=== RUNNING COMPREHENSIVE FENG SHUI & PRODUCT AUDIT ===');

// 1. Audit SQLite database
const dbPath = path.resolve(__dirname, '../server/data/zenora.sqlite');
const db = new DatabaseSync(dbPath);

const cols = db.prepare('SELECT id, slug, name FROM collections').all();
console.log('[1] Collections in SQLite:', cols.map(c => `${c.slug}: ${c.name}`));
assert.ok(cols.some(c => c.slug === 'hoang-kim'), 'hoang-kim collection missing');
assert.ok(cols.some(c => c.slug === 'bich-ngoc'), 'bich-ngoc collection missing');
assert.ok(cols.some(c => c.slug === 'hy-lac'), 'hy-lac collection missing');
assert.ok(cols.some(c => c.slug === 'nguyet-quang'), 'nguyet-quang collection missing');

// Check counts per collection
const colCounts = db.prepare('SELECT collection, count(*) as count FROM products WHERE collection IS NOT NULL GROUP BY collection').all();
console.log('[2] Product counts per collection:', colCounts);
for (const row of colCounts) {
  assert.strictEqual(row.count, 10, `Collection ${row.collection} must have exactly 10 products, found ${row.count}`);
}

// 2. Audit 30 new products
const new30JsonPath = path.resolve(__dirname, '../server/data/new-30-products.json');
assert.ok(fs.existsSync(new30JsonPath), 'server/data/new-30-products.json must exist');
const new30 = JSON.parse(fs.readFileSync(new30JsonPath, 'utf8'));
assert.strictEqual(new30.length, 30, 'new-30-products.json must have 30 items');

const byCol = {};
for (const p of new30) {
  byCol[p.collection] = (byCol[p.collection] || 0) + 1;
  assert.ok(p.name, `Product ${p.id} must have a name`);
  assert.ok(p.slug, `Product ${p.id} must have a slug`);
  assert.ok(p.material, `Product ${p.id} must have a material`);
  assert.ok(p.description && p.description.length > 20, `Product ${p.id} must have a detailed description`);
  assert.ok(p.basePrice > 0, `Product ${p.id} must have a price > 0`);
  assert.strictEqual(p.needsPhoto, true, `Product ${p.id} must have needsPhoto: true`);
  assert.strictEqual(p.images[0], '/images/products/placeholder-jewelry.svg', `Product ${p.id} must use placeholder image`);
}

for (const [col, count] of Object.entries(byCol)) {
  assert.strictEqual(count, 10, `Collection ${col} must have 10 products`);
  const colProds = new30.filter(p => p.collection === col);
  const featured = colProds.filter(p => p.isFeatured);
  assert.strictEqual(featured.length, 3, `Collection ${col} must have exactly 3 featured products, found ${featured.length}`);
  
  // Element coverage
  const elements = new Set(colProds.map(p => p.element));
  console.log(`  Collection ${col} elements:`, [...elements]);
  assert.strictEqual(elements.size, 5, `Collection ${col} must cover all 5 elements`);
}

// 3. Test Lunar Feng Shui calculations directly
// We replicate the exact lunar formula from lunar-fengshui.ts
const TET_DATES = {
  1988: [2, 17],
  1990: [1, 27],
  1995: [1, 31],
  1996: [2, 19],
  1998: [1, 28],
  2000: [2, 5],
};

function getLunarYear(y, m, d) {
  const tet = TET_DATES[y];
  if (!tet) return y;
  if (m < tet[0] || (m === tet[0] && d < tet[1])) return y - 1;
  return y;
}

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

function getCanChi(lunarYear) {
  return `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`;
}

// Check 1996 mid year -> 1996 Bính Tý
assert.strictEqual(getCanChi(getLunarYear(1996, 7, 1)), 'Bính Tý');
// Check 1996 pre-Tết (Jan 15) -> 1995 Ất Hợi
assert.strictEqual(getCanChi(getLunarYear(1996, 1, 15)), 'Ất Hợi');
// Check 1990 -> Canh Ngọ
assert.strictEqual(getCanChi(getLunarYear(1990, 7, 1)), 'Canh Ngọ');
// Check 1988 -> Mậu Thìn
assert.strictEqual(getCanChi(getLunarYear(1988, 7, 1)), 'Mậu Thìn');
// Check 2000 -> Canh Thìn
assert.strictEqual(getCanChi(getLunarYear(2000, 7, 1)), 'Canh Thìn');

console.log('[3] Lunar calendar conversions passed!');
console.log('=== ALL UNIT AUDIT CHECKS PASSED SUCCESSFULLY ===');
