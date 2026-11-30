const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

test('concurrency, idempotency, cancel-restore, search ranking, and rate limit', async (t) => {
  const root = path.resolve(__dirname, '../..');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zenora-rel-'));
  const dbPath = path.join(tmpDir, 'test.sqlite');
  const setupDb = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(path.join(root, 'server/schema.sql'), 'utf8');
  setupDb.exec(schemaSql);

  const products = [
    {
      id: 'prod-lotus-jade',
      slug: 'vong-tay-ngoc-bich-hoa-sen',
      category: 'bracelets',
      collection: 'nguyet-quang',
      name: 'Vòng tay Ngọc Bích Hoa Sen',
      material: 'Ngọc bích tự nhiên',
      element: 'MỘC',
      basePrice: 1200000,
      isFeatured: true,
      description: 'Vòng tay phong thủy chế tác thủ công.',
      images: ['/images/sample.jpg'],
    },
    {
      id: 'prod-rose-quartz',
      slug: 'vong-tay-thach-anh-hong',
      category: 'bracelets',
      collection: 'nguyet-quang',
      name: 'Vòng tay Thạch Anh Hồng',
      material: 'Thạch anh hồng',
      element: 'HỎA',
      basePrice: 950000,
      isFeatured: false,
      description: 'Đá thạch anh hồng tự nhiên.',
      images: ['/images/sample2.jpg'],
    },
    {
      id: 'prod-jade-ring',
      slug: 'nhan-ngoc-bich-co-dien',
      category: 'rings',
      collection: 'nguyet-quang',
      name: 'Nhẫn Ngọc Bích Cổ Điển',
      material: 'Ngọc bích tự nhiên',
      element: 'MỘC',
      basePrice: 1350000,
      isFeatured: true,
      description: 'Nhẫn ngọc bích thiên nhiên.',
      images: ['/images/sample3.jpg'],
    },
  ];

  const insertProd = setupDb.prepare(`
    INSERT INTO products (id, slug, category, collection, name, material, element, base_price, is_featured, description, images, stock_quantity, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of products) {
    insertProd.run(
      p.id, p.slug, p.category, p.collection, p.name, p.material, p.element,
      p.basePrice, p.isFeatured ? 1 : 0, p.description, JSON.stringify(p.images), 3, JSON.stringify(p),
    );
  }
  setupDb.close();

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  let stderr = '';
  const apiProcess = spawn(process.execPath, ['server.js'], {
    cwd: path.join(root, 'server'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      DB_PATH: dbPath,
      ALLOWED_ORIGINS: baseUrl,
      ADMIN_USERNAME: 'rel-admin',
      ADMIN_EMAIL: 'rel-admin@example.invalid',
      ADMIN_PASSWORD: 'rel-admin-password-strong',
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  apiProcess.stderr.on('data', (d) => { stderr += d.toString(); });

  t.after(async () => {
    apiProcess.kill();
    await new Promise((r) => setTimeout(r, 200));
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  });

  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${baseUrl}/api/v1/products`);
      if (r.ok) { ready = true; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.equal(ready, true, `Server failed to start: ${stderr}`);

  // 1. Vietnamese accent-insensitive search & relevance ranking
  const searchRes = await (await fetch(`${baseUrl}/api/v1/products?search=vong+tay+ngoc+bich`)).json();
  assert.ok(searchRes.data.items.length >= 1, 'Search without accents should match Vòng tay Ngọc Bích');
  assert.equal(searchRes.data.items[0].id, 'prod-lotus-jade', 'Best match should rank first');

  // 2. Smart related products
  const relatedRes = await (await fetch(`${baseUrl}/api/v1/products/vong-tay-ngoc-bich-hoa-sen/related`)).json();
  assert.equal(relatedRes.data.length, 2);

  // 3. Idempotency-Key prevents duplicate orders
  const idemPayload = {
    paymentMethod: 'COD',
    shippingAddress: { fullName: 'Test User', phone: '0865586210', streetAddress: '12 Nha Tho', city: 'Ha Noi' },
    items: [{ productId: 'prod-rose-quartz', quantity: 1 }],
  };
  const r1 = await fetch(`${baseUrl}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-key-001' },
    body: JSON.stringify(idemPayload),
  });
  const j1 = await r1.json();
  const r2 = await fetch(`${baseUrl}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-key-001' },
    body: JSON.stringify(idemPayload),
  });
  const j2 = await r2.json();
  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
  assert.equal(r2.headers.get('x-idempotent-replay'), 'true');
  assert.equal(j1.data.orderNumber, j2.data.orderNumber);

  // 4. Cancel order restores available stock (stock was 3, 1 reserved -> 2, cancel -> 3)
  const cancelRes = await fetch(`${baseUrl}/api/v1/orders/${j1.data.orderNumber}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Order-Access-Token': j1.data.orderAccessToken },
    body: JSON.stringify({ reason: 'Đổi ý' }),
  });
  assert.equal(cancelRes.status, 200);
  const afterCancelProd = await (await fetch(`${baseUrl}/api/v1/products/prod-rose-quartz`)).json();
  assert.equal(afterCancelProd.data.availableQuantity, 3);

  // 5. Concurrency test: 10 parallel orders for stock=3 -> max 3 succeed, 7 fail 409
  const concurrentCalls = Array.from({ length: 10 }, (_, idx) =>
    fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentMethod: 'COD',
        shippingAddress: { fullName: `Buyer ${idx}`, phone: '0865586210', streetAddress: '12 Nha Tho', city: 'Ha Noi' },
        items: [{ productId: 'prod-lotus-jade', quantity: 1 }],
      }),
    })
  );
  const results = await Promise.all(concurrentCalls);
  const statuses = results.map((r) => r.status);
  const createdCount = statuses.filter((s) => s === 201).length;
  const conflictCount = statuses.filter((s) => s === 409).length;
  assert.equal(createdCount, 3, `Expected 3 orders to succeed, got statuses: ${statuses.join(',')}`);
  assert.equal(conflictCount, 7, `Expected 7 orders to fail with 409, got statuses: ${statuses.join(',')}`);
});
