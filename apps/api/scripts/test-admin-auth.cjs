require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../../.env') });

const assert = require('node:assert/strict');
const http = require('node:http');
const { createHmac, randomInt, randomUUID } = require('node:crypto');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const apiBase = (process.env.ADMIN_AUTH_TEST_API_URL || 'http://127.0.0.1:4089/api/v1').replace(/\/+$/, '');
const testClientIp = `127.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;
const sessionSecret = process.env.ADMIN_SESSION_SECRET;
const suffix = randomUUID();
const testEmail = `admin-auth-${suffix}@example.test`;
const testUsername = `auth-${suffix.slice(0, 8)}`;
const staffEmail = `staff-auth-${suffix}@example.test`;
const staffUsername = `staff-${suffix.slice(0, 8)}`;
const testPassword = `T!${randomUUID()}Aa9`;
const failures = [];

function sessionCookie(response) {
  const cookies = response.headers.getSetCookie();
  const session = cookies.find((cookie) => cookie.startsWith('pts_admin_session='));
  const csrf = cookies.find((cookie) => cookie.startsWith('pts_admin_csrf='));
  return {
    cookie: [session, csrf].filter(Boolean).map((value) => value.split(';', 1)[0]).join('; '),
    csrf: csrf?.split(';', 1)[0].split('=').slice(1).join('='),
    session,
  };
}

async function request(path, { base = apiBase, cookie, csrf, sourceIp = testClientIp, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (cookie) headers.set('cookie', cookie);
  if (csrf) headers.set('x-csrf-token', csrf);
  const url = new URL(`${base}${path}`);
  return new Promise((resolve, reject) => {
    const request = http.request(url, {
      method: options.method || 'GET',
      headers: Object.fromEntries(headers.entries()),
      localAddress: sourceIp,
    }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: { getSetCookie: () => response.headers['set-cookie'] || [] },
        json: async () => JSON.parse(body),
        text: async () => body,
      }));
    });
    request.on('error', reject);
    if (options.body) request.write(options.body);
    request.end();
  });
}

async function check(name, run) {
  try {
    await run();
    console.log(`ĐẠT: ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.error(`LỖI: ${name}: ${error.message}`);
  }
}

function signedExpiredSession(adminId) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    id: adminId,
    email: testEmail,
    username: testUsername,
    fullName: 'Tài khoản kiểm thử',
    role: 'admin',
    jti: randomUUID(),
    iat: now - 7200,
    exp: now - 3600,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', sessionSecret).update(encoded).digest('base64url');
  return `pts_admin_session=${encoded}.${signature}`;
}

async function main() {
  if (!sessionSecret || Buffer.byteLength(sessionSecret, 'utf8') < 32) {
    throw new Error('Cần ADMIN_SESSION_SECRET dài tối thiểu 32 byte để chạy kiểm thử.');
  }
  const passwordHash = await bcrypt.hash(testPassword, 12);
  const admin = await prisma.adminUser.create({
    data: { email: testEmail, username: testUsername, fullName: 'Tài khoản kiểm thử', role: 'admin', passwordHash },
  });
  const staff = await prisma.adminUser.create({
    data: { email: staffEmail, username: staffUsername, fullName: 'Nhân viên kiểm thử', role: 'staff', passwordHash },
  });

  try {
    await check('API quản trị từ chối yêu cầu không có phiên', async () => {
      const response = await request('/admin/products');
      assert.equal(response.status, 401);
      const proxyResponse = await fetch('http://127.0.0.1:3089/api/admin/products');
      assert.equal(proxyResponse.status, 401);
      const legacyResponse = await fetch('http://127.0.0.1:4088/api/v1/admin/vouchers');
      assert.equal(legacyResponse.status, 401);
      const legacyLogin = await fetch('http://127.0.0.1:4088/api/v1/admin/login', { method: 'POST' });
      assert.equal(legacyLogin.status, 401);
      const fakeLegacySession = await fetch('http://127.0.0.1:4088/api/v1/admin/session', {
        headers: { cookie: 'pts_admin_session=active_session' },
      });
      assert.equal(fakeLegacySession.status, 401);
    });

    await check('Đăng nhập từ chối mật khẩu sai bằng thông báo chung', async () => {
      const response = await request('/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: testUsername, password: 'khong-dung' }),
      });
      assert.equal(response.status, 401);
      assert.match((await response.json()).error.message, /Tên đăng nhập hoặc mật khẩu không đúng/);
    });

    const adminLogin = await request('/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: testEmail, password: testPassword }),
    });
    assert.equal(adminLogin.status, 200);
    const adminSession = sessionCookie(adminLogin);
    assert.ok(adminSession.cookie.includes('pts_admin_session='));
    assert.match(adminSession.session, /HttpOnly/i);

    await check('Đăng nhập đúng và kiểm tra phiên hợp lệ', async () => {
      const response = await request('/admin/session', { cookie: adminSession.cookie });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).data.role, 'admin');
    });

    await check('Quản trị viên mở được bảng điều khiển sau đăng nhập', async () => {
      const response = await fetch('http://127.0.0.1:3089/admin', {
        headers: { cookie: adminSession.cookie },
        redirect: 'manual',
      });
      assert.equal(response.status, 200);
      assert.match(await response.text(), /Bàn làm việc/);
    });

    await check('Thanh công cụ chỉ xuất hiện trên cửa hàng với phiên quản trị', async () => {
      const response = await fetch('http://127.0.0.1:3088/', {
        headers: { cookie: adminSession.cookie },
      });
      const html = await response.text();
      assert.equal(response.status, 200);
      assert.match(html, /Bật chế độ chỉnh sửa/);
      assert.match(html, /Về trang quản trị/);
    });

    await check('CSRF chặn cập nhật khi thiếu mã thông báo', async () => {
      const response = await request('/admin/products', {
        method: 'POST',
        cookie: adminSession.cookie,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Sản phẩm kiểm tra' }),
      });
      assert.equal(response.status, 403);
    });

    await check('Quản trị viên không được truy cập quản lý nhân viên và cài đặt hệ thống', async () => {
      const base = 'http://127.0.0.1:4088/api/v1';
      const staffManagement = await request('/admin/staff', { base, cookie: adminSession.cookie });
      const systemSettings = await request('/admin/settings', { base, cookie: adminSession.cookie });
      assert.equal(staffManagement.status, 403);
      assert.equal(systemSettings.status, 403);
    });

    const staffLogin = await request('/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: staffUsername, password: testPassword }),
    });
    const staffSession = sessionCookie(staffLogin);

    await check('Nhân viên được xem sản phẩm nhưng bị giới hạn kho', async () => {
      assert.equal(staffLogin.status, 200);
      const base = 'http://127.0.0.1:4088/api/v1';
      const products = await request('/admin/products', { base, cookie: staffSession.cookie });
      const inventory = await request('/admin/inventory', { base, cookie: staffSession.cookie });
      assert.equal(products.status, 200);
      assert.equal(inventory.status, 403);
    });

    await check('API voucher cũ vẫn yêu cầu đăng nhập và chống CSRF', async () => {
      const base = 'http://127.0.0.1:4088/api/v1';
      const denied = await request('/admin/orders/test/status', {
        base,
        method: 'PATCH',
        cookie: adminSession.cookie,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(denied.status, 403);
      const allowed = await request('/admin/vouchers', {
        base,
        cookie: adminSession.cookie,
      });
      assert.equal(allowed.status, 200);
    });

    await check('Phiên đã hết hạn bị từ chối', async () => {
      const response = await request('/admin/session', { cookie: signedExpiredSession(admin.id) });
      assert.equal(response.status, 401);
    });

    await check('Trang quản trị chuyển khách chưa đăng nhập tới trang đăng nhập', async () => {
      const response = await fetch('http://127.0.0.1:3089/admin', { redirect: 'manual' });
      assert.equal(response.status, 307);
      assert.match(response.headers.get('location') || '', /\/admin\/login/);
    });

    await check('Khách không nhận thanh công cụ admin trong HTML storefront', async () => {
      const response = await fetch('http://127.0.0.1:3088/');
      const html = await response.text();
      assert.equal(response.status, 200);
      assert.equal(html.includes('Bật chế độ chỉnh sửa'), false);
      assert.equal(html.includes('Về trang quản trị'), false);
    });

    await check('Đăng xuất thu hồi phiên đang hoạt động', async () => {
      const logout = await request('/admin/logout', {
        method: 'POST',
        cookie: adminSession.cookie,
        csrf: decodeURIComponent(adminSession.csrf),
      });
      assert.equal(logout.status, 200);
      const session = await request('/admin/session', { cookie: adminSession.cookie });
      assert.equal(session.status, 401);
    });

    await check('Khóa tài khoản sau năm lần sai và giới hạn IP', async () => {
      const lockoutIp = `127.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await request('/admin/login', {
          sourceIp: lockoutIp,
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ identifier: staffUsername, password: 'mat-khau-khong-dung' }),
        });
        assert.equal(response.status, attempt === 4 ? 403 : 401);
      }
      const locked = await request('/admin/login', {
        sourceIp: lockoutIp,
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: staffUsername, password: testPassword }),
      });
      assert.equal(locked.status, 403);
      assert.match((await locked.json()).error.message, /khóa tạm thời/);

      const limitedIp = `127.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const response = await request('/admin/login', {
          sourceIp: limitedIp,
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ identifier: `khong-ton-tai-${attempt}`, password: 'mat-khau-sai' }),
        });
        assert.equal(response.status, 401);
      }
      const limited = await request('/admin/login', {
        sourceIp: limitedIp,
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: 'khong-ton-tai', password: 'mat-khau-sai' }),
      });
      assert.equal(limited.status, 429);
    });

    await check('Ghi nhật ký cho toàn bộ lần đăng nhập kiểm thử', async () => {
      const attempts = await prisma.adminLoginAttempt.count({ where: { adminUserId: { in: [admin.id, staff.id] } } });
      assert.ok(attempts >= 8);
    });
  } finally {
    await prisma.adminUser.deleteMany({ where: { id: { in: [admin.id, staff.id] } } });
  }

  if (failures.length) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(`Không thể chạy kiểm thử xác thực quản trị: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
