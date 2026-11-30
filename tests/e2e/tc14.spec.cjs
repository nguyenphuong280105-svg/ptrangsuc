const { test, expect } = require('@playwright/test');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const reportDir = path.join(root, 'reports', 'e2e');
const resultPath = path.join(reportDir, 'tc14-result.json');
const productName = 'Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ';
const seedProductName = 'Sản phẩm mồi kiểm thử';
const screenshotNames = [
  '01-admin-login.png',
  '02-admin-products-1440.png',
  '03-product-create-form.png',
  '04-admin-product-list-reloaded.png',
  '05-product-edit-form.png',
  '06-public-product-page.png',
  '07-storefront-category-list.png',
  '08-csv-export.png',
];

let tempDir;
let dbPath;
let apiProcess;
let adminProcess;
let storefrontProcess;
let adminUrl;
let storefrontUrl;
let apiUrl;
let adminUsername;
let adminPassword;
const childProcesses = [];

function freePort() {
  return new Promise((resolve, reject) => {
    const listener = net.createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const { port } = listener.address();
      listener.close((error) => error ? reject(error) : resolve(port));
    });
  });
}

function seedDatabase() {
  const db = new DatabaseSync(dbPath);
  db.exec(fs.readFileSync(path.join(root, 'server', 'schema.sql'), 'utf8'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      must_change_password INTEGER NOT NULL DEFAULT 0,
      failed_login_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT NOT NULL,
      token TEXT UNIQUE NOT NULL,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token);
  `);

  db.prepare(`
    INSERT INTO products
      (id, slug, category, name, base_price, images, stock_quantity, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'e2e-seed-product',
    'e2e-san-pham-mau',
    'nhan',
    seedProductName,
    100000,
    '[]',
    0,
    JSON.stringify({
      id: 'e2e-seed-product',
      slug: 'e2e-san-pham-mau',
      name: seedProductName,
      category: 'nhan',
      basePrice: 100000,
      images: [],
    }),
  );

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(adminPassword, salt, 64).toString('hex');
  db.prepare(`
    INSERT INTO admin_users (id, email, username, password_hash, full_name, role, must_change_password)
    VALUES (?, ?, ?, ?, ?, 'super_admin', 0)
  `).run(
    'e2e-admin-user',
    `${adminUsername}@example.invalid`,
    adminUsername,
    `${salt}:${passwordHash}`,
    'Quản trị E2E thử nghiệm',
  );
  db.close();
}

function startProcess(args, cwd, env, label) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.output = '';
  child.stdout.on('data', (data) => { child.output += data.toString(); });
  child.stderr.on('data', (data) => { child.output += data.toString(); });
  child.label = label;
  childProcesses.push(child);
  return child;
}

async function waitForHttp(url, child, timeoutMs = 90_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`${child.label} đã dừng trước khi sẵn sàng:\n${child.output}`);
    }
    try {
      const response = await fetch(url, { redirect: 'manual' });
      if (response.status < 500) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Hết thời gian chờ ${child.label}:\n${child.output}`);
}

function queryDatabase(sql, ...params) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    return db.prepare(sql).get(...params);
  } finally {
    db.close();
  }
}

async function stopChild(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 3_000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

test.beforeAll(async () => {
  fs.mkdirSync(reportDir, { recursive: true });
  if (fs.existsSync(resultPath)) fs.unlinkSync(resultPath);

  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ptrangsuc-e2e-'));
  dbPath = path.join(tempDir, 'e2e.sqlite');
  adminUsername = `e2e-${crypto.randomBytes(6).toString('hex')}`;
  adminPassword = `${crypto.randomBytes(24).toString('base64url')}!A9`;
  seedDatabase();

  const [apiPort, adminPort, storefrontPort] = await Promise.all([freePort(), freePort(), freePort()]);
  apiUrl = `http://127.0.0.1:${apiPort}/api/v1`;
  adminUrl = `http://127.0.0.1:${adminPort}`;
  storefrontUrl = `http://127.0.0.1:${storefrontPort}`;

  apiProcess = startProcess(['server.js'], path.join(root, 'server'), {
    NODE_ENV: 'test',
    PORT: String(apiPort),
    DB_PATH: dbPath,
    EMAIL_PROVIDER: 'mock',
    EMAIL_PREVIEW_DIR: path.join(tempDir, 'emails'),
    PAYMENT_MODE: 'sandbox',
    SEPAY_API_KEY: `e2e-${crypto.randomBytes(24).toString('hex')}`,
    ADMIN_USERNAME: adminUsername,
    ADMIN_EMAIL: `${adminUsername}@example.invalid`,
    ADMIN_PASSWORD: adminPassword,
    ADMIN_FULL_NAME: 'Quản trị E2E thử nghiệm',
    ALLOWED_ORIGINS: `${adminUrl},${storefrontUrl}`,
  }, 'API E2E');
  await waitForHttp(`${apiUrl}/payment/config`, apiProcess);

  const adminDir = path.join(root, 'apps', 'admin');
  adminProcess = startProcess([
    path.join(adminDir, 'node_modules', 'next', 'dist', 'bin', 'next'),
    'dev',
    '-p',
    String(adminPort),
  ], adminDir, {
    NODE_ENV: 'development',
    NEXT_PUBLIC_API_URL: apiUrl,
    ADMIN_AUTH_API_URL: apiUrl,
    NEXT_TELEMETRY_DISABLED: '1',
  }, 'Next.js admin');
  await waitForHttp(`${adminUrl}/admin/login`, adminProcess);

  const storefrontDir = path.join(root, 'apps', 'storefront');
  storefrontProcess = startProcess([
    path.join(storefrontDir, 'node_modules', 'next', 'dist', 'bin', 'next'),
    'dev',
    '-p',
    String(storefrontPort),
  ], storefrontDir, {
    NODE_ENV: 'development',
    NEXT_PUBLIC_API_URL: apiUrl,
    NEXT_PUBLIC_DATA_SOURCE: 'api',
    ADMIN_AUTH_API_URL: apiUrl,
    NEXT_TELEMETRY_DISABLED: '1',
  }, 'Next.js storefront');
  await waitForHttp(storefrontUrl, storefrontProcess);
}, 240_000);

test.afterAll(async () => {
  for (const child of [...childProcesses].reverse()) await stopChild(child);
  if (tempDir && fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
}, 30_000);

test.afterEach(async ({}, testInfo) => {
  const passed = testInfo.status === testInfo.expectedStatus;
  const actual = passed
    ? `Đã xác nhận tên chính xác tại danh sách quản trị, biểu mẫu sửa, trang sản phẩm, danh mục Nhẫn và CSV; kiểm tra đủ nhãn giao diện tiếng Việt ở 1440 px. Ảnh: ${screenshotNames.map((name) => `reports/e2e/${name}`).join(', ')}`
    : testInfo.errors.map((error) => error.message).join('\n') || `Trạng thái Playwright thực tế: ${testInfo.status}`;
  fs.writeFileSync(resultPath, `${JSON.stringify({
    id: 'TC14',
    status: passed ? 'Đạt' : 'Không đạt',
    actual,
    error: passed ? undefined : testInfo.errors.map((error) => error.stack || error.message).join('\n'),
    file: 'tests/e2e/tc14.spec.cjs',
    durationMs: testInfo.duration,
    screenshots: screenshotNames.filter((name) => fs.existsSync(path.join(reportDir, name))),
    generatedAt: new Date().toISOString(),
  }, null, 2)}\n`, 'utf8');
});

test('TC14: giữ nguyên tiếng Việt ở quản trị, storefront và CSV', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(`${adminUrl}/admin/login`);
  await expect(page.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[0]), fullPage: true });

  await page.getByLabel('Tên đăng nhập hoặc email').fill(adminUsername);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(adminPassword);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/admin(?:\/)?$/);

  await page.getByRole('button', { name: 'Sản phẩm & Biến thể', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Quản lý Sản phẩm & Biến thể', exact: true })).toBeVisible();
  for (const heading of ['Danh mục', 'Đặc tính', 'Trạng thái', 'Thao tác']) {
    await expect(page.getByRole('columnheader', { name: heading, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('columnheader', { name: /^Đơn giá/ })).toBeVisible();

  const seedRow = page.getByRole('row').filter({ hasText: seedProductName });
  await expect(seedRow.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible();
  await expect(seedRow.getByRole('button', { name: 'Xóa', exact: true })).toBeVisible();
  await expect(seedRow.getByText('Đang bán', { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[1]), fullPage: true });

  await page.getByRole('button', { name: 'Thêm sản phẩm mới', exact: true }).click();
  const nameInput = page.getByPlaceholder('Vòng Tay Thạch Anh Tóc Vàng Nữ Hoàng');
  await nameInput.fill(productName);
  const productForm = page.locator('form').filter({ has: nameInput });
  await productForm.locator('select').first().selectOption('nhan');
  await expect(nameInput).toHaveValue(productName);
  await page.screenshot({ path: path.join(reportDir, screenshotNames[2]), fullPage: true });

  await page.getByRole('button', { name: 'Lưu sản phẩm', exact: true }).click();
  let createdRow = page.getByRole('row').filter({ hasText: productName });
  await expect(createdRow).toBeVisible();
  await expect(createdRow).toContainText('Đang bán');
  await page.reload();
  await page.getByRole('button', { name: 'Sản phẩm & Biến thể', exact: true }).click();
  createdRow = page.getByRole('row').filter({ hasText: productName });
  await expect(createdRow).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[3]), fullPage: true });

  await createdRow.getByRole('button', { name: 'Sửa', exact: true }).click();
  const editNameInput = page.getByPlaceholder('Vòng Tay Thạch Anh Tóc Vàng Nữ Hoàng');
  await expect(editNameInput).toHaveValue(productName);
  expect(await editNameInput.inputValue()).not.toContain('?');
  expect(await editNameInput.inputValue()).not.toContain('\uFFFD');
  await page.screenshot({ path: path.join(reportDir, screenshotNames[4]), fullPage: true });

  const createdProduct = queryDatabase('SELECT slug FROM products WHERE name = ? ORDER BY rowid DESC LIMIT 1', productName);
  expect(createdProduct?.slug).toBeTruthy();
  await page.goto(`${storefrontUrl}/san-pham/${encodeURIComponent(createdProduct.slug)}`);
  await expect(page.getByRole('heading', { name: productName, exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[5]), fullPage: true });

  await page.goto(`${storefrontUrl}/nhan`);
  await expect(page.getByRole('heading', { name: 'Nhẫn', exact: true })).toBeVisible();
  await expect(page.getByText(productName, { exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[6]), fullPage: true });

  await page.goto(`${adminUrl}/admin`);
  await page.getByRole('button', { name: 'Sản phẩm & Biến thể', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: productName })).toBeVisible();
  await page.screenshot({ path: path.join(reportDir, screenshotNames[7]), fullPage: true });
  const exportResponse = await page.request.get(`${adminUrl}/api/admin/products/export`);
  expect(exportResponse.status()).toBe(200);
  expect(exportResponse.headers()['content-type']).toContain('text/csv');
  const csv = await exportResponse.text();
  const csvRow = csv.split(/\r?\n/).find((row) => row.includes(productName));
  expect(csvRow).toBeTruthy();
  expect(csvRow).toContain(productName);
  expect(csvRow).not.toContain('?');
  expect(csvRow).not.toContain('\uFFFD');
});
