const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');
const { db } = require('./db');

function hashPassword(password) {
  return crypto.createHash('sha256').update(`${String(password)}:${process.env.AUTH_SALT || 'zenora-demo-salt'}`).digest('hex');
}

function readJson(fileName) {
  const filePath = path.resolve(__dirname, '../apps/storefront/public/data', fileName);
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

function upsertCategory(item) {
  const payload = JSON.stringify(item);
  db.prepare(`
    INSERT INTO categories (id, slug, name, description, intro, sizes, size_name, payload)
    VALUES (@id, @slug, @name, @description, @intro, @sizes, @sizeName, @payload)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      name = excluded.name,
      description = excluded.description,
      intro = excluded.intro,
      sizes = excluded.sizes,
      size_name = excluded.size_name,
      payload = excluded.payload
  `).run({
    ...item,
    sizes: JSON.stringify(item.sizes ?? []),
    payload,
  });
}

function upsertProduct(item) {
  const payload = JSON.stringify(item);
  const defaultStock = Number(item.stockQuantity) > 0 ? Number(item.stockQuantity) : 15;
  db.prepare(`
    INSERT INTO products (id, slug, category, name, material, element, base_price, is_featured, description, images, stock_quantity, payload)
    VALUES (@id, @slug, @category, @name, @material, @element, @base_price, @is_featured, @description, @images, @stock_quantity, @payload)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      category = excluded.category,
      name = excluded.name,
      material = excluded.material,
      element = excluded.element,
      base_price = excluded.base_price,
      is_featured = excluded.is_featured,
      description = excluded.description,
      images = excluded.images,
      stock_quantity = excluded.stock_quantity,
      payload = excluded.payload
  `).run({
    id: item.id,
    slug: item.slug,
    category: item.category,
    name: item.name,
    material: item.material,
    element: item.element,
    base_price: item.basePrice,
    is_featured: item.isFeatured ? 1 : 0,
    description: item.description,
    images: JSON.stringify(item.images ?? []),
    stock_quantity: defaultStock,
    payload,
  });
}

function upsertCollection(item) {
  const payload = JSON.stringify(item);
  db.prepare(`
    INSERT INTO collections (id, slug, name, description, accent, payload)
    VALUES (@id, @slug, @name, @description, @accent, @payload)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      name = excluded.name,
      description = excluded.description,
      accent = excluded.accent,
      payload = excluded.payload
  `).run({
    ...item,
    payload,
  });
}

function upsertGiftConfig(item) {
  db.prepare(`
    INSERT INTO gift_config (key, payload)
    VALUES ('config', @payload)
    ON CONFLICT(key) DO UPDATE SET payload = excluded.payload
  `).run({ payload: JSON.stringify(item) });
}

function upsertSupport(item) {
  const payload = JSON.stringify(item);
  db.prepare(`
    INSERT INTO support_topics (id, title, summary, payload)
    VALUES (@id, @title, @summary, @payload)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      summary = excluded.summary,
      payload = excluded.payload
  `).run({
    id: item.id,
    title: item.title,
    summary: item.summary,
    payload,
  });
}

function upsertSite(item) {
  db.prepare(`
    INSERT INTO site_config (key, payload)
    VALUES ('site', @payload)
    ON CONFLICT(key) DO UPDATE SET payload = excluded.payload
  `).run({ payload: JSON.stringify(item) });
}

function seedDemoUsers() {
  const demoUsers = [
    {
      id: 'demo-customer-01',
      email: 'customer@ptrangsuc.vn',
      passwordHash: hashPassword('customer123'),
      fullName: 'Nguyễn An Nhiên',
      phone: '0988776655',
      birthYear: 1995,
      element: 'MỘC',
      role: 'CUSTOMER',
    },
  ];

  demoUsers.forEach((user) => {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, full_name, phone, birth_year, element, role)
      VALUES (@id, @email, @passwordHash, @fullName, @phone, @birthYear, @element, @role)
      ON CONFLICT(id) DO UPDATE SET
        email = excluded.email,
        password_hash = excluded.password_hash,
        full_name = excluded.full_name,
        phone = excluded.phone,
        birth_year = excluded.birth_year,
        element = excluded.element,
        role = excluded.role
    `).run({
      id: user.id,
      email: user.email,
      passwordHash: user.passwordHash,
      fullName: user.fullName,
      phone: user.phone,
      birthYear: user.birthYear,
      element: user.element,
      role: user.role,
    });
  });
}

function seedDemoOrders() {
  const demoOrders = [
    {
      id: 'ord-demo-001',
      orderNumber: 'ZEN-20261109-8472',
      totalAmount: 680000,
      status: 'processing',
      shippingAddress: { fullName: 'Nguyễn An Nhiên', phone: '0988776655', city: 'TP.HCM' },
      paymentMethod: 'COD',
      items: [{ productName: 'Vòng Thạch Anh Dâu Tây Xanh & Đàn Hương', quantity: 1, unitPrice: 680000 }],
      createdAt: '2026-11-09T10:45:00.000Z',
    },
    {
      id: 'ord-demo-002',
      orderNumber: 'ZEN-20261109-3129',
      totalAmount: 1890000,
      status: 'confirmed',
      shippingAddress: { fullName: 'Trần Minh Quân', phone: '0912334455', city: 'TP.HCM' },
      paymentMethod: 'VNPAY',
      items: [{ productName: 'Vòng Custom 3D: Thạch Anh Tóc Vàng + Charm Tỳ Hưu 14K', quantity: 1, unitPrice: 1890000 }],
      createdAt: '2026-11-09T09:20:00.000Z',
    },
    {
      id: 'ord-demo-003',
      orderNumber: 'ZEN-20261108-9921',
      totalAmount: 590000,
      status: 'shipping',
      shippingAddress: { fullName: 'Lê Hoàng Yến', phone: '0908889911', city: 'Hà Nội' },
      paymentMethod: 'MOMO',
      items: [{ productName: 'Vòng Mã Não Vân Ren – An Nhiên Tự Tại', quantity: 1, unitPrice: 590000 }],
      createdAt: '2026-11-08T16:15:00.000Z',
    },
  ];

  demoOrders.forEach((order) => {
    db.prepare(`
      INSERT INTO orders (id, order_number, status, total_amount, payload, created_at)
      VALUES (@id, @orderNumber, @status, @totalAmount, @payload, @createdAt)
      ON CONFLICT(id) DO UPDATE SET
        order_number = excluded.order_number,
        status = excluded.status,
        total_amount = excluded.total_amount,
        payload = excluded.payload,
        created_at = excluded.created_at
    `).run({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      totalAmount: order.totalAmount,
      payload: JSON.stringify(order),
      createdAt: order.createdAt,
    });
  });
}

function seed() {
  const categories = readJson('categories.json');
  const products = readJson('products.json');
  const collections = readJson('collections.json');
  const gifts = readJson('gifts.json');
  const support = readJson('support.json');
  const site = readJson('site.json');

  db.exec('DELETE FROM categories; DELETE FROM products; DELETE FROM collections; DELETE FROM gift_config; DELETE FROM support_topics; DELETE FROM site_config; DELETE FROM orders; DELETE FROM users;');

  categories.forEach(upsertCategory);
  products.forEach(upsertProduct);
  db.exec('UPDATE product_variants SET stock_quantity = 15 WHERE stock_quantity <= 0;');
  collections.forEach(upsertCollection);
  upsertGiftConfig(gifts);
  support.forEach(upsertSupport);
  upsertSite(site);
  seedDemoUsers();
  seedDemoOrders();

  console.log(`Seeded ${categories.length} categories, ${products.length} products, ${collections.length} collections, ${support.length} support topics, ${db.prepare('SELECT COUNT(*) AS count FROM users').get().count} demo users, and ${db.prepare('SELECT COUNT(*) AS count FROM orders').get().count} demo orders.`);
}

seed();
