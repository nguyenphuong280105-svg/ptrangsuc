const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const new30Path = path.join(rootDir, 'server', 'data', 'new-30-products.json');
const jsonPath = path.join(rootDir, 'apps', 'storefront', 'public', 'data', 'products.json');

const new30 = JSON.parse(fs.readFileSync(new30Path, 'utf8'));
const existing = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const existingMap = new Map(existing.map((p) => [p.id, p]));

for (const p of new30) {
  existingMap.set(p.id, p);
}

const merged = Array.from(existingMap.values());
fs.writeFileSync(jsonPath, JSON.stringify(merged, null, 2), 'utf8');
console.log('Successfully synced public/data/products.json, total products:', merged.length);
