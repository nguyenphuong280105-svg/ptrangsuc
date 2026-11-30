const { db } = require('../server/db');
const products = db.prepare('SELECT id, name, slug, category, material, base_price, images, needs_photo FROM products ORDER BY id ASC').all();
console.log('Total products:', products.length);
products.forEach(p => {
  console.log(`[${p.id}] ${p.name} | Cat: ${p.category} | Mat: ${p.material} | needs_photo: ${p.needs_photo} | Img: ${p.images}`);
});



