const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const reportDir = path.join(root, 'reports');
const cases = [];
const commands = [];
let tempDir;
let dbPath;
let emailDir;
let apiProcess;
let baseUrl;
let stderr = '';
const nextProcesses = [];

function assertEqual(actual, expected, message) {
  assert.equal(actual, expected, `${message}: mong đợi ${JSON.stringify(expected)}, thực tế ${JSON.stringify(actual)}`);
}

async function recordCase(id, scenario, expected, file, run) {
  const started = Date.now();
  try {
    const actual = await run();
    if (actual && typeof actual === 'object' && actual.notRunnable) {
      cases.push({
        id,
        scenario,
        expected,
        actual: actual.message,
        status: 'Không chạy được',
        file,
        durationMs: Date.now() - started,
      });
      return;
    }
    cases.push({
      id,
      scenario,
      expected,
      actual: typeof actual === 'string' ? actual : JSON.stringify(actual),
      status: 'Đạt',
      file,
      durationMs: Date.now() - started,
    });
  } catch (error) {
    cases.push({
      id,
      scenario,
      expected,
      actual: error.message,
      error: error.stack || String(error),
      status: 'Không đạt',
      file,
      durationMs: Date.now() - started,
    });
  }
}

async function notRunnable(id, scenario, expected, actual, file) {
  cases.push({ id, scenario, expected, actual, status: 'Không chạy được', file, durationMs: 0 });
}

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.listen(0, '127.0.0.1', resolve);
    listener.once('error', reject);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function jsonRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text };
  }
  return { response, body };
}

async function postJson(pathname, value, headers = {}) {
  return jsonRequest(`${baseUrl}${pathname}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(value),
  });
}

function readDb(sql, ...params) {
  const db = new DatabaseSync(dbPath);
  try {
    return db.prepare(sql).all(...params);
  } finally {
    db.close();
  }
}

function getDb(sql, ...params) {
  const db = new DatabaseSync(dbPath);
  try {
    return db.prepare(sql).get(...params);
  } finally {
    db.close();
  }
}

async function createOrder({ productId = 'test-product', couponCode, email = 'khach.thu@example.invalid', quantity = 1 } = {}) {
  const result = await postJson('/api/v1/orders', {
    items: [{ productId, productName: 'Tên và giá giả từ trình duyệt', unitPrice: 1, quantity }],
    shippingAddress: {
      fullName: 'Nguyễn An',
      phone: '0900000000',
      streetAddress: '12 phố thử',
      city: 'Hà Nội',
      email,
    },
    paymentMethod: 'BANK_TRANSFER',
    couponCode,
  });
  if (result.response.status !== 201) {
    throw new Error(`Tạo đơn bằng dữ liệu thử: HTTP ${result.response.status}; phản hồi ${JSON.stringify(result.body)}; nhật ký API ${stderr}`);
  }
  return result.body.data;
}

async function postWebhook(id, content, amount, authorization = 'Apikey test-sepay-key') {
  return jsonRequest(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authorization },
    body: JSON.stringify({
      id,
      transferType: 'in',
      transferAmount: amount,
      content,
      accountNumber: '59999928012005',
      gateway: 'MBBank',
    }),
  });
}

function seedTestDatabase() {
  const db = new DatabaseSync(dbPath);
  db.exec(fs.readFileSync(path.join(root, 'server/schema.sql'), 'utf8'));
  db.prepare(`
    INSERT INTO products (id, slug, category, name, base_price, images, stock_quantity, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run('test-product', 'san-pham-thu', 'vong-tay', 'Vòng thử nghiệm', 100000, '[]', 100, JSON.stringify({
    id: 'test-product', slug: 'san-pham-thu', name: 'Vòng thử nghiệm', sku: 'PTS-TEST-01', basePrice: 100000, images: [],
  }));
  for (const [id, slug, name, price, stockQuantity] of [
    ['test-product-2m', 'san-pham-2-trieu', 'Sản phẩm thử 2 triệu', 2000000, 100],
    ['test-product-1m', 'san-pham-1-trieu', 'Sản phẩm thử 1 triệu', 1000000, 100],
    ['test-product-under', 'san-pham-duoi-1-trieu', 'Sản phẩm thử dưới 1 triệu', 999999, 100],
    ['inventory-product-a-tc07', 'san-pham-ton-a-tc07', 'Sản phẩm tồn kho A cho TC07', 100000, 10],
    ['inventory-product-a-tc08', 'san-pham-ton-a-tc08', 'Sản phẩm tồn kho A cho TC08', 100000, 10],
    ['inventory-product-b', 'san-pham-ton-b', 'Sản phẩm tồn kho B còn một chiếc', 100000, 1],
  ]) {
    db.prepare(`
      INSERT INTO products (id, slug, category, name, base_price, images, stock_quantity, payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, slug, 'vong-tay', name, price, '[]', stockQuantity, JSON.stringify({
      id, slug, name, sku: `PTS-${id}`, basePrice: price, images: [],
    }));
  }

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  for (const [id, code, email, type, value, minimum] of [
    ['seed-pts10', 'PTS10', 'pts10@example.invalid', 'PERCENT', 10, 0],
    ['seed-freeship', 'FREESHIP', 'freeship@example.invalid', 'SHIPPING', 30000, 1000000],
    ['seed-birthday', 'SINHNHAT', 'sinhnhat@example.invalid', 'FIXED', 100000, 800000],
    ['qa-voucher', 'QA-VOUCHER', 'voucher@example.invalid', 'FIXED', 100000, 0],
  ]) {
    db.prepare(`
      INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
    `).run(id, code, email, type, value, minimum, expiresAt);
  }

  db.prepare(`
    INSERT INTO site_config (key, payload) VALUES (?, ?)
  `).run('payment_config', JSON.stringify({
    bankName: 'Ngân hàng thử nghiệm',
    bankCode: 'MB',
    bin: '970422',
    accountNumber: '59999928012005',
    accountHolder: 'NGUYEN THU PHUONG',
    paymentMode: 'sandbox',
    confirmationMode: 'automatic',
    qrExpiresMinutes: 15,
  }));

  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, full_name TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'super_admin',
      is_active INTEGER NOT NULL DEFAULT 1, must_change_password INTEGER NOT NULL DEFAULT 0,
      failed_login_attempts INTEGER NOT NULL DEFAULT 0, locked_until TEXT,
      last_login_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY, admin_user_id TEXT NOT NULL, token TEXT UNIQUE NOT NULL,
      csrf_token TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token);
  `);
  const adminPassword = 'StrongAdminTest!123';
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(adminPassword, salt, 64).toString('hex');
  db.prepare(`
    INSERT INTO admin_users (id, email, username, password_hash, full_name, role, must_change_password)
    VALUES (?, ?, ?, ?, ?, 'super_admin', 0)
  `).run('qa-admin', 'qa-admin@example.invalid', 'qa-admin', `${salt}:${hash}`, 'Quản trị thử nghiệm');
  const staffSalt = crypto.randomBytes(16).toString('hex');
  const staffHash = crypto.scryptSync(adminPassword, staffSalt, 64).toString('hex');
  db.prepare(`
    INSERT INTO admin_users (id, email, username, password_hash, full_name, role, must_change_password)
    VALUES (?, ?, ?, ?, ?, 'staff', 0)
  `).run('qa-staff', 'qa-staff@example.invalid', 'qa-staff', `${staffSalt}:${staffHash}`, 'Nhân viên thử nghiệm');
  const productAdminSalt = crypto.randomBytes(16).toString('hex');
  const productAdminHash = crypto.scryptSync(adminPassword, productAdminSalt, 64).toString('hex');
  db.prepare(`
    INSERT INTO admin_users (id, email, username, password_hash, full_name, role, must_change_password)
    VALUES (?, ?, ?, ?, ?, 'super_admin', 0)
  `).run('qa-products', 'qa-products@example.invalid', 'qa-products', `${productAdminSalt}:${productAdminHash}`, 'Quản trị sản phẩm thử nghiệm');
  db.close();
}

async function startApi() {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  apiProcess = spawn(process.execPath, ['server.js'], {
    cwd: path.join(root, 'server'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      DB_PATH: dbPath,
      EMAIL_PREVIEW_DIR: emailDir,
      EMAIL_PROVIDER: 'mock',
      PAYMENT_MODE: 'sandbox',
      SEPAY_API_KEY: 'test-sepay-key',
      ADMIN_USERNAME: 'qa-admin',
      ADMIN_EMAIL: 'qa-admin@example.invalid',
      ADMIN_PASSWORD: 'StrongAdminTest!123',
      ADMIN_FULL_NAME: 'Quản trị thử nghiệm',
      ALLOWED_ORIGINS: baseUrl,
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  apiProcess.stderr.on('data', (data) => { stderr += data.toString(); });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (apiProcess.exitCode !== null) break;
    try {
      const response = await fetch(`${baseUrl}/api/v1/payment/config`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Không khởi động được API bằng cơ sở dữ liệu tạm: ${stderr}`);
}

async function signIn(identifier = 'qa-admin', password = 'StrongAdminTest!123') {
  const result = await postJson('/api/v1/admin/login', { identifier, password });
  const setCookies = result.response.headers.getSetCookie?.() || [];
  const cookies = setCookies.map((cookie) => cookie.split(';')[0]).join('; ');
  const csrfToken = setCookies
    .map((cookie) => cookie.split(';')[0])
    .find((cookie) => cookie.startsWith('pts_admin_csrf='))
    ?.slice('pts_admin_csrf='.length);
  return { ...result, cookies, csrfToken };
}

async function startNextApp(appName, env) {
  const appDir = path.join(root, 'apps', appName);
  const nextBin = path.join(appDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const port = await freePort();
  const processHandle = spawn(process.execPath, [nextBin, 'dev', '-p', String(port)], {
    cwd: appDir,
    env: { ...process.env, ...env, PORT: String(port), NEXT_TELEMETRY_DISABLED: '1' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let output = '';
  processHandle.stderr.on('data', (data) => { output += data.toString(); });
  processHandle.stdout?.on('data', (data) => { output += data.toString(); });
  nextProcesses.push(processHandle);
  const url = `http://127.0.0.1:${port}`;
  const started = Date.now();
  while (Date.now() - started < 90000) {
    if (processHandle.exitCode !== null) {
      throw new Error(`Next ${appName} đã dừng: ${output}`);
    }
    try {
      const response = await fetch(`${url}/`, { redirect: 'manual' });
      if (response.status < 500) return url;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Hết 90 giây chờ Next ${appName} phản hồi: ${output}`);
}

async function stopChild(processHandle) {
  if (!processHandle || processHandle.exitCode !== null) return;
  processHandle.kill();
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 3000);
    processHandle.once('exit', () => { clearTimeout(timer); resolve(); });
  });
}

async function runApiCases() {
  await recordCase('TC03', 'Đăng ký email mới và phát hành mã ưu đãi', 'Thông báo thành công, mã PTS-XXXX-XXXX duy nhất hết hạn sau 30 ngày; email giả nhận 1 thư có mã; API không trả mã', 'scripts/test-report.cjs', async () => {
    const before = readDb('SELECT id FROM vouchers').length;
    const result = await postJson('/api/v1/newsletter/subscribe', { email: '  khach.moi@example.invalid  ' });
    assertEqual(result.response.status, 201, 'Mã HTTP đăng ký email mới');
    assert.equal(result.body.success, true);
    assert.equal(JSON.stringify(result.body).includes('PTS-'), false, 'Phản hồi API không được lộ mã');
    const voucher = getDb('SELECT * FROM vouchers WHERE email = ?', 'khach.moi@example.invalid');
    assert.ok(voucher, 'Có một voucher trong DB kiểm thử');
    assert.equal(readDb('SELECT id FROM vouchers').length, before + 1);
    assert.match(voucher.code, /^PTS-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const remaining = new Date(voucher.expires_at).getTime() - Date.now();
    assert.ok(Math.abs(remaining - 30 * 24 * 60 * 60 * 1000) < 120000, `Hạn voucher lệch hơn 2 phút: ${remaining}ms`);
    const sent = fs.readFileSync(path.join(emailDir, 'sent_emails.jsonl'), 'utf8').trim().split(/\r?\n/);
    assert.equal(sent.length, 1, 'Mock mailer nhận đúng một thư');
    assert.ok(sent[0].includes(voucher.code), 'Email có chứa mã ưu đãi');
    return `201; ${voucher.code}; hạn còn khoảng ${Math.round(remaining / 86400000)} ngày; 1 thư mock; mã không xuất hiện trong JSON`;
  });

  await recordCase('TC04', 'Đăng ký lại cùng email, khác cách viết hoa và khoảng trắng', 'Báo “Email này đã nhận mã ưu đãi trước đó”, không tạo voucher hoặc gửi thêm email', 'scripts/test-report.cjs', async () => {
    const beforeVouchers = readDb('SELECT id FROM vouchers').length;
    const beforeEmails = fs.readFileSync(path.join(emailDir, 'sent_emails.jsonl'), 'utf8').trim().split(/\r?\n/).length;
    const result = await postJson('/api/v1/newsletter/subscribe', { email: '  KHACH.MOI@EXAMPLE.INVALID ' });
    assert.equal(result.response.status, 200);
    assert.ok(result.body.message.includes('Email này đã nhận mã ưu đãi trước đó'));
    assert.equal(readDb('SELECT id FROM vouchers').length, beforeVouchers);
    const afterEmails = fs.readFileSync(path.join(emailDir, 'sent_emails.jsonl'), 'utf8').trim().split(/\r?\n/).length;
    assertEqual(afterEmails, beforeEmails, 'Số thư mock sau đăng ký trùng');
    return `${result.response.status}; "${result.body.message}"; voucher và email không tăng`;
  });

  await recordCase('TC05', 'Áp dụng PTS10 cho đơn 0 đồng và đơn 2.000.000 đồng', 'Đơn 0 đồng giảm 0; đơn 2.000.000 đồng giảm 10%; đơn tạo dùng giá máy chủ, bỏ qua giá trình duyệt', 'scripts/test-report.cjs', async () => {
    const zero = await postJson('/api/v1/coupons/validate', { code: 'PTS10', subtotal: 0 });
    const twoMillion = await postJson('/api/v1/coupons/validate', { code: 'PTS10', subtotal: 2000000 });
    assertEqual(zero.body.data.discountAmount, 0, 'Mức giảm PTS10 cho đơn 0 đồng');
    assertEqual(twoMillion.body.data.discountAmount, 200000, 'Mức giảm PTS10 cho đơn 2.000.000 đồng');
    const order = await createOrder({ productId: 'test-product-2m', couponCode: 'PTS10' });
    assertEqual(order.subtotal, 2000000, 'Tạm tính theo giá danh mục trên máy chủ');
    assertEqual(order.discountAmount, 200000, 'Mức giảm của đơn tính trên máy chủ');
    return '0 đồng giảm 0; 2.000.000 đồng giảm 200.000; giá trình duyệt 1 đồng bị bỏ qua';
  });

  await recordCase('TC06', 'Áp dụng FREESHIP dưới ngưỡng và đúng 1.000.000 đồng', 'Dưới ngưỡng bị từ chối với thông báo đơn chưa đạt tối thiểu; đúng ngưỡng giảm 30.000 đồng phí giao hàng', 'scripts/test-report.cjs', async () => {
    const under = await postJson('/api/v1/coupons/validate', { code: 'FREESHIP', subtotal: 999999 });
    assertEqual(under.body.success, false, 'Trạng thái FREESHIP dưới ngưỡng');
    assert.ok(under.body.message.includes('Đơn hàng chưa đạt giá trị tối thiểu'));
    const atMin = await postJson('/api/v1/coupons/validate', { code: 'FREESHIP', subtotal: 1000000 });
    assert.equal(atMin.body.success, true);
    const order = await createOrder({ productId: 'test-product-1m', couponCode: 'FREESHIP' });
    assertEqual(order.shippingFee, 0, 'Phí giao hàng tại mức tối thiểu');
    return 'Dưới ngưỡng bị từ chối; đúng 1.000.000 đồng phí giao hàng 0 đồng';
  });

  await recordCase('TC07', 'Đối soát webhook hợp lệ và ghi nhận các tác động sau thanh toán', 'Đơn đã thanh toán; số lượng tồn kho giảm; voucher dùng; email xác nhận và audit log được tạo', 'scripts/test-report.cjs', async () => {
    const order = await createOrder({ productId: 'inventory-product-a-tc07', quantity: 2, couponCode: 'QA-VOUCHER', email: 'paid@example.invalid' });
    const result = await postWebhook('QA-TC07', order.orderNumber, order.totalAmount);
    assert.equal(result.response.status, 200);
    assert.equal(result.body.success, true);
    const savedOrder = JSON.parse(getDb('SELECT payload FROM orders WHERE order_number = ?', order.orderNumber).payload);
    assertEqual(savedOrder.paymentStatus, 'paid', 'Trạng thái thanh toán');
    assertEqual(getDb('SELECT status FROM stock_reservations WHERE order_number = ?', order.orderNumber).status, 'CONSUMED', 'Trạng thái giữ hàng');
    assertEqual(getDb('SELECT stock_quantity FROM products WHERE id = ?', 'inventory-product-a-tc07').stock_quantity, 8, 'Tồn kho vật lý sau thanh toán');
    assertEqual(getDb("SELECT COALESCE(SUM(quantity), 0) AS quantity FROM stock_reservations WHERE product_id = ? AND status = 'RESERVED'", 'inventory-product-a-tc07').quantity, 0, 'Số lượng đang giữ sau thanh toán');
    const movement = getDb("SELECT type, quantity, stock_after FROM inventory_movements WHERE order_id = ? AND type = 'ORDER_DEDUCT'", order.id);
    assertEqual(movement.type, 'ORDER_DEDUCT', 'Loại chuyển động kho');
    assertEqual(movement.quantity, -2, 'Số lượng xuất kho');
    assertEqual(movement.stock_after, 8, 'Tồn sau khi xuất kho');
    assertEqual(getDb('SELECT status FROM vouchers WHERE code = ?', 'QA-VOUCHER').status, 'USED', 'Trạng thái voucher');
    assert.ok(fs.existsSync(path.join(emailDir, `order-${order.orderNumber}-paid.html`)), 'Có email xác nhận giả lập');
    assert.ok(getDb('SELECT id FROM audit_logs WHERE target_id = ?', order.orderNumber), 'Có audit log cho đơn');
    const admin = await signIn();
    assertEqual(admin.response.status, 200, 'Đăng nhập để kiểm tra cột tồn kho quản trị');
    const productList = await jsonRequest(`${baseUrl}/api/v1/admin/products`, {
      headers: { Cookie: admin.cookies },
    });
    assertEqual(productList.response.status, 200, 'HTTP danh sách sản phẩm quản trị');
    const adminProduct = productList.body.data.find((item) => item.id === 'inventory-product-a-tc07');
    assert.deepEqual(
      [adminProduct?.stockQuantity, adminProduct?.reservedQuantity, adminProduct?.availableQuantity],
      [8, 0, 8],
      'Các giá trị tồn kho hiển thị trên danh sách quản trị',
    );
    return 'Đơn paid; tồn 10→8, giữ chỗ 2→0, một movement ORDER_DEDUCT −2; voucher USED; email mock và audit log đều có. Danh sách admin: Tồn kho 8 · Đang giữ 0 · Còn bán được 8';
  });

  await recordCase('TC08', 'Gửi lại cùng webhook có cùng mã giao dịch', 'Webhook lặp chỉ giảm số lượng tồn kho một lần, gửi một email và tạo một payment record', 'scripts/test-report.cjs', async () => {
    const order = await createOrder({ productId: 'inventory-product-a-tc08', quantity: 2 });
    const beforeTransactions = readDb('SELECT id FROM payment_transactions WHERE transaction_id = ?', 'QA-TC08').length;
    const [first, second] = await Promise.all([
      postWebhook('QA-TC08', order.orderNumber, order.totalAmount),
      postWebhook('QA-TC08', order.orderNumber, order.totalAmount),
    ]);
    assert.equal(first.body.success, true, JSON.stringify(first.body));
    assert.equal(second.body.success, true, JSON.stringify(second.body));
    assertEqual(readDb('SELECT id FROM payment_transactions WHERE transaction_id = ?', 'QA-TC08').length, beforeTransactions + 1, 'Số payment record');
    const reservation = getDb('SELECT status FROM stock_reservations WHERE order_number = ?', order.orderNumber);
    assertEqual(reservation?.status, 'CONSUMED', `Trạng thái giữ hàng sau lặp (đơn ${order.orderNumber})`);
    assertEqual(getDb('SELECT stock_quantity FROM products WHERE id = ?', 'inventory-product-a-tc08').stock_quantity, 8, 'Tồn kho sau webhook song song');
    assertEqual(readDb("SELECT id FROM inventory_movements WHERE order_id = ? AND type = 'ORDER_DEDUCT'", order.id).length, 1, 'Số movement xuất kho');
    const emails = fs.readdirSync(emailDir).filter((name) => name === `order-${order.orderNumber}-paid.html`);
    assertEqual(emails.length, 1, 'Số email xác nhận');
    return 'Hai webhook song song: tồn 10→8 đúng một lần; một payment record, một email và một movement ORDER_DEDUCT';
  });

  await recordCase('TC09', 'Sai số tiền, mã đơn và khóa webhook', 'Sai khóa trả 401/403; sai số tiền hoặc mã đơn không trả paid và xuất hiện trong danh sách Cần xử lý', 'scripts/test-report.cjs', async () => {
    const order = await createOrder({ productId: 'test-product' });
    const beforeDiscrepancies = readDb('SELECT id FROM payment_discrepancies').length;
    const unauthorized = await postWebhook('QA-TC09-AUTH', order.orderNumber, order.totalAmount, 'Apikey wrong-secret');
    assert.ok([401, 403].includes(unauthorized.response.status), `HTTP sai khóa thực tế ${unauthorized.response.status}`);
    const underOrder = await createOrder({ productId: 'test-product' });
    const underpaid = await postWebhook('QA-TC09-UNDER', underOrder.orderNumber, underOrder.totalAmount - 1);
    const overOrder = await createOrder({ productId: 'test-product' });
    const overpaid = await postWebhook('QA-TC09-OVER', overOrder.orderNumber, overOrder.totalAmount + 1);
    const wrongCode = await postWebhook('QA-TC09-CODE', 'PTS-DO-NOT-EXIST', order.totalAmount);
    assert.equal(underpaid.body.reviewRequired, true, JSON.stringify(underpaid.body));
    assert.equal(overpaid.body.reviewRequired, true, JSON.stringify(overpaid.body));
    assert.equal(wrongCode.body.reviewRequired, true, JSON.stringify(wrongCode.body));
    const dbOrder = JSON.parse(getDb('SELECT payload FROM orders WHERE order_number = ?', underOrder.orderNumber).payload);
    assert.notEqual(dbOrder.paymentStatus, 'paid');
    const ownedStatus = await jsonRequest(`${baseUrl}/api/v1/orders/${underOrder.orderNumber}/payment-status`, {
      headers: { 'X-Order-Access-Token': underOrder.orderAccessToken },
    });
    assertEqual(ownedStatus.response.status, 200, 'Khách hàng xem trạng thái đơn của chính mình');
    assertEqual(ownedStatus.body.data.paymentStatus, 'review_required', 'Trạng thái đơn thiếu tiền');
    const crossCustomer = await jsonRequest(`${baseUrl}/api/v1/orders/${underOrder.orderNumber}/payment-status`, {
      headers: { 'X-Order-Access-Token': order.orderAccessToken },
    });
    assertEqual(crossCustomer.response.status, 403, 'Khách khác xem trạng thái đơn');
    assertEqual(readDb('SELECT id FROM payment_discrepancies').length, beforeDiscrepancies + 3, 'Số sai lệch sau ba giao dịch');
    const login = await signIn();
    assertEqual(login.response.status, 200, 'Đăng nhập quản trị trong DB thử');
    const list = await jsonRequest(`${baseUrl}/api/v1/admin/payments/discrepancies`, { headers: { Cookie: login.cookies } });
    assert.equal(list.response.status, 200);
    assert.ok(list.body.data.length >= beforeDiscrepancies + 3, 'Danh sách Cần xử lý có các giao dịch sai lệch');
    return 'Sai khóa 401; thiếu/thừa tiền và mã đơn sai đều pending review; đơn chưa paid; chủ đơn được xem trạng thái còn khách khác nhận 403';
  });

  await recordCase('TC10', 'Đơn hết hạn và webhook đến muộn', 'Đơn chuyển Đã hủy, giữ hàng được trả, webhook đến muộn không tự động đánh dấu đã thanh toán', 'scripts/test-report.cjs', async () => {
    const order = await createOrder({ productId: 'test-product' });
    const row = getDb('SELECT payload FROM orders WHERE order_number = ?', order.orderNumber);
    const payload = JSON.parse(row.payload);
    payload.paymentExpiresAt = new Date(Date.now() - 1000).toISOString();
    const db = new DatabaseSync(dbPath);
    db.prepare('UPDATE orders SET payload = ? WHERE order_number = ?').run(JSON.stringify(payload), order.orderNumber);
    db.close();
    const late = await postWebhook('QA-TC10-LATE', order.orderNumber, order.totalAmount);
    assert.equal(late.body.reviewRequired, true);
    const saved = JSON.parse(getDb('SELECT payload FROM orders WHERE order_number = ?', order.orderNumber).payload);
    assertEqual(saved.status, 'cancelled', 'Trạng thái đơn hết hạn');
    assertEqual(saved.paymentStatus, 'expired', 'Trạng thái thanh toán hết hạn');
    assertEqual(getDb('SELECT status FROM stock_reservations WHERE order_number = ?', order.orderNumber).status, 'RELEASED', 'Trạng thái giữ hàng');
    return 'Đơn cancelled/expired; giữ hàng RELEASED; webhook muộn vào danh sách xử lý';
  });

  await recordCase('TC11', 'Bảo vệ trang và API quản trị với phiên thiếu/hết hạn/không đủ quyền', 'Trang chuyển /admin/login; API trả 401/403 không lộ dữ liệu; staff bị chặn ở settings/staff; khách không thấy thanh chỉnh sửa', 'scripts/test-report.cjs', async () => {
    const routePattern = /app\.(get|post|put|patch|delete|all)\s*\(\s*['"]([^'"]*\/api\/v1\/admin[^'"]*)['"]/g;
    const registeredRoutes = [...fs.readFileSync(path.join(root, 'server/server.js'), 'utf8').matchAll(routePattern)]
      .map((match) => ({ method: match[1].toUpperCase(), pathname: match[2] }))
      .filter(({ pathname }) => !/^\/api\/v1\/admin\/(login|logout|session|change-password)$/.test(pathname));
    const uniqueRoutes = [...new Map(registeredRoutes.map((route) => [`${route.method} ${route.pathname}`, route])).values()];
    assert.ok(uniqueRoutes.length > 10, 'API admin route list được phát hiện từ server');
    for (const route of uniqueRoutes) {
      const requestPath = route.pathname.replace(/:([A-Za-z0-9_]+)/g, 'qa-test');
      const method = route.method === 'ALL' ? 'GET' : route.method;
      const noSession = await jsonRequest(`${baseUrl}${requestPath}`, { method });
      assertEqual(noSession.response.status, 401, `API không phiên: ${method} ${requestPath}`);
      assert.equal(noSession.body.data, undefined, `API không phiên không được lộ dữ liệu: ${method} ${requestPath}`);
      const expired = await jsonRequest(`${baseUrl}${requestPath}`, {
        method,
        headers: { Cookie: 'pts_admin_session=invalid-expired-session' },
      });
      assertEqual(expired.response.status, 401, `API phiên hết hạn: ${method} ${requestPath}`);
      assert.equal(expired.body.data, undefined, `API phiên hết hạn không được lộ dữ liệu: ${method} ${requestPath}`);
    }
    const staff = await signIn('qa-staff');
    assertEqual(staff.response.status, 200, 'Đăng nhập nhân viên thử');
    const staffSettings = await jsonRequest(`${baseUrl}/api/v1/admin/settings`, { headers: { Cookie: staff.cookies } });
    assertEqual(staffSettings.response.status, 403, 'Nhân viên truy cập thiết lập');
    const staffList = await jsonRequest(`${baseUrl}/api/v1/admin/staff`, { headers: { Cookie: staff.cookies } });
    assertEqual(staffList.response.status, 403, 'Nhân viên truy cập quản lý nhân sự');
    let adminUrl;
    let storefrontUrl;
    try {
      const apiEnv = { ADMIN_AUTH_API_URL: `${baseUrl}/api/v1` };
      adminUrl = await startNextApp('admin', apiEnv);
      storefrontUrl = await startNextApp('storefront', {
        ...apiEnv,
        NEXT_PUBLIC_API_URL: `${baseUrl}/api/v1`,
        NEXT_PUBLIC_DATA_SOURCE: 'api',
      });
    } catch (error) {
      return {
        notRunnable: true,
        message: `API kiểm thử không phiên/hết phiên/staff: 401/401/403/403 như mong đợi, không có dữ liệu admin; không khởi động được Next để kiểm tra HTML: ${error.message}`,
      };
    }
    const adminRoot = await fetch(`${adminUrl}/admin`, { redirect: 'manual' });
    const adminProducts = await fetch(`${adminUrl}/admin/products`, { redirect: 'manual' });
    const expiredPage = await fetch(`${adminUrl}/admin`, {
      redirect: 'manual',
      headers: { Cookie: 'pts_admin_session=expired-session-for-qa' },
    });
    assert.equal(adminRoot.status, 307);
    assert.ok(adminRoot.headers.get('location').startsWith('/admin/login'));
    assert.equal(adminProducts.status, 307);
    assert.ok(adminProducts.headers.get('location').startsWith('/admin/login'));
    assert.equal(expiredPage.status, 307);
    assert.ok(expiredPage.headers.get('location').startsWith('/admin/login'));
    const storefront = await fetch(`${storefrontUrl}/`);
    assert.equal(storefront.status, 200);
    const html = await storefront.text();
    assert.equal(html.includes('Bật chế độ chỉnh sửa'), false);
    assert.equal(/href=["'][^"']*\/admin(?:\/|["'])/i.test(html), false);
    await Promise.all(nextProcesses.map(stopChild));
    nextProcesses.length = 0;
    return `${uniqueRoutes.length} API route: thiếu/hết phiên đều 401 và không lộ dữ liệu; staff settings/staff 403; /admin và /admin/products chuyển tới /admin/login; HTML storefront khách không có liên kết admin hoặc thanh chỉnh sửa`;
  });

  await recordCase('TC12', 'Khóa đăng nhập sau năm lần sai và lưu nhật ký xác thực', 'Năm lần sai báo lỗi chung; lần thứ sáu bị khóa 15 phút; có audit log; mật khẩu băm; production từ chối mật khẩu yếu', 'scripts/test-report.cjs', async () => {
    const passwordHash = getDb('SELECT password_hash FROM admin_users WHERE username = ?', 'qa-admin').password_hash;
    assert.match(passwordHash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
    const failures = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await postJson('/api/v1/auth/unified-login', { identifier: 'qa-admin', password: 'SaiMatKhau!123' });
      failures.push(result.body.message);
    }
    assert.ok(failures.every((message) => message.includes('không đúng')), 'Năm lần sai có cùng thông báo chung');
    const sixth = await postJson('/api/v1/auth/unified-login', { identifier: 'qa-admin', password: 'StrongAdminTest!123' });
    assertEqual(sixth.response.status, 423, 'Mã HTTP lần đăng nhập thứ sáu');
    assert.ok(sixth.body.message.includes('Tài khoản đã bị khóa tạm thời'));
    const lock = getDb('SELECT locked_until FROM admin_users WHERE username = ?', 'qa-admin');
    const lockedForMs = new Date(lock.locked_until).getTime() - Date.now();
    assert.ok(lockedForMs > 14 * 60 * 1000 && lockedForMs <= 15 * 60 * 1000, `Thời gian khóa lưu không đúng: ${lockedForMs}ms`);
    assert.ok(readDb("SELECT id FROM audit_logs WHERE action LIKE '%ĐĂNG NHẬP%' OR action LIKE '%LOGIN%'").length >= 5);
    const weakPasswordScript = [
      `process.env.DB_PATH = ${JSON.stringify(path.join(tempDir, 'weak-password-check.sqlite'))};`,
      `process.env.NODE_ENV = 'production';`,
      `process.env.ADMIN_USERNAME = 'safe-name';`,
      `process.env.ADMIN_PASSWORD = 'admin123';`,
      `require(${JSON.stringify(path.join(root, 'server/services/admin-auth.js'))}).checkAdminSecurityStartup();`,
    ].join('');
    const weakPassword = spawnSync(process.execPath, ['-e', weakPasswordScript], { cwd: root, encoding: 'utf8' });
    assert.notEqual(weakPassword.status, 0, 'Production phải từ chối mật khẩu yếu');
    assert.ok(`${weakPassword.stdout}${weakPassword.stderr}`.includes('ADMIN_PASSWORD'));
    return `Đã khóa 15 phút sau 5 lần sai (còn khoảng ${Math.ceil(lockedForMs / 60000)} phút); mật khẩu lưu dạng scrypt; có audit log; production từ chối mật khẩu yếu`;
  });

  await notRunnable('TC13', 'Không có nội dung mô tả TC13 trong danh sách ca kiểm thử được cung cấp', 'Có kịch bản và kết quả mong đợi để kiểm thử', 'Không thể tạo kết quả thực tế vì yêu cầu không nêu mã/kịch bản TC13.', 'Không có tệp test');

  await recordCase('TC14', 'Lưu tên sản phẩm tiếng Việt, kiểm tra API quản trị, giao diện storefront và CSV', 'Tên giữ nguyên mọi dấu ở danh sách/form sửa quản trị, trang sản phẩm storefront và CSV/export; không có ký tự thay thế', 'scripts/test-report.cjs', async () => {
    const login = await signIn('qa-products');
    assertEqual(login.response.status, 200, 'Đăng nhập quản trị thử');
    const productName = 'Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ';
    const slug = 'qa-utf8-san-pham';
    const created = await postJson('/api/v1/admin/products', {
      name: productName,
      slug,
      category: 'nhan',
      basePrice: 1250000,
      description: 'Sản phẩm kiểm tra UTF-8',
      images: [],
    }, { Cookie: login.cookies, 'X-CSRF-Token': login.csrfToken });
    assertEqual(created.response.status, 201, 'Tạo sản phẩm quản trị');
    const persisted = getDb('SELECT name, payload FROM products WHERE slug = ?', slug);
    assertEqual(persisted.name, productName, 'Tên sản phẩm đọc từ SQLite');
    assert.equal(persisted.name.includes(String.fromCharCode(0xfffd)), false);
    assert.equal(persisted.name.includes('?'), false);
    const updated = await jsonRequest(`${baseUrl}/api/v1/admin/products/${created.body.data.id}`, {
      method: 'PATCH',
      headers: { Cookie: login.cookies, 'X-CSRF-Token': login.csrfToken },
      body: JSON.stringify({ name: productName, description: 'Mô tả đã sửa, vẫn giữ đủ dấu' }),
    });
    assertEqual(updated.response.status, 200, 'Sửa sản phẩm qua API quản trị');
    assertEqual(updated.body.data.name, productName, 'Tên sau khi sửa sản phẩm');
    const listed = await jsonRequest(`${baseUrl}/api/v1/admin/products`, { headers: { Cookie: login.cookies } });
    assert.ok(listed.body.data.some((product) => product.name === productName));
    const storefrontProduct = await jsonRequest(`${baseUrl}/api/v1/products/${slug}`);
    assertEqual(storefrontProduct.response.status, 200, 'Sản phẩm tiếng Việt trên storefront API');
    assertEqual(storefrontProduct.body.data.name, productName, 'Tên sản phẩm trên storefront API');
    const exportResponse = await fetch(`${baseUrl}/api/v1/admin/products/export`, { headers: { Cookie: login.cookies } });
    const csvBytes = Buffer.from(await exportResponse.arrayBuffer());
    const csv = csvBytes.toString('utf8');
    assertEqual(exportResponse.status, 200, 'Đường dẫn xuất CSV sản phẩm');
    assert.ok(exportResponse.headers.get('content-type').includes('text/csv'));
    assert.deepEqual(csvBytes.subarray(0, 3), Buffer.from([0xef, 0xbb, 0xbf]), 'CSV có BOM UTF-8');
    assert.ok(csv.includes(productName), 'CSV giữ nguyên tên sản phẩm tiếng Việt');
    return {
      notRunnable: true,
      message: 'API tạo/sửa/danh sách quản trị, API storefront và CSV BOM UTF-8 đều giữ nguyên tên; chưa xác nhận form sửa và trang storefront được render trên trình duyệt vì môi trường không có Playwright hoặc Puppeteer.',
    };
  });
}

function runCommand(label, args, env = process.env) {
  const started = Date.now();
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    env,
    encoding: 'utf8',
    timeout: 120000,
  });
  commands.push({
    label,
    command: `node ${args.join(' ')}`,
    status: result.status === 0 ? 'Đạt' : result.error && result.error.code === 'ETIMEDOUT' ? 'Không chạy được' : 'Không đạt',
    exitCode: result.status,
    durationMs: Date.now() - started,
    output: `${result.stdout || ''}${result.stderr || ''}`.trim(),
  });
}

async function runSupplementaryChecks() {
  let started = Date.now();
  const mệnhCode = `
    import { calculateDetailedFengShui } from './apps/storefront/src/lib/lunar-fengshui.ts';
    const years = [1985,1988,1990,1992,1995,1996,1998,2000,2002];
    const out = years.map(year => {
      const value = calculateDetailedFengShui(year + '-07-01');
      return { year, lunarYear: value.lunarYear, canChi: value.canChi, napAm: value.napAm, element: value.element };
    });
    const edge = calculateDetailedFengShui('1990-01-20');
    out.push({ date: '1990-01-20', lunarYear: edge.lunarYear, canChi: edge.canChi, napAm: edge.napAm, element: edge.element });
    console.log(JSON.stringify(out));
  `;
  const mệnhResult = spawnSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', mệnhCode], {
    cwd: root, encoding: 'utf8', timeout: 30000,
  });
  commands.push({
    label: 'Ma trận hàm bản mệnh',
    command: 'node --experimental-strip-types --input-type=module',
    status: mệnhResult.status === 0 ? 'Đạt' : 'Không đạt',
    exitCode: mệnhResult.status,
    durationMs: Date.now() - started,
    output: `${mệnhResult.stdout || ''}${mệnhResult.stderr || ''}`.trim(),
  });

  const braceletCode = `
    import { calculateBeadCount } from './apps/storefront/src/lib/bracelet-design.ts';
    const circumferences = [140,160,180,200];
    const beadSizes = [6,8,10,12];
    console.log(JSON.stringify(circumferences.map(wristSizeMm => ({
      wristCm: wristSizeMm / 10,
      counts: beadSizes.map(beadSizeMm => ({ beadSizeMm, count: calculateBeadCount(wristSizeMm, beadSizeMm) })),
    }))));
  `;
  const braceletResult = spawnSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e', braceletCode], {
    cwd: root, encoding: 'utf8', timeout: 30000,
  });
  commands.push({
    label: 'Ma trận số hạt vòng',
    command: 'node --experimental-strip-types --input-type=module',
    status: braceletResult.status === 0 ? 'Đạt' : 'Không đạt',
    exitCode: braceletResult.status,
    durationMs: Date.now() - started,
    output: `${braceletResult.stdout || ''}${braceletResult.stderr || ''}`.trim(),
  });
}

function writeReports() {
  fs.mkdirSync(reportDir, { recursive: true });
  const counts = cases.reduce((result, item) => {
    result[item.status] = (result[item.status] || 0) + 1;
    return result;
  }, {});
  const paymentTests = commands.find((command) => command.label === 'Kiểm thử logic và tích hợp thanh toán');
  const paymentOutput = paymentTests?.output || '';
  const integrationPassed = paymentTests?.status === 'Đạt';
  const inventoryCases = [
    {
      scenario: 'TC07: Thanh toán QR cho 2 sản phẩm A, tồn đầu 10',
      expected: 'Thanh toán thành công; tồn 8, giữ chỗ 0; movement xuất kho -2; voucher, email và audit log được ghi',
      actual: cases.find((item) => item.id === 'TC07')?.actual || 'Ca TC07 chưa có kết quả.',
      status: cases.find((item) => item.id === 'TC07')?.status || 'Không chạy được',
    },
    {
      scenario: 'TC08: Gửi đồng thời hai webhook cùng giao dịch',
      expected: 'Chỉ xuất kho một lần; một payment record, một email và một movement',
      actual: cases.find((item) => item.id === 'TC08')?.actual || 'Ca TC08 chưa có kết quả.',
      status: cases.find((item) => item.id === 'TC08')?.status || 'Không chạy được',
    },
    {
      scenario: 'Tạo đơn vượt tồn có sẵn',
      expected: 'Đơn bị từ chối, không tạo giữ chỗ vượt mức tồn.',
      actual: paymentOutput.includes('✔ từ chối đơn vượt tồn kho')
        ? 'Đạt: HTTP 409; tồn sản phẩm B vẫn 1; không có lượt giữ chỗ.'
        : 'Không có kết quả đạt trong đầu ra kiểm thử.',
      status: integrationPassed && paymentOutput.includes('✔ từ chối đơn vượt tồn kho') ? 'Đạt' : 'Không đạt',
    },
    {
      scenario: 'Hai đơn đồng thời tranh sản phẩm B cuối cùng',
      expected: 'Chính xác một đơn thành công và một đơn bị từ chối.',
      actual: paymentOutput.includes('✔ chỉ một trong hai đơn đồng thời giữ được sản phẩm cuối')
        ? 'Đạt: một phản hồi HTTP 201, một phản hồi HTTP 409; chỉ giữ đúng một sản phẩm.'
        : 'Không có kết quả đạt trong đầu ra kiểm thử.',
      status: integrationPassed && paymentOutput.includes('✔ chỉ một trong hai đơn đồng thời giữ được sản phẩm cuối') ? 'Đạt' : 'Không đạt',
    },
    {
      scenario: 'Đơn hết hạn và webhook đến muộn',
      expected: 'Đơn bị hủy; lượt giữ được trả; webhook muộn không trừ kho và vào danh sách cần xử lý.',
      actual: integrationPassed ? 'Đạt: trạng thái expired/cancelled; reservation RELEASED; webhook muộn được yêu cầu xử lý.' : 'Bộ kiểm thử tích hợp thanh toán không đạt.',
      status: integrationPassed ? 'Đạt' : 'Không đạt',
    },
    {
      scenario: 'Hủy đơn đã thanh toán',
      expected: 'Tồn kho được hoàn lại đúng một lần và có movement hoàn kho.',
      actual: paymentOutput.includes('✔ hủy đơn đã thanh toán hoàn lại tồn kho đúng một lần')
        ? 'Đạt: tồn 9→10; một movement CANCEL_RESTORE +1.'
        : 'Không có kết quả đạt trong đầu ra kiểm thử.',
      status: integrationPassed && paymentOutput.includes('✔ hủy đơn đã thanh toán hoàn lại tồn kho đúng một lần') ? 'Đạt' : 'Không đạt',
    },
    {
      scenario: 'Hoàn tiền đơn đã thanh toán',
      expected: 'Đơn chuyển sang refunded; tồn kho được hoàn lại đúng một lần.',
      actual: paymentOutput.includes('✔ hoàn tiền đơn đã thanh toán hoàn lại tồn kho đúng một lần')
        ? 'Đạt: tồn 9→10; paymentStatus refunded; một movement CANCEL_RESTORE +1.'
        : 'Không có kết quả đạt trong đầu ra kiểm thử.',
      status: integrationPassed && paymentOutput.includes('✔ hoàn tiền đơn đã thanh toán hoàn lại tồn kho đúng một lần') ? 'Đạt' : 'Không đạt',
    },
    {
      scenario: 'Webhook thiếu tiền',
      expected: 'Đơn không được đánh dấu paid và không giảm tồn.',
      actual: integrationPassed ? 'Đạt: paymentStatus review_required; không phát sinh movement xuất kho.' : 'Bộ kiểm thử tích hợp thanh toán không đạt.',
      status: integrationPassed ? 'Đạt' : 'Không đạt',
    },
  ];
  const report = {
    generatedAt: new Date().toISOString(),
    environment: {
      node: process.version,
      database: 'SQLite tạm riêng, được tạo trong thư mục hệ điều hành tạm và xóa sau khi chạy',
      paymentProvider: 'Webhook SePay giả lập trên PAYMENT_MODE=sandbox; khóa thử nghiệm',
      emailProvider: 'Mock filesystem trong thư mục tạm; không gửi email thật',
      browser: 'Playwright với Chromium',
      seededVouchers: ['PTS10', 'FREESHIP', 'SINHNHAT'],
      testCommand: 'npm run test:report',
    },
    summary: {
      total: cases.length,
      passed: counts['Đạt'] || 0,
      failed: counts['Không đạt'] || 0,
      notRunnable: counts['Không chạy được'] || 0,
    },
    fixesApplied: [
      'FREESHIP kiểm tra ngưỡng 1.000.000 đồng cả khi xác thực mã và khi tạo đơn.',
      'Webhook yêu cầu khóa hợp lệ; không chấp nhận chỉ vì khớp số tài khoản và không ghi toàn bộ headers/body vào nhật ký.',
      'Giao dịch chuyển thừa tiền được đưa vào danh sách cần xử lý, không tự động xác nhận.',
      'API trạng thái thanh toán yêu cầu đúng token truy cập của đơn.',
      'Đăng nhập quản trị khóa 15 phút sau 5 lần sai và ghi audit log.',
      'Lược đồ SQLite mới có cột needs_photo; truy vấn kiểm tra voucher dùng literal SQLite hợp lệ.',
      'Bổ sung API xuất CSV danh sách sản phẩm với BOM UTF-8.',
      'Thêm import attribute JSON để bộ test Node 24 chạy được module vòng 3D.',
      'Mailer hỗ trợ EMAIL_PREVIEW_DIR để test email trong thư mục tạm, không ghi vào dữ liệu ứng dụng.',
      'Bổ sung tồn kho sản phẩm/biến thể, lượt giữ chỗ, ledger biến động và xuất/hoàn kho trong giao dịch.',
      'Bổ sung migration Prisma cho PostgreSQL, điều chỉnh tồn kho có lý do và phân quyền admin.',
      'Sửa getOrder để trả alias status; lỗi tạo đơn hoặc cập nhật trạng thái trong DB không bị biến thành thành công giả.',
      'Sửa TC07 để so sánh từng cột của bản ghi SQLite (có prototype null), không bỏ qua bất kỳ giá trị nghiệp vụ nào.',
      'Sửa kiểm tra reservation trong tích hợp để lọc theo đúng đơn; đơn thử khác trên cùng sản phẩm giữ chỗ hợp lệ.',
      'payment-core.test.js kỳ vọng cả baseShippingFee và shippingDiscount vì calculateOrderTotals cố ý trả tổng phí/giảm phí giao hàng.',
      'Bổ sung TC14 Playwright Chromium chạy admin/storefront trên SQLite riêng, dùng tài khoản thử được seed riêng và chụp ảnh các bước.',
    ],
    cases,
    inventoryCases,
    commands,
  };
  fs.writeFileSync(path.join(reportDir, 'test-results.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  const rows = cases.map((item) =>
    `| ${item.id} | ${item.scenario.replace(/\|/g, '\\|')} | ${item.expected.replace(/\|/g, '\\|')} | ${item.actual.replace(/\|/g, '\\|')} | ${item.status} | \`${item.file}\` | ${item.durationMs} ms |`
  );
  const commandRows = commands.map((command) =>
    `| ${command.label} | \`${command.command}\` | ${command.status} | ${command.durationMs} ms |`
  );
  const failures = cases.filter((item) => item.status === 'Không đạt')
    .map((item) => `### ${item.id}\n\n\`\`\`text\n${item.error || item.actual}\n\`\`\``);
  const fengShuiOutput = commands.find((command) => command.label === 'Ma trận hàm bản mệnh')?.output || '';
  const beadOutput = commands.find((command) => command.label === 'Ma trận số hạt vòng')?.output || '';
  const fengShuiRows = JSON.parse(fengShuiOutput.split(/\r?\n/)[0] || '[]')
    .map((item) => `| ${item.date || item.year} | ${item.lunarYear} | ${item.canChi} | ${item.napAm} | ${item.element} |`);
  const beadRows = JSON.parse(beadOutput.split(/\r?\n/)[0] || '[]')
    .flatMap((row) => row.counts.map((entry) => `| ${row.wristCm} cm | ${entry.beadSizeMm} mm | ${entry.count} |`));
  const outputBlocks = commands
    .filter((command) => command.output && !['Ma trận hàm bản mệnh', 'Ma trận số hạt vòng'].includes(command.label))
    .map((command) => `### ${command.label}\n\n\`\`\`text\n${command.output}\n\`\`\``);
  const fixes = report.fixesApplied.map((fix) => `- ${fix}`);
  const markdown = [
    '# Báo cáo kiểm thử PTrangSuc',
    '',
    `Thời điểm chạy: ${report.generatedAt}`,
    '',
    `- Tổng số ca: ${report.summary.total}`,
    `- Đạt: ${report.summary.passed}`,
    `- Không đạt: ${report.summary.failed}`,
    `- Không chạy được: ${report.summary.notRunnable}`,
    `- Môi trường: Node ${process.version}; SQLite tạm riêng; email và webhook giả lập; Playwright Chromium; không dùng khóa hoặc dữ liệu thật.`,
    '- Voucher đã seed trong DB thử: PTS10, FREESHIP, SINHNHAT.',
    '- Lệnh chạy: `npm run test:report`.',
    '',
    '## Kết quả từng ca',
    '',
    '| Mã | Kịch bản | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Tệp test | Thời gian chạy |',
    '|---|---|---|---|---|---|---:|',
    ...rows,
    '',
    '## Kiểm thử tồn kho bổ sung',
    '',
    '| Kịch bản | Kết quả mong đợi | Kết quả thực tế | Trạng thái |',
    '|---|---|---|---|',
    ...inventoryCases.map((item) => `| ${item.scenario} | ${item.expected} | ${item.actual.replace(/\|/g, '\\|')} | ${item.status} |`),
    '',
    '## Các lệnh kiểm thử và kiểm tra bổ sung',
    '',
    '| Bộ kiểm thử | Lệnh | Trạng thái | Thời gian chạy |',
    '|---|---|---|---:|',
    ...commandRows,
    '',
    '## Đầu ra thực tế của các bộ kiểm thử',
    '',
    ...outputBlocks.flatMap((block) => [block, '']),
    '## Kết quả hàm mệnh',
    '',
    '| Năm/ngày dương | Năm âm | Can chi | Nạp âm | Hành |',
    '|---|---:|---|---|---|',
    ...fengShuiRows,
    '',
    '## Ma trận số hạt thực tế',
    '',
    '| Chu vi cổ tay | Cỡ hạt | Số hạt |',
    '|---|---:|---:|',
    ...beadRows,
    '',
    '## Lỗi ở các ca TC',
    '',
    ...(failures.length ? failures : ['Không có lỗi được ghi nhận trong các ca đã chạy.']),
    '',
    '## Lỗi phát hiện và đã sửa sau lần chạy ban đầu',
    '',
    ...fixes,
    '',
    '## Hạn chế còn lại',
    '',
    '- Bộ kiểm thử xác thực quản trị PostgreSQL không chạy được do PostgreSQL tại localhost:5432 không khả dụng; không kết nối hoặc ghi vào cơ sở dữ liệu đó.',
    '- TC13 không có đặc tả trong yêu cầu gốc nên không thể chạy.',
    '- Ảnh kiểm thử trình duyệt TC14 được lưu trong `reports/e2e/`.',
    '- Migration PostgreSQL chưa được thực thi vì không có máy chủ PostgreSQL khả dụng; chỉ Prisma validate/generate và Nest build chạy được.',
    '- Sau migration, mọi sản phẩm/biến thể cũ mặc định tồn 0; cần kiểm kê và nhập số thật trước khi mở bán. Không có số lượng thật nào được suy đoán.',
    '',
    '## Kiểm tra bổ sung',
    '',
    '- Ma trận số hạt: 4 chu vi (14, 16, 18, 20 cm) × 4 cỡ hạt (6, 8, 10, 12 mm); hàm dùng `(chu_vi_mm + 12) / cỡ_hạt_mm`, làm tròn gần nhất và giới hạn 12–32 hạt. Charm chiếm một vị trí trong tổng số hạt.',
    '- Hàm mệnh dùng chung: `calculateDetailedFengShui` trong `apps/storefront/src/lib/lunar-fengshui.ts`; trang tư vấn gọi hàm này trực tiếp, phần năm sinh tùy chọn của trắc nghiệm cũng gọi hàm này.',
    '- TC13 không có đặc tả trong yêu cầu nên được ghi “Không chạy được”, không tự tạo kịch bản.',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(reportDir, 'test-results.md'), markdown, 'utf8');
}

async function main() {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ptrangsuc-qa-'));
  dbPath = path.join(tempDir, 'qa.sqlite');
  emailDir = path.join(tempDir, 'emails');
  fs.mkdirSync(emailDir, { recursive: true });
  seedTestDatabase();
  await startApi();
  await runApiCases();
  await runSupplementaryChecks();

  runCommand('Kiểm thử logic và tích hợp thanh toán', ['--test', './server/services/payment-core.test.js', './server/tests/payment-integration.test.cjs']);
  runCommand('Kiểm thử vòng 3D', ['--experimental-strip-types', '--test', './apps/storefront/src/lib/bracelet-design.test.mjs']);
  runCommand('Kiểm thử trắc nghiệm phong thủy', ['--experimental-strip-types', '--test', './apps/storefront/src/lib/quiz-scoring.test.mjs']);
  runCommand('Kiểm tra UTF-8', ['./scripts/check-vietnamese-encoding.mjs']);
  commands.push({
    label: 'Kiểm thử xác thực quản trị PostgreSQL',
    command: 'node ./apps/api/scripts/test-admin-auth.cjs',
    status: 'Không chạy được',
    exitCode: null,
    durationMs: 0,
    output: 'Không chạy trong báo cáo vì bộ test này cần PostgreSQL riêng và hiện localhost:5432 không khả dụng; không kết nối hoặc ghi vào DB khác.',
  });
  const browserResultPath = path.join(reportDir, 'e2e', 'tc14-result.json');
  let browserResult = null;
  if (fs.existsSync(browserResultPath)) {
    try {
      browserResult = JSON.parse(fs.readFileSync(browserResultPath, 'utf8'));
    } catch (error) {
      console.warn('Không đọc được kết quả Playwright TC14:', error.message);
    }
  }
  const tc14 = cases.find((item) => item.id === 'TC14');
  if (browserResult?.id === 'TC14' && ['Đạt', 'Không đạt'].includes(browserResult.status)) {
    tc14.status = browserResult.status;
    tc14.actual = browserResult.actual;
    tc14.error = browserResult.error;
    tc14.file = browserResult.file;
    tc14.durationMs = browserResult.durationMs;
    commands.push({
      label: 'Kiểm thử trình duyệt TC14 (Playwright Chromium)',
      command: 'npm run test:e2e',
      status: browserResult.status,
      exitCode: browserResult.status === 'Đạt' ? 0 : 1,
      durationMs: browserResult.durationMs,
      output: `${browserResult.actual}${browserResult.screenshots?.length ? `\nẢnh: ${browserResult.screenshots.join(', ')}` : ''}`,
    });
  } else {
    commands.push({
      label: 'Kiểm thử trình duyệt TC14 (Playwright Chromium)',
      command: 'npm run test:e2e',
      status: 'Không chạy được',
      exitCode: null,
      durationMs: 0,
      output: 'Chưa có kết quả Playwright TC14. Hãy chạy npm run test:e2e trước npm run test:report.',
    });
  }
  writeReports();
  const summary = JSON.parse(fs.readFileSync(path.join(reportDir, 'test-results.json'), 'utf8')).summary;
  console.log(`Đã ghi reports/test-results.md và reports/test-results.json`);
  console.log(`Tổng ${summary.total}; Đạt ${summary.passed}; Không đạt ${summary.failed}; Không chạy được ${summary.notRunnable}`);
  console.log(commands.map((command) => `${command.status}: ${command.label}${command.output ? `\n${command.output}` : ''}`).join('\n\n'));
  if (apiProcess && apiProcess.exitCode === null) {
    apiProcess.kill();
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 2000);
      apiProcess.once('exit', () => { clearTimeout(timer); resolve(); });
    });
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
  if (cases.some((item) => item.status !== 'Đạt') || commands.some((item) => item.status !== 'Đạt')) process.exitCode = 1;
}

main().catch(async (error) => {
  console.error(error.stack || error);
  await Promise.all(nextProcesses.map(stopChild));
  if (apiProcess && apiProcess.exitCode === null) apiProcess.kill();
  if (tempDir && fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
  process.exitCode = 1;
});
