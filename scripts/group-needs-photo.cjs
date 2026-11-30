const { db } = require('../server/db');
const products = db.prepare('SELECT id, name, slug, category, material, description FROM products WHERE needs_photo = 1 ORDER BY category ASC, id ASC').all();
const byCategory = {};
products.forEach(p => {
  if (!byCategory[p.category]) byCategory[p.category] = [];
  byCategory[p.category].push(p);
});
for (const [cat, items] of Object.entries(byCategory)) {
  console.log(`=== CATEGORY: ${cat} (${items.length} products) ===`);
  items.forEach(p => console.log(`- [${p.id}] ${p.name} (${p.slug}) | Mat: ${p.material}`));
}
