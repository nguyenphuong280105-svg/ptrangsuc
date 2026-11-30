const { db } = require('../server/db');
const products = db.prepare('SELECT id, name, slug, category, material FROM products WHERE needs_photo = 0 ORDER BY id ASC').all();
console.log('Products with real photo (needs_photo = 0):', products.length);
products.forEach((p, i) => console.log(`${i+1}. [${p.id}] ${p.name} (${p.slug})`));
