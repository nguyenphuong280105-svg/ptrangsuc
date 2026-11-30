const { db } = require('../server/db');
const products = db.prepare('SELECT id, name, slug, category, material, description, images, needs_photo FROM products WHERE needs_photo = 1 ORDER BY id ASC').all();
console.log('Needs photo count:', products.length);
products.forEach((p, i) => {
  console.log(`${i+1}. [${p.id}] ${p.name} (${p.slug}) | Cat: ${p.category} | Mat: ${p.material}`);
  console.log(`   Images: ${p.images}`);
});
