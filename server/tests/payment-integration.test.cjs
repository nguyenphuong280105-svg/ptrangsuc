const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const crypto = require('node:crypto');
const { parseEMVCoPayload } = require('../services/vietqr');

const root = path.resolve(__dirname, '../..');
let tempDir;
let apiProcess;
let stderr = '';

async function getFreePort() {
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    listener.once('listening', resolve);
    listener.once('error', reject);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  return { response, body: await response.json() };
}

async function submitOrder(baseUrl, productId, quantity) {
  return requestJson(`${baseUrl}/api/v1/orders`, {
    method: 'POST',
    body: JSON.stringify({
      items: [{ productId, productName: 'Giá giả từ trình duyệt', unitPrice: 1, quantity }],
      shippingAddress: { fullName: 'Nguyễn An', phone: '0900000000', streetAddress: '12 phố thử', city: 'Hà Nội' },
      paymentMethod: 'BANK_TRANSFER',
    }),
  });
}

async function createOrder(baseUrl, { productId = 'test-product', quantity = 1 } = {}) {
  const result = await submitOrder(baseUrl, productId, quantity);
  assert.equal(result.response.status, 201, JSON.stringify(result.body));
  return result.body.data;
}

async function postWebhook(baseUrl, id, orderNumber, amount, authorization = 'Apikey test-sepay-key') {
  return requestJson(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: { Authorization: authorization },
    body: JSON.stringify({
      id,
      transferType: 'in',
      transferAmount: amount,
      content: orderNumber,
      accountNumber: '59999928012005',
      gateway: 'MBBank',
    }),
  });
}

test('đối soát VietQR và tồn kho: tính tiền, quyền xem đơn, giữ chỗ, xuất kho, hoàn kho và hết hạn', { timeout: 30_000 }, async (t) => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ptrangsuc-payment-'));
  const dbPath = path.join(tempDir, 'payment.sqlite');
  const setupDb = new DatabaseSync(dbPath);
  setupDb.exec(fs.readFileSync(path.join(root, 'server/schema.sql'), 'utf8'));
  const customerPassword = 'customer-test-password';
  const sharedIdentifierPassword = 'customer-only-password';
  const hashPassword = (password) => crypto.createHash('sha256')
    .update(`${password}:zenora-demo-salt`)
    .digest('hex');
  setupDb.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role)
    VALUES (?, ?, ?, ?, 'CUSTOMER')
  `).run('test-customer', 'customer-test@example.invalid', hashPassword(customerPassword), 'Khách thử nghiệm');
  setupDb.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role)
    VALUES (?, ?, ?, ?, 'CUSTOMER')
  `).run('test-customer-admin-email', 'admin-test@example.invalid', hashPassword(sharedIdentifierPassword), 'Tài khoản trùng email');
  for (const [id, slug, name, price, stockQuantity] of [
    ['test-product', 'san-pham-thu', 'Vòng thử nghiệm', 100000, 100],
    ['inventory-product-a', 'san-pham-ton-a', 'Sản phẩm tồn kho A', 100000, 10],
    ['inventory-product-b', 'san-pham-ton-b', 'Sản phẩm tồn kho B', 100000, 1],
    ['inventory-product-restore', 'san-pham-hoan-kho', 'Sản phẩm kiểm tra hoàn kho', 100000, 10],
    ['inventory-product-refund', 'san-pham-hoan-tien', 'Sản phẩm kiểm tra hoàn tiền', 100000, 10],
  ]) {
    setupDb.prepare(`
      INSERT INTO products (id, slug, category, name, base_price, images, stock_quantity, payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, slug, 'vong-tay', name, price, '[]', stockQuantity, JSON.stringify({
      id, slug, name, sku: `PTS-${id}`, basePrice: price, images: [],
    }));
  }
  setupDb.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('payment_config', JSON.stringify({
    bankName: 'MBBank',
    bankCode: 'MB',
    bankBin: '970422',
    accountNo: '59999928012005',
    accountName: 'NGUYEN THU PHUONG',
    paymentMode: 'sandbox',
    confirmationMode: 'automatic',
    qrExpiresMinutes: 15,
  }));
  setupDb.close();

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  apiProcess = spawn(process.execPath, ['server.js'], {
    cwd: path.join(root, 'server'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      DB_PATH: dbPath,
      PAYMENT_MODE: 'sandbox',
      SEPAY_API_KEY: 'test-sepay-key',
      ADMIN_USERNAME: 'test-admin',
      ADMIN_EMAIL: 'admin-test@example.invalid',
      ADMIN_PASSWORD: 'test-admin-password-strong',
      ADMIN_FULL_NAME: 'Quản trị thử nghiệm',
      ALLOWED_ORIGINS: baseUrl,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  apiProcess.stderr.on('data', (data) => { stderr += data.toString(); });

  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (apiProcess.exitCode !== null) break;
    try {
      const response = await fetch(`${baseUrl}/api/v1/payment/config`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `API thanh toán không khởi động được: ${stderr}`);

  const adminLogin = await requestJson(`${baseUrl}/api/v1/auth/unified-login`, {
    method: 'POST',
    body: JSON.stringify({ identifier: 'test-admin', password: 'test-admin-password-strong' }),
  });
  assert.equal(adminLogin.response.status, 200, JSON.stringify(adminLogin.body));
  assert.equal(adminLogin.body.data.accountType, 'admin');
  const adminCookies = (adminLogin.response.headers.getSetCookie?.() || [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ');
  assert.match(adminCookies, /pts_admin_session=/);
  const adminSession = await requestJson(`${baseUrl}/api/v1/admin/session`, {
    headers: { Cookie: adminCookies },
  });
  assert.equal(adminSession.response.status, 200);

  const wrongAdminPassword = await requestJson(`${baseUrl}/api/v1/auth/unified-login`, {
    method: 'POST',
    body: JSON.stringify({ identifier: 'admin-test@example.invalid', password: 'customer-only-password' }),
  });
  assert.equal(wrongAdminPassword.response.status, 401);
  assert.equal(wrongAdminPassword.response.headers.get('set-cookie'), null);

  const customerLogin = await requestJson(`${baseUrl}/api/v1/auth/unified-login`, {
    method: 'POST',
    body: JSON.stringify({ identifier: 'customer-test@example.invalid', password: 'customer-test-password' }),
  });
  assert.equal(customerLogin.response.status, 200, JSON.stringify(customerLogin.body));
  assert.equal(customerLogin.body.data.accountType, 'customer');
  assert.equal(customerLogin.body.data.user.id, 'test-customer');
  assert.equal(customerLogin.response.headers.get('set-cookie'), null);

  const wrongCustomerPassword = await requestJson(`${baseUrl}/api/v1/auth/unified-login`, {
    method: 'POST',
    body: JSON.stringify({ identifier: 'customer-test@example.invalid', password: 'wrong-password' }),
  });
  assert.equal(wrongCustomerPassword.response.status, 401);

  const publicConfig = await requestJson(`${baseUrl}/api/v1/payment/config`);
  assert.equal(publicConfig.body.data.bin, '970422');
  assert.equal(publicConfig.body.data.accountNumber, '59999928012005');
  assert.equal(publicConfig.body.data.accountHolder, 'NGUYEN THU PHUONG');

  const firstOrder = await createOrder(baseUrl);
  assert.equal(firstOrder.items[0].unitPrice, 100000);
  assert.equal(firstOrder.totalAmount, 130000);
  assert.ok(firstOrder.orderAccessToken);
  assert.match(firstOrder.qrDataUrl, /^data:image\/png;base64,/);
  const parsedQr = parseEMVCoPayload(firstOrder.qrPayload);
  assert.equal(parsedQr.bankBin, '970422');
  assert.equal(parsedQr.accountNo, '59999928012005');
  assert.equal(parsedQr.amount, 130000);
  assert.equal(parsedQr.reference, firstOrder.orderNumber);

  const noTokenOrder = await requestJson(`${baseUrl}/api/v1/orders/${firstOrder.orderNumber}`);
  assert.equal(noTokenOrder.response.status, 403);
  const privateStatus = await requestJson(`${baseUrl}/api/v1/orders/${firstOrder.orderNumber}/payment-status`);
  assert.equal(privateStatus.response.status, 403);
  const ownedOrder = await requestJson(`${baseUrl}/api/v1/orders/${firstOrder.orderNumber}`, {
    headers: { 'X-Order-Access-Token': firstOrder.orderAccessToken },
  });
  assert.equal(ownedOrder.response.status, 200);
  const otherOrder = await createOrder(baseUrl);
  const crossCustomer = await requestJson(`${baseUrl}/api/v1/orders/${firstOrder.orderNumber}/payment-status`, {
    headers: { 'X-Order-Access-Token': otherOrder.orderAccessToken },
  });
  assert.equal(crossCustomer.response.status, 403);

  const rejectedWebhook = await postWebhook(baseUrl, 'TX-AUTH', firstOrder.orderNumber, firstOrder.totalAmount, 'Apikey wrong-key');
  assert.equal(rejectedWebhook.response.status, 401);

  const successfulWebhook = await postWebhook(baseUrl, 'TX-REPLAY', firstOrder.orderNumber, firstOrder.totalAmount);
  assert.equal(successfulWebhook.body.success, true);
  const firstPaymentStock = new DatabaseSync(dbPath);
  assert.equal(firstPaymentStock.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('test-product').stock_quantity, 99);
  assert.equal(firstPaymentStock.prepare("SELECT COALESCE(SUM(quantity), 0) AS quantity FROM stock_reservations WHERE order_number = ? AND status = 'RESERVED'").get(firstOrder.orderNumber).quantity, 0);
  assert.equal(firstPaymentStock.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'ORDER_DEDUCT'").get(firstOrder.id).count, 1);
  firstPaymentStock.close();
  const duplicateWebhook = await postWebhook(baseUrl, 'TX-REPLAY', firstOrder.orderNumber, firstOrder.totalAmount);
  assert.match(duplicateWebhook.body.message, /đã được xử lý trước đó/);
  const paidStatus = await requestJson(`${baseUrl}/api/v1/orders/${firstOrder.orderNumber}/payment-status`, {
    headers: { 'X-Order-Access-Token': firstOrder.orderAccessToken },
  });
  assert.equal(paidStatus.body.data.paymentStatus, 'paid');

  const underpaidOrder = await createOrder(baseUrl);
  const underpaymentSetupDb = new DatabaseSync(dbPath);
  const stockBeforeUnderpayment = underpaymentSetupDb.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('test-product').stock_quantity;
  underpaymentSetupDb.close();
  const underpaidWebhook = await postWebhook(baseUrl, 'TX-UNDERPAID', underpaidOrder.orderNumber, underpaidOrder.totalAmount - 1);
  assert.equal(underpaidWebhook.body.reviewRequired, true);
  const underpaidStatus = await requestJson(`${baseUrl}/api/v1/orders/${underpaidOrder.orderNumber}/payment-status`, {
    headers: { 'X-Order-Access-Token': underpaidOrder.orderAccessToken },
  });
  assert.equal(underpaidStatus.body.data.paymentStatus, 'review_required');
  const repeatedUnderpayment = await postWebhook(baseUrl, 'TX-UNDERPAID', underpaidOrder.orderNumber, underpaidOrder.totalAmount - 1);
  assert.match(repeatedUnderpayment.body.message, /đã được xử lý trước đó/);
  const underpaymentDb = new DatabaseSync(dbPath);
  assert.equal(underpaymentDb.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('test-product').stock_quantity, stockBeforeUnderpayment);
  assert.equal(underpaymentDb.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'ORDER_DEDUCT'").get(underpaidOrder.id).count, 0);
  underpaymentDb.close();

  const overpaidOrder = await createOrder(baseUrl);
  const overpaidWebhook = await postWebhook(baseUrl, 'TX-OVERPAID', overpaidOrder.orderNumber, overpaidOrder.totalAmount + 1);
  assert.equal(overpaidWebhook.body.reviewRequired, true);

  const expiredOrder = await createOrder(baseUrl);
  const expiryDb = new DatabaseSync(dbPath);
  const storedOrder = JSON.parse(expiryDb.prepare('SELECT payload FROM orders WHERE order_number = ?').get(expiredOrder.orderNumber).payload);
  storedOrder.paymentExpiresAt = new Date(Date.now() - 1_000).toISOString();
  expiryDb.prepare('UPDATE orders SET payload = ? WHERE order_number = ?').run(JSON.stringify(storedOrder), expiredOrder.orderNumber);
  expiryDb.close();
  const lateWebhook = await postWebhook(baseUrl, 'TX-EXPIRED', expiredOrder.orderNumber, expiredOrder.totalAmount);
  assert.equal(lateWebhook.body.reviewRequired, true);
  const expiredStatus = await requestJson(`${baseUrl}/api/v1/orders/${expiredOrder.orderNumber}/payment-status`, {
    headers: { 'X-Order-Access-Token': expiredOrder.orderAccessToken },
  });
  assert.equal(expiredStatus.body.data.paymentStatus, 'expired');
  const checkDb = new DatabaseSync(dbPath);
  const reservation = checkDb.prepare('SELECT status FROM stock_reservations WHERE order_number = ?').get(expiredOrder.orderNumber);
  assert.equal(reservation.status, 'RELEASED');
  const consumedReservation = checkDb.prepare('SELECT status FROM stock_reservations WHERE order_number = ?').get(firstOrder.orderNumber);
  assert.equal(consumedReservation.status, 'CONSUMED');
  assert.equal(checkDb.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'RELEASE'").get(expiredOrder.id).count, 1);
  assert.equal(checkDb.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'ORDER_DEDUCT'").get(expiredOrder.id).count, 0);
  checkDb.close();

  await t.test('từ chối đơn vượt tồn kho', async () => {
    const result = await submitOrder(baseUrl, 'inventory-product-b', 2);
    assert.equal(result.response.status, 409);
    assert.equal(result.body.message, 'Sản phẩm không đủ số lượng tồn.');
    const inventoryDb = new DatabaseSync(dbPath);
    assert.equal(inventoryDb.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('inventory-product-b').stock_quantity, 1);
    assert.equal(inventoryDb.prepare("SELECT COUNT(*) AS count FROM stock_reservations WHERE product_id = ? AND status = 'RESERVED'").get('inventory-product-b').count, 0);
    inventoryDb.close();
  });

  await t.test('chỉ một trong hai đơn đồng thời giữ được sản phẩm cuối', async () => {
    const [first, second] = await Promise.all([
      submitOrder(baseUrl, 'inventory-product-b', 1),
      submitOrder(baseUrl, 'inventory-product-b', 1),
    ]);
    assert.deepEqual([first.response.status, second.response.status].sort(), [201, 409]);
    const inventoryDb = new DatabaseSync(dbPath);
    assert.equal(inventoryDb.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('inventory-product-b').stock_quantity, 1);
    assert.equal(inventoryDb.prepare("SELECT COALESCE(SUM(quantity), 0) AS quantity FROM stock_reservations WHERE product_id = ? AND status = 'RESERVED'").get('inventory-product-b').quantity, 1);
    inventoryDb.close();
  });

  await t.test('hủy đơn đã thanh toán hoàn lại tồn kho đúng một lần', async () => {
    const order = await createOrder(baseUrl, { productId: 'inventory-product-restore' });
    const paid = await postWebhook(baseUrl, 'TX-RESTORE-PAID', order.orderNumber, order.totalAmount);
    assert.equal(paid.body.success, true);
    const beforeCancel = new DatabaseSync(dbPath);
    assert.equal(beforeCancel.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('inventory-product-restore').stock_quantity, 9);
    beforeCancel.close();

    const csrfToken = adminCookies.match(/(?:^|; )pts_admin_csrf=([^;]+)/)?.[1];
    assert.ok(csrfToken);
    const cancelled = await requestJson(`${baseUrl}/api/v1/admin/orders/${order.orderNumber}/status`, {
      method: 'PATCH',
      headers: { Cookie: adminCookies, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    assert.equal(cancelled.response.status, 200, JSON.stringify(cancelled.body));
    const afterCancel = new DatabaseSync(dbPath);
    assert.equal(afterCancel.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('inventory-product-restore').stock_quantity, 10);
    assert.equal(afterCancel.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'CANCEL_RESTORE' AND quantity = 1").get(order.id).count, 1);
    afterCancel.close();
  });

  await t.test('hoàn tiền đơn đã thanh toán hoàn lại tồn kho đúng một lần', async () => {
    const order = await createOrder(baseUrl, { productId: 'inventory-product-refund' });
    const paid = await postWebhook(baseUrl, 'TX-REFUND-PAID', order.orderNumber, order.totalAmount);
    assert.equal(paid.body.success, true);

    const csrfToken = adminCookies.match(/(?:^|; )pts_admin_csrf=([^;]+)/)?.[1];
    assert.ok(csrfToken);
    const refunded = await requestJson(`${baseUrl}/api/v1/admin/orders/${order.orderNumber}/status`, {
      method: 'PATCH',
      headers: { Cookie: adminCookies, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ status: 'refunded' }),
    });
    assert.equal(refunded.response.status, 200, JSON.stringify(refunded.body));

    const afterRefund = new DatabaseSync(dbPath);
    assert.equal(afterRefund.prepare('SELECT stock_quantity FROM products WHERE id = ?').get('inventory-product-refund').stock_quantity, 10);
    const refundedOrder = JSON.parse(afterRefund.prepare('SELECT payload FROM orders WHERE order_number = ?').get(order.orderNumber).payload);
    assert.equal(refundedOrder.paymentStatus, 'refunded');
    assert.equal(afterRefund.prepare("SELECT COUNT(*) AS count FROM inventory_movements WHERE order_id = ? AND type = 'CANCEL_RESTORE' AND quantity = 1").get(order.id).count, 1);
    afterRefund.close();
  });
});

test.after(async () => {
  if (apiProcess && apiProcess.exitCode === null) {
    apiProcess.kill();
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 2_000);
      apiProcess.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  if (tempDir && fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
});
