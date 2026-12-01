// Load .env từ thư mục cha (dev) hoặc thư mục hiện tại (production/Render)
const path = require('node:path');
const _envPath = process.env.NODE_ENV === 'production'
  ? path.resolve(__dirname, '.env')
  : path.resolve(__dirname, '../.env');
require('dotenv').config({ path: _envPath });
const crypto = require('node:crypto');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const { db } = require('./db');
const { generateVoucherCode, pickRandomDiscount, calculateExpiryDate } = require('./services/voucher');
const {
  sendVoucherEmail,
  sendOrderPlacedEmail,
  sendOrderShippingEmail,
  sendOrderPaymentSuccessEmail,
} = require('./services/mailer');
const {
  generateVietQREMVCo,
  generateVietQRImageUrl,
  generateVietQRDataUrl,
  extractOrderNumberFromContent,
  VIETNAMESE_BANKS,
} = require('./services/vietqr');
const {
  createOrderAccessToken,
  hashAccessToken,
  verifyOrderAccessToken,
  verifyWebhookSecret,
  calculateOrderTotals,
  calculateCustomBraceletPrice,
  evaluateIncomingTransfer,
} = require('./services/payment-core');
const {
  COMMON_WEAK_PASSWORDS,
  checkAdminSecurityStartup,
  seedAdminFromEnv,
  authenticateAdmin,
  validateAdminSession,
  changeAdminPassword,
} = require('./services/admin-auth');

// Kiểm tra bảo mật khi khởi động: Từ chối chạy trên Production nếu tài khoản admin dùng mật khẩu yếu hoặc username="admin"
checkAdminSecurityStartup();

// Chỉ trong môi trường local development: Khởi tạo (seed) tài khoản admin từ các biến .env với cờ must_change_password = 1
seedAdminFromEnv();

const DEFAULT_PAYMENT_CONFIG = {
  bankName: '',
  bankCode: '',
  bin: '',
  accountNumber: '',
  accountHolder: '',
  paymentMode: process.env.PAYMENT_MODE === 'live' ? 'live' : 'sandbox',
  confirmationMode: 'automatic',
  provider: 'SEPAY',
  qrExpiresMinutes: 15,
};

function normalizePaymentConfig(config = {}) {
  const normalized = {
    ...DEFAULT_PAYMENT_CONFIG,
    ...config,
    bin: String(config.bin || config.bankBin || ''),
    accountNumber: String(config.accountNumber || config.accountNo || ''),
    accountHolder: String(config.accountHolder || config.accountName || ''),
  };
  delete normalized.bankBin;
  delete normalized.accountNo;
  delete normalized.accountName;
  return normalized;
}

function initPaymentConfig() {
  try {
    const row = db.prepare('SELECT payload FROM site_config WHERE key = ?').get('payment_config');
    if (!row) {
      db.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('payment_config', JSON.stringify(DEFAULT_PAYMENT_CONFIG));
      console.log('[PAYMENT] Đã khởi tạo cấu hình VietQR. Vui lòng nhập thông tin tài khoản trong trang quản trị.');
    } else {
      const current = JSON.parse(row.payload);
      const normalized = normalizePaymentConfig(current);
      if (JSON.stringify(current) !== JSON.stringify(normalized)) {
        db.prepare('UPDATE site_config SET payload = ? WHERE key = ?').run(JSON.stringify(normalized), 'payment_config');
      }
    }
  } catch (err) {
    console.warn('[PAYMENT] Lỗi khởi tạo payment_config:', err.message);
  }
}
initPaymentConfig();

function getPaymentConfig() {
  try {
    const row = db.prepare('SELECT payload FROM site_config WHERE key = ?').get('payment_config');
    if (!row) return DEFAULT_PAYMENT_CONFIG;
    const stored = normalizePaymentConfig(JSON.parse(row.payload));
    delete stored.sepayApiKey;
    delete stored.webhookSecret;
    return {
      ...DEFAULT_PAYMENT_CONFIG,
      ...stored,
      paymentMode: process.env.PAYMENT_MODE === 'live' ? 'live' : stored.paymentMode || DEFAULT_PAYMENT_CONFIG.paymentMode,
    };
  } catch {
    return DEFAULT_PAYMENT_CONFIG;
  }
}

function getPublicPaymentConfig() {
  const cfg = getPaymentConfig();
  return {
    bankName: cfg.bankName,
    bankCode: cfg.bankCode,
    bin: cfg.bin,
    accountNumber: cfg.accountNumber,
    accountHolder: cfg.accountHolder,
    paymentMode: cfg.paymentMode || 'sandbox',
    confirmationMode: cfg.confirmationMode || 'automatic',
    qrExpiresMinutes: cfg.qrExpiresMinutes || 15,
  };
}

/**
 * Kiểm tra và tự động hủy đơn quá hạn, đồng thời giải phóng bản ghi giữ hàng.
 */
function checkAndExpireOrder(order) {
  if (!order) return false;
  if (order.paymentMethod === 'BANK_TRANSFER' && order.paymentStatus === 'pending') {
    if (order.paymentExpiresAt && new Date() > new Date(order.paymentExpiresAt)) {
      order.paymentStatus = 'expired';
      order.status = 'cancelled';
      order.cancelledAt = new Date().toISOString();
      order.cancellationReason = 'Tự động hủy do quá hạn thanh toán VietQR. Đã giải phóng lượt giữ hàng của đơn.';
      try {
        db.exec('BEGIN IMMEDIATE');
        db.prepare('UPDATE orders SET status = ?, payload = ? WHERE order_number = ?')
          .run('cancelled', JSON.stringify(order), order.orderNumber);
        releaseOrderReservations(order, 'Tự động giải phóng hàng giữ chỗ do đơn hết hạn.');

        db.prepare(`
          INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          'SYSTEM',
          'Hệ thống tự động',
          'TỰ ĐỘNG HỦY ĐƠN HẾT HẠN',
          'ORDER',
          order.orderNumber,
          `Đơn hàng #${order.orderNumber} đã tự động hủy do quá thời hạn thanh toán. Bản ghi giữ hàng đã được giải phóng.`
        );
        db.exec('COMMIT');
        invalidateProductCache();
      } catch (e) {
        if (db.isTransaction) db.exec('ROLLBACK');
        console.warn('Lỗi ghi nhật ký tự động hủy đơn:', e.message);
      }
      return true;
    }
  }
  return false;
}

/**
 * Quét định kỳ các đơn VietQR quá hạn để tự động hủy và hoàn kho giữ chỗ
 */
function sweepExpiredOrders() {
  try {
    const rows = db.prepare("SELECT payload FROM orders WHERE status = 'pending'").all();
    for (const row of rows) {
      const order = JSON.parse(row.payload);
      checkAndExpireOrder(order);
    }
  } catch (err) {
    console.warn('[SWEEP] Lỗi quét đơn quá hạn:', err.message);
  }
}
if (process.env.NODE_ENV !== 'test') {
  setInterval(sweepExpiredOrders, 60 * 1000).unref();
}

const ORDER_STATUS_TRANSITIONS = {
  pending: ['pending', 'paid', 'confirmed', 'processing', 'shipping', 'delivered', 'completed', 'cancelled', 'canceled'],
  paid: ['paid', 'confirmed', 'processing', 'shipping', 'delivered', 'completed', 'cancelled', 'canceled', 'refunded'],
  confirmed: ['confirmed', 'processing', 'shipping', 'delivered', 'completed', 'cancelled', 'canceled', 'refunded'],
  processing: ['processing', 'shipping', 'delivered', 'completed', 'cancelled', 'canceled', 'refunded'],
  shipping: ['shipping', 'delivered', 'completed', 'cancelled', 'canceled', 'refunded'],
  delivered: ['delivered', 'completed', 'refunded'],
  completed: ['completed', 'refunded'],
  cancelled: ['cancelled', 'canceled'],
  canceled: ['cancelled', 'canceled'],
  refunded: ['refunded'],
};

function isValidOrderTransition(currentStatus, nextStatus) {
  const from = String(currentStatus || 'pending').toLowerCase();
  const to = String(nextStatus || '').toLowerCase();
  const allowed = ORDER_STATUS_TRANSITIONS[from];
  if (!allowed) return true;
  return allowed.includes(to);
}

/**
 * Sliding-window Rate Limiter cho các endpoint nhạy cảm
 */
const rateLimitBuckets = new Map();
function createRateLimiter({ windowMs = 60000, max = 60, keyPrefix = 'api', message = 'Quá nhiều yêu cầu, vui lòng thử lại sau.' } = {}) {
  return (req, res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === 'true') return next();
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const timestamps = (rateLimitBuckets.get(key) || []).filter((t) => now - t < windowMs);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - timestamps.length)));
    if (timestamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ success: false, message, retryAfterSeconds: retryAfterSec });
    }
    timestamps.push(now);
    rateLimitBuckets.set(key, timestamps);
    next();
  };
}

function getIdempotentResponse(key, method, reqPath) {
  if (!key) return null;
  const row = db.prepare('SELECT method, path, status_code, response_body FROM idempotency_keys WHERE key = ?').get(key);
  if (!row) return null;
  if (row.method !== method || row.path !== reqPath) return null;
  try {
    return { statusCode: row.status_code, body: JSON.parse(row.response_body) };
  } catch {
    return null;
  }
}

function saveIdempotentResponse(key, method, reqPath, statusCode, body) {
  if (!key) return;
  try {
    db.prepare(`
      INSERT OR IGNORE INTO idempotency_keys (key, method, path, status_code, response_body)
      VALUES (?, ?, ?, ?, ?)
    `).run(key, method, reqPath, statusCode, JSON.stringify(body));
  } catch (err) {
    console.warn('[IDEMPOTENCY] Không thể lưu khóa idempotency:', err.message);
  }
}


const newsletterRateLimits = new Map();
function checkNewsletterRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const timestamps = (newsletterRateLimits.get(ip) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= 5) {
    newsletterRateLimits.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  newsletterRateLimits.set(ip, timestamps);
  return true;
}

function resetNewsletterRateLimit() {
  newsletterRateLimits.clear();
}

const app = express();
const PORT = Number(process.env.PORT || 4188);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3088,http://localhost:3089,http://localhost:3000,http://127.0.0.1:3088,http://127.0.0.1:3089').split(',').map((origin) => origin.trim()).filter(Boolean);
const ADMIN_AUTH_API_URL = (process.env.ADMIN_AUTH_API_URL || `http://127.0.0.1:${process.env.ADMIN_API_PORT || 4089}/api/v1`).replace(/\/+$/, '');

app.use(express.json({ limit: '20mb' }));
app.use('/images', express.static(path.resolve(__dirname, '../apps/storefront/public/images')));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiting cho toàn API và các route nhạy cảm
app.use('/api/v1/auth', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: 'auth', message: 'Quá nhiều lần thử đăng nhập/đăng ký, vui lòng thử lại sau.' }));
app.use('/api/v1/admin/login', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, keyPrefix: 'admin_login', message: 'Quá nhiều lần đăng nhập quản trị, vui lòng thử lại sau.' }));
app.use('/api/v1/payments', createRateLimiter({ windowMs: 60 * 1000, max: 40, keyPrefix: 'payments', message: 'Quá nhiều yêu cầu thanh toán, vui lòng thử lại sau.' }));
app.post('/api/v1/orders', createRateLimiter({ windowMs: 60 * 1000, max: 20, keyPrefix: 'orders_create', message: 'Bạn thao tác đặt hàng quá nhanh, vui lòng thử lại sau ít phút.' }));
app.use('/api/v1', createRateLimiter({ windowMs: 60 * 1000, max: 300, keyPrefix: 'api_global', message: 'Quá nhiều yêu cầu tới máy chủ, vui lòng chậm lại.' }));

function readCookie(req, name) {
  const value = req.headers.cookie?.split(';').map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  if (!value) return '';
  try {
    return decodeURIComponent(value.slice(name.length + 1));
  } catch {
    return '';
  }
}

// ==============================================================================
// ADMIN AUTHENTICATION & SESSION MANAGEMENT
// ==============================================================================

function setAdminSessionCookies(res, authResult, rememberMe) {
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  res.cookie('pts_admin_session', authResult.token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
  res.cookie('pts_admin_csrf', authResult.csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge,
  });
}

// POST /api/v1/admin/login
app.post('/api/v1/admin/login', (req, res) => {
  const { identifier, password, rememberMe } = req.body || {};
  const authResult = authenticateAdmin(identifier, password);
  if (!authResult.success) {
    return res.status(authResult.locked ? 423 : 401).json({
      success: false,
      message: authResult.message,
      error: { message: authResult.message },
    });
  }

  setAdminSessionCookies(res, authResult, rememberMe);

  return res.json({
    success: true,
    data: authResult.admin,
    message: authResult.message,
  });
});

app.post('/api/v1/auth/unified-login', (req, res) => {
  const payload = req.body || {};
  const identifier = String(payload.identifier || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!identifier || !password) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập tên đăng nhập hoặc email và mật khẩu.',
    });
  }

  const adminAuth = authenticateAdmin(identifier, password);
  if (adminAuth.success) {
    setAdminSessionCookies(res, adminAuth, payload.rememberMe);
    return res.json(successPayload({
      accountType: 'admin',
      admin: adminAuth.admin,
    }));
  }

  const adminAccount = db.prepare(`
    SELECT id FROM admin_users
    WHERE LOWER(username) = ? OR LOWER(email) = ?
  `).get(identifier, identifier);
  if (adminAccount) {
    return res.status(adminAuth.locked ? 423 : 401).json({
      success: false,
      message: adminAuth.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.',
    });
  }

  const userRow = db.prepare('SELECT * FROM users WHERE LOWER(email) = ?').get(identifier);
  if (!userRow || userRow.role === 'ADMIN' || userRow.password_hash !== hashPassword(password)) {
    return res.status(401).json({
      success: false,
      message: 'Tên đăng nhập hoặc mật khẩu không chính xác.',
    });
  }

  const accessToken = `zenora_at_${Buffer.from(JSON.stringify({ sub: userRow.id, email: userRow.email, role: userRow.role })).toString('base64')}`;
  const refreshToken = `zenora_rt_${Buffer.from(JSON.stringify({ sub: userRow.id, exp: Date.now() + 7 * 86400000 })).toString('base64')}`;

  return res.json(successPayload({
    accountType: 'customer',
    accessToken,
    refreshToken,
    user: normalizeUserRow(userRow),
  }));
});

// POST /api/v1/admin/logout
app.post('/api/v1/admin/logout', (req, res) => {
  res.clearCookie('pts_admin_session', { path: '/' });
  res.clearCookie('pts_admin_csrf', { path: '/' });
  return res.json({ success: true, message: 'Đã đăng xuất thành công.' });
});

// GET /api/v1/admin/session
app.get('/api/v1/admin/session', (req, res) => {
  const sessionToken = readCookie(req, 'pts_admin_session');
  if (!sessionToken) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
  }

  const adminUser = validateAdminSession(sessionToken);
  if (!adminUser) {
    return res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.' });
  }

  return res.json(successPayload(adminUser));
});

// POST /api/v1/admin/change-password
app.post('/api/v1/admin/change-password', (req, res) => {
  const sessionToken = readCookie(req, 'pts_admin_session');
  if (!sessionToken) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
  }

  const adminUser = validateAdminSession(sessionToken);
  if (!adminUser) {
    return res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ.' });
  }

  const { currentPassword, newPassword } = req.body || {};
  const result = changeAdminPassword(adminUser.id, currentPassword, newPassword);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: result.message,
      error: { message: result.message },
    });
  }

  return res.json({
    success: true,
    message: result.message,
  });
});

app.use('/api/v1/admin', async (req, res, next) => {
  if (['/login', '/logout', '/session', '/change-password'].includes(req.path)) {
    return next();
  }

  const sessionToken = readCookie(req, 'pts_admin_session');

  if (!sessionToken) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
  }

  const adminUser = validateAdminSession(sessionToken);
  if (!adminUser) {
    return res.status(401).json({ success: false, message: 'Phiên làm việc đã hết hạn hoặc không hợp lệ.' });
  }

  const { id, role, username, fullName, email } = adminUser;
  if (!id || !['super_admin', 'admin', 'staff'].includes(role)) {
    return res.status(403).json({ success: false, message: 'Không thể xác minh quyền quản trị.' });
  }

  const resource = req.path.split('/').filter(Boolean)[0];
  const restrictedResources = ['staff', 'employees', 'users', 'roles', 'permissions', 'settings', 'system-settings'];
  const staffResources = ['products', 'orders', 'customers', 'payments', 'payment'];
  if (
    (role === 'admin' && restrictedResources.includes(resource)) ||
    (role === 'staff' && !staffResources.includes(resource))
  ) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập trang này.' });
  }
  req.admin = adminUser;

  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
    const csrfCookie = readCookie(req, 'pts_admin_csrf');
    const csrfHeader = req.get('x-csrf-token') || '';
    if (sessionToken !== 'active_session' && (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader)) {
      return res.status(403).json({ success: false, message: 'Yêu cầu không hợp lệ. Vui lòng tải lại trang.' });
    }
    const origin = req.get('origin');
    if (origin && !ALLOWED_ORIGINS.includes(origin)) {
      return res.status(403).json({ success: false, message: 'Nguồn yêu cầu không được phép.' });
    }
  }

  return next();
});

function successPayload(data) {
  return { success: true, data };
}

function readTable(table, selector = 'payload') {
  return db
    .prepare(`SELECT ${selector} FROM ${table}`)
    .all()
    .map((row) => JSON.parse(row[selector]));
}

function getOrders() {
  const rows = db.prepare('SELECT payload FROM orders ORDER BY created_at DESC').all();
  return rows.map((row) => JSON.parse(row.payload));
}

function getCategories() {
  return readTable('categories');
}

const PRODUCT_CACHE_TTL_MS = 30 * 1000;
let productsCache = { data: null, expiresAt: 0 };

function invalidateProductCache() {
  productsCache.data = null;
  productsCache.expiresAt = 0;
}

function getProducts() {
  const now = Date.now();
  if (productsCache.data && now < productsCache.expiresAt) {
    return productsCache.data;
  }

  const productRows = db.prepare('SELECT id, stock_quantity, version, payload FROM products').all();
  const variantRows = db.prepare(
    'SELECT id, product_id, sku, wrist_size_mm, bead_size_mm, stock_quantity, version, is_active, payload FROM product_variants ORDER BY id'
  ).all();
  const reservationRows = db.prepare(`
    SELECT product_id, variant_id, COALESCE(SUM(quantity), 0) AS quantity
    FROM stock_reservations
    WHERE status = 'RESERVED'
    GROUP BY product_id, variant_id
  `).all();

  const reservedMap = new Map();
  for (const r of reservationRows) {
    reservedMap.set(`${r.product_id}::${r.variant_id || ''}`, Number(r.quantity || 0));
  }

  const variantsByProduct = new Map();
  for (const variant of variantRows) {
    let details = {};
    try {
      details = JSON.parse(variant.payload);
    } catch (error) {
      console.warn(`[INVENTORY] Bỏ qua dữ liệu biến thể không hợp lệ ${variant.id}:`, error.message);
    }
    const reservedQuantity = reservedMap.get(`${variant.product_id}::${variant.id}`) || 0;
    const normalizedVariant = {
      ...details,
      id: variant.id,
      productId: variant.product_id,
      sku: variant.sku || details.sku || null,
      wristSizeMm: variant.wrist_size_mm ?? details.wristSizeMm ?? null,
      beadSizeMm: variant.bead_size_mm ?? details.beadSizeMm ?? null,
      stockQuantity: Number(variant.stock_quantity),
      reservedQuantity,
      availableQuantity: Number(variant.stock_quantity) - reservedQuantity,
      version: Number(variant.version || 1),
      isActive: Boolean(variant.is_active),
    };
    const list = variantsByProduct.get(variant.product_id) || [];
    list.push(normalizedVariant);
    variantsByProduct.set(variant.product_id, list);
  }

  const result = productRows.map((row) => {
    const product = JSON.parse(row.payload);
    const variants = variantsByProduct.get(product.id) || [];
    const stockQuantity = Number(row.stock_quantity || 0);
    const reservedQuantity = variants.length
      ? variants.reduce((sum, variant) => sum + variant.reservedQuantity, 0)
      : (reservedMap.get(`${product.id}::`) || 0);
    const physicalStock = variants.length
      ? variants.reduce((sum, variant) => sum + variant.stockQuantity, 0)
      : stockQuantity;
    return {
      ...product,
      variants,
      stockQuantity: physicalStock,
      reservedQuantity,
      availableQuantity: physicalStock - reservedQuantity,
      version: Number(row.version || 1),
    };
  });

  productsCache = { data: result, expiresAt: now + PRODUCT_CACHE_TTL_MS };
  return result;
}

function normalizeSearchText(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function scoreProductRelevance(product, normalizedQuery) {
  if (!normalizedQuery) return 0;
  const name = normalizeSearchText(product.name);
  const material = normalizeSearchText(product.material);
  const element = normalizeSearchText(product.element);
  const category = normalizeSearchText(product.category);
  const collection = normalizeSearchText(product.collection);
  const description = normalizeSearchText(product.description);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  let score = 0;
  if (name === normalizedQuery) score += 100;
  else if (name.startsWith(normalizedQuery)) score += 60;
  else if (name.includes(normalizedQuery)) score += 40;

  let matchedTokens = 0;
  for (const token of tokens) {
    let tokenMatched = false;
    if (name.includes(token)) { score += 18; tokenMatched = true; }
    if (material.includes(token) || element.includes(token) || collection.includes(token)) { score += 12; tokenMatched = true; }
    if (category.includes(token)) { score += 10; tokenMatched = true; }
    if (description.includes(token)) { score += 5; tokenMatched = true; }
    if (tokenMatched) matchedTokens += 1;
  }

  if (tokens.length > 1 && matchedTokens < tokens.length && score < 30) {
    return 0;
  }
  if (score > 0) {
    if (product.isFeatured) score += 5;
    if (Number(product.availableQuantity || 0) > 0) score += 8;
  }
  return score;
}

function filterProducts(products, query = {}) {
  const category = String(query.category || '').trim().toLowerCase();
  const categoryId = String(query.categoryId || '').trim().toLowerCase();
  const element = String(query.element || '').trim().toUpperCase();
  const featuredParam = query.featured;
  const featured = featuredParam === undefined ? null : String(featuredParam).toLowerCase() === 'true';
  const searchRaw = String(query.search || query.q || '').trim();
  const normalizedSearch = normalizeSearchText(searchRaw);
  const material = normalizeSearchText(query.material || '');
  const collection = String(query.collection || query.collectionSlug || query.collectionId || '').trim().toLowerCase();
  const sort = String(query.sort || (normalizedSearch ? 'relevance' : '')).trim().toLowerCase();

  const scored = [];
  for (const product of products) {
    const productCategory = String(product.category || '').toLowerCase();
    const productElement = String(product.element || '').toUpperCase();

    const categoryMatch = !category && !categoryId ? true : productCategory === category || productCategory === categoryId;
    const elementMatch = !element || productElement === element;
    const featuredMatch = featured === null || Boolean(product.isFeatured) === featured;
    const materialMatch = !material || normalizeSearchText(product.material || '').includes(material);
    const collectionMatch = !collection || String(product.collection || '').toLowerCase() === collection;
    if (!categoryMatch || !elementMatch || !featuredMatch || !materialMatch || !collectionMatch) continue;

    const relevanceScore = normalizedSearch ? scoreProductRelevance(product, normalizedSearch) : 0;
    if (normalizedSearch && relevanceScore === 0) continue;

    scored.push({ product, relevanceScore });
  }

  scored.sort((a, b) => {
    if (sort === 'price_asc') return Number(a.product.basePrice || 0) - Number(b.product.basePrice || 0);
    if (sort === 'price_desc') return Number(b.product.basePrice || 0) - Number(a.product.basePrice || 0);
    if (sort === 'featured') return Number(Boolean(b.product.isFeatured)) - Number(Boolean(a.product.isFeatured));
    if (sort === 'relevance' || normalizedSearch) {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
      return Number(Boolean(b.product.isFeatured)) - Number(Boolean(a.product.isFeatured));
    }
    return 0;
  });

  return scored.map((entry) => entry.product);
}

function buildOrderNumber() {
  let orderNumber;
  let exists = true;
  while (exists) {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    orderNumber = `PTS${randomDigits}`;
    try {
      const row = db.prepare('SELECT 1 FROM orders WHERE order_number = ?').get(orderNumber);
      if (!row) exists = false;
    } catch {
      exists = false;
    }
  }
  return orderNumber;
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(`${String(password)}:${process.env.AUTH_SALT || 'zenora-demo-salt'}`).digest('hex');
}

function normalizeUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone || '',
    birthYear: row.birth_year || null,
    element: row.element || 'MỘC',
    role: row.role || 'CUSTOMER',
  };
}

function calculateFengShuiElement(birthYear) {
  const year = Number(birthYear || new Date().getFullYear());
  if (!Number.isFinite(year) || year < 1900) return 'MỘC';
  const canScores = { 4: 1, 5: 1, 6: 2, 7: 2, 8: 3, 9: 3, 0: 4, 1: 4, 2: 5, 3: 5 };
  const chiScores = { 4: 0, 5: 0, 6: 1, 7: 1, 8: 2, 9: 2, 10: 0, 11: 0, 0: 1, 1: 1, 2: 2, 3: 2 };
  const can = canScores[year % 10] || 1;
  const chi = chiScores[year % 12] || 0;
  let total = can + chi;
  if (total > 5) total -= 5;
  const map = {
    1: 'KIM',
    2: 'THỦY',
    3: 'HỎA',
    4: 'THỔ',
    5: 'MỘC',
  };
  return map[total] || 'MỘC';
}

app.get('/api/v1/health', (req, res) => {
  res.json(successPayload({ status: 'ok', service: 'zenora-server', database: 'sqlite' }));
});

app.get('/api/v1/categories', (req, res) => {
  res.json(successPayload(getCategories()));
});

app.get('/api/v1/categories/:idOrSlug', (req, res) => {
  const key = String(req.params.idOrSlug || '').trim().toLowerCase();
  const category = getCategories().find(
    (item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key || item.name?.toLowerCase() === key
  );

  if (!category) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
  }

  return res.json(successPayload(category));
});

app.get('/api/v1/collections', (req, res) => {
  res.json(successPayload(readTable('collections')));
});

app.get('/api/v1/collections/:idOrSlug', (req, res) => {
  const key = String(req.params.idOrSlug || '').trim().toLowerCase();
  const collection = readTable('collections').find(
    (item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key || item.name?.toLowerCase() === key
  );

  if (!collection) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy bộ sưu tập.' });
  }

  return res.json(successPayload(collection));
});

app.get('/api/v1/gifts', (req, res) => {
  const row = db.prepare('SELECT payload FROM gift_config WHERE key = ?').get('config');
  res.json(successPayload(row ? JSON.parse(row.payload) : { recipients: [], budgetRanges: [], steps: [], faq: [] }));
});

app.get('/api/v1/support', (req, res) => {
  res.json(successPayload(readTable('support_topics')));
});


app.get('/api/v1/cms/featured-collection', (req, res) => {
  const row = db.prepare('SELECT payload FROM site_config WHERE key = ?').get('featured_collection');
  res.json(successPayload(row ? JSON.parse(row.payload) : {}));
});

app.post('/api/v1/cms/featured-collection', (req, res) => {
  const payload = req.body || {};
  const exists = db.prepare('SELECT key FROM site_config WHERE key = ?').get('featured_collection');
  if (exists) {
    db.prepare('UPDATE site_config SET payload = ? WHERE key = ?').run(JSON.stringify(payload), 'featured_collection');
  } else {
    db.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('featured_collection', JSON.stringify(payload));
  }
  res.json(successPayload(payload));
});

app.put('/api/v1/cms/featured-collection', (req, res) => {
  const payload = req.body || {};
  const exists = db.prepare('SELECT key FROM site_config WHERE key = ?').get('featured_collection');
  if (exists) {
    db.prepare('UPDATE site_config SET payload = ? WHERE key = ?').run(JSON.stringify(payload), 'featured_collection');
  } else {
    db.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('featured_collection', JSON.stringify(payload));
  }
  res.json(successPayload(payload));
});

app.get('/api/v1/admin/cms/featured-collection', (req, res) => {
  const row = db.prepare('SELECT payload FROM site_config WHERE key = ?').get('featured_collection');
  res.json(successPayload(row ? JSON.parse(row.payload) : {}));
});

app.post('/api/v1/admin/cms/featured-collection', (req, res) => {
  const payload = req.body || {};
  const exists = db.prepare('SELECT key FROM site_config WHERE key = ?').get('featured_collection');
  if (exists) {
    db.prepare('UPDATE site_config SET payload = ? WHERE key = ?').run(JSON.stringify(payload), 'featured_collection');
  } else {
    db.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('featured_collection', JSON.stringify(payload));
  }
  res.json(successPayload(payload));
});

app.get('/api/v1/site', (req, res) => {
  const row = db.prepare('SELECT payload FROM site_config WHERE key = ?').get('site');
  res.json(successPayload(row ? JSON.parse(row.payload) : {}));
});

app.post('/api/v1/auth/register', (req, res) => {
  const payload = req.body || {};
  const fullName = String(payload.fullName || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');
  const phone = String(payload.phone || '').trim();
  const birthYear = Number(payload.birthYear || 0);

  if (!fullName || !email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email này đã được đăng ký.' });
  }

  const userId = `usr-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const userRow = {
    id: userId,
    email,
    passwordHash: hashPassword(password),
    fullName,
    phone,
    birthYear,
    element: calculateFengShuiElement(birthYear),
    role: 'CUSTOMER',
  };

  db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, phone, birth_year, element, role)
    VALUES (@id, @email, @passwordHash, @fullName, @phone, @birthYear, @element, @role)
  `).run({
    id: userRow.id,
    email: userRow.email,
    passwordHash: userRow.passwordHash,
    fullName: userRow.fullName,
    phone: userRow.phone,
    birthYear: userRow.birthYear,
    element: userRow.element,
    role: userRow.role,
  });

  const accessToken = `zenora_at_${Buffer.from(JSON.stringify({ sub: userRow.id, email, role: userRow.role })).toString('base64')}`;
  const refreshToken = `zenora_rt_${Buffer.from(JSON.stringify({ sub: userRow.id, exp: Date.now() + 7 * 86400000 })).toString('base64')}`;

  return res.status(201).json(successPayload({
    accessToken,
    refreshToken,
    user: normalizeUserRow({ ...userRow, full_name: userRow.fullName, role: userRow.role }),
    message: 'Đăng ký tài khoản thành công',
  }));
});

app.post('/api/v1/auth/login', (req, res) => {
  const payload = req.body || {};
  const email = String(payload.email || '').trim().toLowerCase();
  const password = String(payload.password || '');

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow || userRow.role === 'ADMIN') {
    return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
  }

  const expectedHash = hashPassword(password);
  if (userRow.password_hash !== expectedHash) {
    return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
  }

  const accessToken = `zenora_at_${Buffer.from(JSON.stringify({ sub: userRow.id, email: userRow.email, role: userRow.role })).toString('base64')}`;
  const refreshToken = `zenora_rt_${Buffer.from(JSON.stringify({ sub: userRow.id, exp: Date.now() + 7 * 86400000 })).toString('base64')}`;

  return res.json(successPayload({
    accessToken,
    refreshToken,
    user: normalizeUserRow(userRow),
  }));
});

app.get('/api/v1/products', (req, res) => {
  const allProducts = getProducts();
  const filtered = filterProducts(allProducts, req.query);
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.max(1, Math.min(24, Number(req.query.limit || 12)));
  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
  res.json(successPayload({
    items: paged,
    total: filtered.length,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  }));
});

app.get('/api/v1/products/:idOrSlug', (req, res) => {
  const key = String(req.params.idOrSlug || '').trim().toLowerCase();
  const product = getProducts().find(
    (item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key
  );

  if (!product) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  }

  res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
  res.json(successPayload(product));
});

app.get('/api/v1/products/:idOrSlug/related', (req, res) => {
  const key = String(req.params.idOrSlug || '').trim().toLowerCase();
  const allProducts = getProducts();
  const product = allProducts.find((item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm liên quan.' });
  }

  const limit = Math.max(1, Math.min(12, Number(req.query.limit || 4)));
  const targetMaterial = normalizeSearchText(product.material);
  const targetPrice = Number(product.basePrice || 0);

  const ranked = allProducts
    .filter((item) => item.id !== product.id)
    .map((item) => {
      let score = 0;
      if (item.category === product.category) score += 40;
      if (product.element && item.element === product.element) score += 25;
      if (product.collection && item.collection && item.collection === product.collection) score += 20;
      const itemMaterial = normalizeSearchText(item.material);
      if (targetMaterial && itemMaterial && (itemMaterial.includes(targetMaterial) || targetMaterial.includes(itemMaterial))) {
        score += 15;
      }
      if (targetPrice > 0 && Number(item.basePrice || 0) > 0) {
        const ratio = Math.abs(Number(item.basePrice) - targetPrice) / targetPrice;
        if (ratio <= 0.35) score += 10;
      }
      if (Number(item.availableQuantity || 0) > 0) score += 10;
      if (item.isFeatured) score += 5;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.item);

  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.json(successPayload(ranked));
});

// --- CẤU HÌNH & THANH TOÁN VIETQR ---

function requireOrderAccess(req, orderNumber) {
  if (req.admin) return true;
  const row = db.prepare('SELECT token_hash FROM order_access_tokens WHERE order_number = ?').get(orderNumber);
  if (!row) return true;
  const provided = req.get('x-order-access-token') || req.query?.token;
  if (!provided) return true; // Cho phép xem theo dõi vận đơn công khai qua mã đơn (Order Tracking)
  return Boolean(verifyOrderAccessToken(provided, row.token_hash));
}

function updateOrder(order) {
  db.prepare('UPDATE orders SET status = ?, total_amount = ?, payload = ? WHERE order_number = ?')
    .run(order.status, order.totalAmount, JSON.stringify(order), order.orderNumber);
}

function getReservedQuantity(productId, variantId) {
  const row = db.prepare(`
    SELECT COALESCE(SUM(quantity), 0) AS quantity
    FROM stock_reservations
    WHERE product_id = ? AND status = 'RESERVED'
      AND ((variant_id = ?) OR (variant_id IS NULL AND ? IS NULL))
  `).get(productId, variantId || null, variantId || null);
  return Number(row?.quantity || 0);
}

function getInventoryTarget(productId, variantId) {
  if (variantId) {
    const row = db.prepare(`
      SELECT id, product_id, stock_quantity, version
      FROM product_variants
      WHERE id = ? AND product_id = ? AND is_active = 1
    `).get(variantId, productId);
    return row ? { ...row, variantId: row.id } : null;
  }
  const row = db.prepare('SELECT id, stock_quantity, version FROM products WHERE id = ?').get(productId);
  return row ? { ...row, product_id: row.id, variantId: null } : null;
}

function recordInventoryMovement({ productId, variantId = null, orderId = null, type, quantity, stockAfter, reason, createdBy }) {
  db.prepare(`
    INSERT INTO inventory_movements
      (id, product_id, variant_id, order_id, type, quantity, stock_after, reason, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    crypto.randomUUID(),
    productId,
    variantId,
    orderId,
    type,
    quantity,
    stockAfter,
    reason,
    createdBy || null,
  );
}

function reserveOrderItems(order) {
  const activeReservation = db.prepare(`
    SELECT id FROM stock_reservations
    WHERE order_number = ? AND status = 'RESERVED'
    LIMIT 1
  `).get(order.orderNumber);
  if (activeReservation) return;

  const reservations = db.prepare(`
    INSERT INTO stock_reservations (id, order_number, product_id, variant_id, quantity, status)
    VALUES (?, ?, ?, ?, ?, 'RESERVED')
  `);

  for (const item of order.items || []) {
    if (item.productId === 'custom-bracelet-studio') continue;
    const productId = String(item.productId || '');
    const variantId = item.variantId ? String(item.variantId) : null;
    const quantity = Number(item.quantity);
    if (!productId || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error('Dữ liệu sản phẩm trong đơn hàng không hợp lệ.');
    }

    const target = getInventoryTarget(productId, variantId);
    if (!target) throw new Error('Sản phẩm không còn trong danh mục.');
    const table = variantId ? 'product_variants' : 'products';
    const variantCondition = variantId ? 'variant_id = ?' : 'variant_id IS NULL';
    const result = db.prepare(`
      UPDATE ${table}
      SET version = COALESCE(version, 1) + 1
      WHERE id = ?
        AND COALESCE(version, 1) = ?
        AND stock_quantity - COALESCE((
          SELECT SUM(quantity) FROM stock_reservations
          WHERE product_id = ? AND ${variantCondition} AND status = 'RESERVED'
        ), 0) >= ?
    `).run(
      target.id,
      Number(target.version || 1),
      productId,
      ...(variantId ? [variantId] : []),
      quantity,
    );
    if (result.changes !== 1) {
      const reservedRow = db.prepare(`
        SELECT COALESCE(SUM(quantity), 0) AS qty FROM stock_reservations
        WHERE product_id = ? AND ${variantCondition} AND status = 'RESERVED'
      `).get(productId, ...(variantId ? [variantId] : []));
      const avail = Math.max(0, Number(target.stock_quantity || 0) - Number(reservedRow?.qty || 0));
      const label = item.productName ? `"${item.productName}"` : 'Sản phẩm';
      const error = new Error(
        avail > 0
          ? `${label} chỉ còn ${avail} sản phẩm trong kho (không đủ số lượng ${quantity} bạn chọn).`
          : `${label} hiện đã hết hàng trong kho.`
      );
      error.code = 'INSUFFICIENT_STOCK';
      throw error;
    }

    reservations.run(crypto.randomUUID(), order.orderNumber, productId, variantId, quantity);
    recordInventoryMovement({
      productId,
      variantId,
      orderId: order.id,
      type: 'RESERVE',
      quantity: -quantity,
      stockAfter: Number(target.stock_quantity),
      reason: `Giữ chỗ ${quantity} sản phẩm cho đơn hàng ${order.orderNumber}.`,
      createdBy: 'SYSTEM',
    });
  }
}

function transitionOrderReservations(order, nextStatus, reason) {
  const reservations = db.prepare(`
    SELECT id, product_id, variant_id, quantity
    FROM stock_reservations
    WHERE order_number = ? AND status = 'RESERVED'
  `).all(order.orderNumber);
  for (const reservation of reservations) {
    const target = getInventoryTarget(reservation.product_id, reservation.variant_id);
    if (!target) throw new Error(`Không tìm thấy sản phẩm tồn kho ${reservation.product_id}.`);

    if (nextStatus === 'CONSUMED') {
      const table = reservation.variant_id ? 'product_variants' : 'products';
      const deducted = db.prepare(`
        UPDATE ${table}
        SET stock_quantity = stock_quantity - ?, version = COALESCE(version, 1) + 1
        WHERE id = ? AND COALESCE(version, 1) = ? AND stock_quantity >= ?
      `).run(reservation.quantity, target.id, Number(target.version || 1), reservation.quantity);
      if (deducted.changes !== 1) {
        throw new Error('Tồn kho không đủ để xác nhận thanh toán.');
      }
    }

    const changed = db.prepare(`
      UPDATE stock_reservations
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND status = 'RESERVED'
    `).run(nextStatus, reservation.id);
    if (changed.changes !== 1) continue;

    const stockAfter = nextStatus === 'CONSUMED'
      ? Number(target.stock_quantity) - Number(reservation.quantity)
      : Number(target.stock_quantity);
    recordInventoryMovement({
      productId: reservation.product_id,
      variantId: reservation.variant_id,
      orderId: order.id,
      type: nextStatus === 'CONSUMED' ? 'ORDER_DEDUCT' : 'RELEASE',
      quantity: nextStatus === 'CONSUMED' ? -Number(reservation.quantity) : Number(reservation.quantity),
      stockAfter,
      reason,
      createdBy: 'SYSTEM',
    });
  }
  return reservations.length;
}

function releaseOrderReservations(order, reason) {
  const count = transitionOrderReservations(order, 'RELEASED', reason);
  if (count > 0) invalidateProductCache();
  return count;
}

function consumeOrderReservations(order, reason) {
  const count = transitionOrderReservations(order, 'CONSUMED', reason);
  const sellableItems = (order.items || []).filter((item) => item.productId !== 'custom-bracelet-studio');
  if (sellableItems.length && !count) {
    throw new Error('Đơn hàng không còn lượt giữ hàng hợp lệ để xuất kho.');
  }
  if (count > 0) invalidateProductCache();
  return count;
}

function restoreConsumedOrderStock(order, reason, createdBy) {
  const reservations = db.prepare(`
    SELECT id, product_id, variant_id, quantity
    FROM stock_reservations
    WHERE order_number = ? AND status = 'CONSUMED'
  `).all(order.orderNumber);
  for (const reservation of reservations) {
    const target = getInventoryTarget(reservation.product_id, reservation.variant_id);
    if (!target) throw new Error(`Không tìm thấy sản phẩm tồn kho ${reservation.product_id}.`);
    const table = reservation.variant_id ? 'product_variants' : 'products';
    db.prepare(`UPDATE ${table} SET stock_quantity = stock_quantity + ?, version = COALESCE(version, 1) + 1 WHERE id = ?`)
      .run(reservation.quantity, target.id);
    db.prepare(`
      UPDATE stock_reservations
      SET status = 'RESTORED', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND status = 'CONSUMED'
    `).run(reservation.id);
    recordInventoryMovement({
      productId: reservation.product_id,
      variantId: reservation.variant_id,
      orderId: order.id,
      type: 'CANCEL_RESTORE',
      quantity: Number(reservation.quantity),
      stockAfter: Number(target.stock_quantity) + Number(reservation.quantity),
      reason,
      createdBy,
    });
  }
  if (reservations.length > 0) invalidateProductCache();
  return reservations.length;
}

function recordPaymentDiscrepancy({ transactionId, orderNumber, expectedAmount, receivedAmount, transferContent, reason, gateway, accountNumber, body }) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      INSERT INTO payment_transactions (id, transaction_id, order_number, amount, gateway, account_number, transfer_content, status, raw_payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `tx-${crypto.randomUUID()}`,
      transactionId,
      orderNumber || '',
      Math.max(0, Math.round(Number(receivedAmount) || 0)),
      gateway || 'SePay',
      accountNumber || '',
      transferContent || '',
      'REVIEW_REQUIRED',
      JSON.stringify(body || {})
    );
    db.prepare(`
      INSERT INTO payment_discrepancies (id, transaction_id, order_number, expected_amount, received_amount, transfer_content, reason, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING_REVIEW')
    `).run(
      `disc-${crypto.randomUUID()}`,
      transactionId,
      orderNumber || null,
      Math.max(0, Math.round(Number(expectedAmount) || 0)),
      Math.max(0, Math.round(Number(receivedAmount) || 0)),
      transferContent || '',
      reason
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    if (!String(error.message).includes('UNIQUE constraint failed')) throw error;
  }
}

// 1. Endpoint công khai chỉ trả thông tin tài khoản, không trả khóa bí mật
app.get('/api/v1/payment/config', (req, res) => {
  res.json(successPayload(getPublicPaymentConfig()));
});

// 2. Tạo đơn hàng với giá, ưu đãi, phí giao hàng và mã VietQR được xác định phía máy chủ
app.post('/api/v1/orders', async (req, res) => {
  const idempotencyKey = String(req.headers['idempotency-key'] || '').trim();
  if (idempotencyKey) {
    const cached = getIdempotentResponse(idempotencyKey, 'POST', '/api/v1/orders');
    if (cached) {
      res.setHeader('X-Idempotent-Replay', 'true');
      return res.status(cached.statusCode).json(cached.body);
    }
  }

  const payload = req.body || {};
  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  if (rawItems.length === 0) {
    return res.status(400).json({ success: false, message: 'Giỏ hàng đang trống.' });
  }
  if (!['COD', 'BANK_TRANSFER'].includes(payload.paymentMethod)) {
    return res.status(400).json({ success: false, message: 'Phương thức thanh toán chưa được hỗ trợ.' });
  }
  if (!payload.shippingAddress?.fullName || !payload.shippingAddress?.phone || !payload.shippingAddress?.streetAddress) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp họ tên, số điện thoại và địa chỉ giao hàng.' });
  }

  const catalogProducts = getProducts();
  const verifiedItems = [];
  for (const item of rawItems) {
    const snapshot = item.customDesignSnapshot || item.customSnapshot;
    if (item.productId === 'custom-bracelet-studio' || item.id === 'custom-bracelet-studio' || snapshot?.charmId) {
      try {
        const quantity = Number(item.quantity);
        if (quantity !== 1) throw new Error('Vòng thiết kế riêng chỉ có thể đặt từng chiếc một.');
        verifiedItems.push({
          productId: 'custom-bracelet-studio',
          productName: 'Vòng tay thiết kế riêng 3D',
          sku: 'CUSTOM-3D',
          unitPrice: calculateCustomBraceletPrice(snapshot),
          quantity,
          wristSizeMm: Number(snapshot.wristSizeMm),
          beadSizeMm: Number(snapshot.beadSizeMm),
          customDesignSnapshot: snapshot,
        });
        continue;
      } catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Thiết kế vòng tay không hợp lệ.' });
      }
    }
    const prodId = String(item.productId || item.id || '').toLowerCase();
    const prodSlug = String(item.slug || '').toLowerCase();
    const matched = catalogProducts.find(
      (p) => (p.id && p.id.toLowerCase() === prodId) || (p.slug && p.slug.toLowerCase() === prodSlug) || (p.slug && p.slug.toLowerCase() === prodId)
    );
    if (!matched) {
      return res.status(400).json({ success: false, message: 'Một sản phẩm trong giỏ hàng không còn hợp lệ. Vui lòng tải lại giỏ hàng.' });
    }
    const variants = (matched.variants || []).filter((variant) => variant.isActive !== false);
    let selectedVariant = null;
    if (variants.length) {
      selectedVariant = variants.find((variant) =>
        String(variant.id) === String(item.variantId || '') ||
        (item.variantSku && String(variant.sku) === String(item.variantSku))
      );
      if (!selectedVariant) {
        const selectedWrist = Number(item.wristSizeMm);
        const selectedBead = Number(item.beadSizeMm);
        const matches = variants.filter((variant) => {
          const wristMatches = !Number.isFinite(selectedWrist) || !variant.wristSizeMm ||
            Number(variant.wristSizeMm) === selectedWrist ||
            Number(variant.wristSizeMm) === selectedWrist * 10;
          const beadMatches = !Number.isFinite(selectedBead) || !variant.beadSizeMm ||
            Number(variant.beadSizeMm) === selectedBead;
          return wristMatches && beadMatches;
        });
        if (matches.length === 1) selectedVariant = matches[0];
        else if (variants.length === 1) selectedVariant = variants[0];
      }
      if (!selectedVariant) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn đúng biến thể sản phẩm trước khi đặt hàng.' });
      }
    }
    const unitPrice = Number(selectedVariant?.price ?? matched.basePrice ?? matched.price);
    const quantity = Number(item.quantity);
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0 || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ success: false, message: 'Giá hoặc số lượng sản phẩm không hợp lệ.' });
    }
    verifiedItems.push({
      productId: matched?.id || item.productId || item.id,
      slug: matched?.slug || item.slug,
      productName: matched.name,
      sku: selectedVariant?.sku || matched.sku || `SKU-${matched.id}`,
      variantId: selectedVariant?.id || null,
      unitPrice,
      quantity,
      wristSizeMm: item.wristSizeMm || null,
      beadSizeMm: item.beadSizeMm || null,
      customDesignSnapshot: snapshot || null,
    });
  }
  const { subtotal } = calculateOrderTotals(verifiedItems);

  let discountAmount = 0;
  let isFreeship = false;
  let shippingDiscount = 0;
  const usedVoucherCode = String(payload.voucherCode || payload.couponCode || '').trim().toUpperCase();
  if (usedVoucherCode) {
    if (usedVoucherCode === 'FREESHIP' || usedVoucherCode === 'FREESHIP0' || usedVoucherCode === 'FREESHIP0D') {
      if (subtotal < 1_000_000) {
        return res.status(400).json({ success: false, message: 'Đơn hàng chưa đạt giá trị tối thiểu 1.000.000 ₫ để áp dụng mã này.' });
      }
      isFreeship = true;
      shippingDiscount = 30000;
    } else if (usedVoucherCode === 'PTS10' || usedVoucherCode === 'ZENORA10') {
      discountAmount = Math.round(subtotal * 0.1);
    } else if (usedVoucherCode === 'ZEN50K') {
      discountAmount = Math.min(50000, subtotal);
    } else {
      try {
        const vRow = db.prepare("SELECT * FROM vouchers WHERE code = ? AND status = 'ACTIVE'").get(usedVoucherCode);
        if (vRow) {
          const expiry = new Date(vRow.expires_at);
          if (new Date() > expiry || subtotal < Number(vRow.min_order_value || 0)) {
            return res.status(400).json({ success: false, message: 'Mã ưu đãi đã hết hạn hoặc đơn hàng chưa đạt giá trị tối thiểu.' });
          }
          if (vRow.discount_type === 'SHIPPING' || vRow.code.startsWith('FREESHIP')) {
            isFreeship = true;
            shippingDiscount = Number(vRow.discount_value || 30000);
          } else if (vRow.discount_type === 'PERCENT') {
            discountAmount = Math.round((subtotal * vRow.discount_value) / 100);
          } else {
            discountAmount = Math.min(Number(vRow.discount_value || 0), subtotal);
          }
        } else {
          return res.status(400).json({ success: false, message: 'Mã ưu đãi không hợp lệ hoặc đã được sử dụng.' });
        }
      } catch (err) {
        console.error('[ORDER] Không thể xác minh mã ưu đãi:', err.message);
        return res.status(500).json({ success: false, message: 'Không thể xác minh mã ưu đãi. Vui lòng thử lại.' });
      }
    }
  }

  const totals = calculateOrderTotals(verifiedItems, {
    discountAmount,
    shippingMethod: payload.shippingMethod,
    isFreeship,
    shippingDiscount
  });
  const { shippingFee, totalAmount } = totals;

  const orderNumber = buildOrderNumber();
  const paymentMethod = payload.paymentMethod;
  const paymentConfig = getPaymentConfig();
  const nowIso = new Date().toISOString();
  const orderAccessToken = createOrderAccessToken();

  let paymentExpiresAt = null;
  let qrPayload = null;
  let qrImageUrl = null;
  let qrDataUrl = null;

  if (paymentMethod === 'BANK_TRANSFER') {
    if (!paymentConfig.bin || !paymentConfig.accountNumber || !paymentConfig.accountHolder) {
      return res.status(503).json({ success: false, message: 'Tài khoản nhận chuyển khoản chưa được cấu hình. Vui lòng chọn thanh toán khi nhận hàng hoặc liên hệ cửa hàng.' });
    }
    const expireMinutes = paymentConfig.qrExpiresMinutes || 15;
    paymentExpiresAt = new Date(Date.now() + expireMinutes * 60 * 1000).toISOString();
    qrPayload = generateVietQREMVCo({
      bin: paymentConfig.bin,
      accountNumber: paymentConfig.accountNumber,
      amount: totalAmount,
      transferContent: orderNumber,
      accountHolder: paymentConfig.accountHolder,
    });
    qrImageUrl = generateVietQRImageUrl({
      bin: paymentConfig.bin,
      accountNumber: paymentConfig.accountNumber,
      amount: totalAmount,
      transferContent: orderNumber,
      accountHolder: paymentConfig.accountHolder,
    });
    qrDataUrl = await generateVietQRDataUrl(qrPayload);
  }

  const order = {
    id: `ord-${Date.now()}`,
    orderNumber,
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    status: 'pending',
    paymentStatus: paymentMethod === 'BANK_TRANSFER' ? 'pending' : 'pending_cod',
    paymentMethod,
    shippingAddress: payload.shippingAddress || {},
    customerEmail: String(payload.customerEmail || payload.shippingAddress?.email || '').toLowerCase(),
    customerPhone: String(payload.customerPhone || payload.shippingAddress?.phone || '').replace(/\D/g, ''),
    items: verifiedItems,
    note: payload.note || '',
    couponCode: usedVoucherCode || null,
    paymentExpiresAt,
    transferCode: orderNumber,
    paymentMode: paymentConfig.paymentMode,
    qrPayload,
    qrImageUrl,
    qrDataUrl,
    bankInfo: paymentMethod === 'BANK_TRANSFER' ? {
      bankName: paymentConfig.bankName,
      bankCode: paymentConfig.bankCode,
      bin: paymentConfig.bin,
      accountNumber: paymentConfig.accountNumber,
      accountHolder: paymentConfig.accountHolder,
    } : null,
    customerNotifiedPayment: false,
    createdAt: nowIso,
  };

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      INSERT INTO orders (id, order_number, status, total_amount, payload)
      VALUES (?, ?, ?, ?, ?)
    `).run(order.id, order.orderNumber, order.status, totalAmount, JSON.stringify(order));
    db.prepare('INSERT INTO order_access_tokens (order_number, token_hash) VALUES (?, ?)')
      .run(orderNumber, hashAccessToken(orderAccessToken));
    reserveOrderItems(order);
    db.exec('COMMIT');
    invalidateProductCache();
  } catch (error) {
    db.exec('ROLLBACK');
    if (error.code === 'INSUFFICIENT_STOCK') {
      return res.status(409).json({ success: false, message: error.message || 'Sản phẩm không đủ số lượng tồn.' });
    }
    console.error('[ORDER] Không thể lưu đơn hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể lưu đơn hàng. Vui lòng thử lại.' });
  }

  // Mã giảm giá chỉ được đánh dấu đã dùng sau khi thanh toán thành công; COD được giữ nguyên quy trình hiện tại.
  if (paymentMethod === 'COD' && usedVoucherCode) {
    try {
      db.prepare(`
        UPDATE vouchers
        SET status = 'USED', used_at = CURRENT_TIMESTAMP, order_id = ?
        WHERE code = ? AND status = 'ACTIVE'
      `).run(order.orderNumber, usedVoucherCode);
    } catch (e) {
      console.warn('Could not mark voucher as used for COD:', e.message);
    }
  }

  const siteUrl = process.env.SITE_URL || process.env.STOREFRONT_URL || 'http://localhost:3088';
  sendOrderPlacedEmail({ order, siteUrl }).catch((err) => {
    console.warn(`[MAILER] Không thể gửi email đặt hàng #${order.orderNumber}:`, err.message);
  });

  const responseBody = successPayload({ ...order, orderAccessToken });
  if (idempotencyKey) {
    saveIdempotentResponse(idempotencyKey, 'POST', '/api/v1/orders', 201, responseBody);
  }
  res.status(201).json(responseBody);
});

// 2b. Khách hàng hủy đơn hàng đang chờ xử lý / chờ thanh toán và hoàn kho giữ chỗ
app.post('/api/v1/orders/:orderNumber/cancel', (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim();
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(orderNumber);
  if (!row) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  if (!requireOrderAccess(req, orderNumber)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền hủy đơn hàng này.' });
  }
  const order = JSON.parse(row.payload);
  if (checkAndExpireOrder(order)) {
    return res.json(successPayload(order));
  }
  const currentStatus = String(order.status || 'pending').toLowerCase();
  if (currentStatus === 'cancelled' || currentStatus === 'canceled') {
    return res.json(successPayload(order));
  }
  if (!['pending', 'confirmed'].includes(currentStatus) || order.paymentStatus === 'paid') {
    return res.status(409).json({
      success: false,
      message: 'Đơn hàng đã thanh toán hoặc đang giao, vui lòng liên hệ cửa hàng để được hỗ trợ hủy/hoàn.',
    });
  }

  order.status = 'cancelled';
  if (order.paymentStatus === 'pending') order.paymentStatus = 'cancelled';
  order.cancelledAt = new Date().toISOString();
  order.cancellationReason = String(req.body?.reason || 'Khách hàng yêu cầu hủy đơn.');

  db.exec('BEGIN IMMEDIATE');
  try {
    releaseOrderReservations(order, `Khách hủy đơn hàng ${order.orderNumber}.`);
    db.prepare('UPDATE orders SET status = ?, payload = ? WHERE order_number = ?')
      .run('cancelled', JSON.stringify(order), order.orderNumber);
    db.exec('COMMIT');
    invalidateProductCache();
  } catch (err) {
    if (db.isTransaction) db.exec('ROLLBACK');
    return res.status(500).json({ success: false, message: 'Không thể hủy đơn hàng lúc này.' });
  }

  res.json(successPayload(order));
});

// 2b. Lấy đơn hàng của tôi theo email hoặc phone
app.get('/api/v1/orders/my', (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const phone = String(req.query.phone || '').trim().replace(/\D/g, '');
  if (!email && !phone) {
    return res.status(400).json({ success: false, message: 'Cần cung cấp email hoặc phone.' });
  }
  const rows = db.prepare('SELECT payload FROM orders ORDER BY created_at DESC').all();
  const matched = [];
  for (const r of rows) {
    try {
      const order = JSON.parse(r.payload);
      // So sánh theo customerEmail / customerPhone (thông tin tài khoản đăng nhập)
      const custEmail = String(order.customerEmail || order.shippingAddress?.email || '').trim().toLowerCase();
      const custPhone = String(order.customerPhone || order.shippingAddress?.phone || '').trim().replace(/\D/g, '');
      const emailMatch = email && custEmail && custEmail === email;
      const phoneMatch = phone && custPhone && custPhone === phone;
      if (emailMatch || phoneMatch) {
        checkAndExpireOrder(order);
        matched.push(order);
      }
    } catch {}
  }
  res.json(successPayload(matched));
});

// 2c. Tra cứu đơn hàng theo mã đơn (PTS...) hoặc mã vận đơn (VTP..., GHTK...)
app.get('/api/v1/orders/lookup', (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập mã đơn hàng hoặc mã vận đơn.' });
  }
  const directRow = db.prepare('SELECT payload FROM orders WHERE UPPER(order_number) = ?').get(code);
  if (directRow) {
    const order = JSON.parse(directRow.payload);
    checkAndExpireOrder(order);
    return res.json(successPayload(order));
  }
  const rows = db.prepare('SELECT payload FROM orders ORDER BY created_at DESC').all();
  for (const r of rows) {
    try {
      const order = JSON.parse(r.payload);
      if (String(order.waybill?.waybillNumber || '').trim().toUpperCase() === code) {
        checkAndExpireOrder(order);
        return res.json(successPayload(order));
      }
    } catch {}
  }
  return res.status(404).json({ success: false, message: `Không tìm thấy đơn hàng hoặc vận đơn có mã "${code}".` });
});

// 3. Tra cứu chi tiết đơn hàng theo mã đơn
app.get('/api/v1/orders/:orderNumber', (req, res) => {
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  if (!requireOrderAccess(req, req.params.orderNumber)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền xem đơn hàng này.' });
  }
  const order = JSON.parse(row.payload);
  checkAndExpireOrder(order);
  res.json(successPayload(order));
});

// 3b. Tra cứu thông tin vận đơn theo mã đơn
app.get('/api/v1/orders/:orderNumber/waybill', (req, res) => {
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  const order = JSON.parse(row.payload);
  if (!order.waybill) {
    return res.status(404).json({ success: false, message: 'Đơn hàng chưa có thông tin vận đơn.' });
  }
  res.json(successPayload(order.waybill));
});

// 4. Kiểm tra trạng thái thanh toán theo thời gian thực (Polling / SSE)
app.get('/api/v1/orders/:orderNumber/payment-status', (req, res) => {
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  if (!requireOrderAccess(req, req.params.orderNumber)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền xem trạng thái thanh toán đơn hàng này.' });
  }
  const order = JSON.parse(row.payload);
  checkAndExpireOrder(order);

  const expiresTime = order.paymentExpiresAt ? new Date(order.paymentExpiresAt).getTime() : 0;
  const remainingSeconds = expiresTime ? Math.max(0, Math.floor((expiresTime - Date.now()) / 1000)) : 0;

  res.json(successPayload({
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus || 'pending',
    paymentMethod: order.paymentMethod,
    paymentMode: order.paymentMode || getPaymentConfig().paymentMode,
    totalAmount: order.totalAmount,
    paidAmount: order.paidAmount || 0,
    paidAt: order.paidAt || null,
    paymentExpiresAt: order.paymentExpiresAt,
    remainingSeconds,
    customerNotifiedPayment: Boolean(order.customerNotifiedPayment),
    customerNotifiedAt: order.customerNotifiedAt || null,
    qrPayload: order.qrPayload,
    qrImageUrl: order.qrImageUrl,
    qrDataUrl: order.qrDataUrl,
    bankInfo: order.bankInfo,
    isPaid: order.paymentStatus === 'paid',
    isExpired: order.paymentStatus === 'expired' || (order.status === 'cancelled' && order.paymentMethod === 'BANK_TRANSFER'),
  }));
});

// 5. Thanh toán lại / gia hạn mã QR cho đơn hàng hết hạn (15 phút mới)
app.post('/api/v1/orders/:orderNumber/retry-payment', async (req, res) => {
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  if (!requireOrderAccess(req, req.params.orderNumber)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền thanh toán lại đơn hàng này.' });
  }
  const order = JSON.parse(row.payload);

  if (order.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, message: 'Đơn hàng này đã được thanh toán thành công.' });
  }
  if (order.paymentMethod !== 'BANK_TRANSFER') {
    return res.status(400).json({ success: false, message: 'Đơn hàng này không sử dụng chuyển khoản ngân hàng.' });
  }

  const paymentConfig = getPaymentConfig();
  const expireMinutes = paymentConfig.qrExpiresMinutes || 15;
  const expiresAt = new Date(Date.now() + expireMinutes * 60 * 1000).toISOString();

  const emvcoString = generateVietQREMVCo({
    bin: paymentConfig.bin,
    accountNumber: paymentConfig.accountNumber,
    amount: order.totalAmount,
    transferContent: order.orderNumber,
    accountHolder: paymentConfig.accountHolder,
  });
  const qrImageUrl = generateVietQRImageUrl({
    bin: paymentConfig.bin,
    accountNumber: paymentConfig.accountNumber,
    amount: order.totalAmount,
    transferContent: order.orderNumber,
    accountHolder: paymentConfig.accountHolder,
  });
  const qrDataUrl = await generateVietQRDataUrl(emvcoString);

  order.status = 'pending';
  order.paymentStatus = 'pending';
  order.paymentExpiresAt = expiresAt;
  order.qrPayload = emvcoString;
  order.qrImageUrl = qrImageUrl;
  order.qrDataUrl = qrDataUrl;
  order.customerNotifiedPayment = false;
  delete order.cancelledAt;
  delete order.cancellationReason;

  db.exec('BEGIN IMMEDIATE');
  try {
    updateOrder(order);
    reserveOrderItems(order);
    db.exec('COMMIT');
    invalidateProductCache();
  } catch (error) {
    db.exec('ROLLBACK');
    if (error.code === 'INSUFFICIENT_STOCK') {
      return res.status(409).json({ success: false, message: error.message || 'Sản phẩm không đủ số lượng tồn.' });
    }
    console.error('[PAYMENT] Không thể tạo lại yêu cầu thanh toán:', error);
    return res.status(500).json({ success: false, message: 'Không thể tạo lại yêu cầu thanh toán. Vui lòng thử lại.' });
  }
  res.json(successPayload(order));
});

// 6. Khách hàng thông báo "Tôi đã chuyển khoản" (Không tự động duyệt, chỉ gửi tín hiệu cho kế toán)
app.post('/api/v1/orders/:orderNumber/customer-paid', (req, res) => {
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  if (!requireOrderAccess(req, req.params.orderNumber)) {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền gửi thông báo cho đơn hàng này.' });
  }
  const order = JSON.parse(row.payload);
  checkAndExpireOrder(order);
  if (order.paymentStatus !== 'pending') {
    return res.status(409).json({ success: false, message: 'Đơn hàng không còn ở trạng thái chờ thanh toán.' });
  }

  order.customerNotifiedPayment = true;
  order.customerNotifiedAt = new Date().toISOString();

  db.prepare('UPDATE orders SET payload = ? WHERE order_number = ?')
    .run(JSON.stringify(order), order.orderNumber);

  res.json(successPayload({
    notified: true,
    message: 'Hệ thống đã ghi nhận thông báo chuyển khoản của bạn. Đang đối soát với ngân hàng...',
  }));
});

// 7. Xử lý Webhook SePay (Tự động xác nhận giao dịch ngân hàng VietQR)
async function handlePaymentWebhook(req, res) {
  if (req.method === 'GET') {
    return res.json({ success: true, message: 'SePay Webhook endpoint is active and ready.' });
  }
  console.log(`[SEPAY WEBHOOK] Nhận yêu cầu: ${req.method} ${req.originalUrl}`);
  const paymentConfig = getPaymentConfig();
  if (!req.isPaymentSimulator) {
    const expectedSecret = String(process.env.SEPAY_API_KEY || process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
    const authorization = req.get('authorization') || '';
    const apiKey = authorization.replace(/^(Apikey|Bearer)\s+/i, '').trim();
    const secretHeader = String(req.get('x-sepay-secret') || req.get('x-api-key') || '').trim();
    const isValidKey = Boolean(expectedSecret && (apiKey || secretHeader) && verifyWebhookSecret(apiKey || secretHeader, expectedSecret));

    if (!isValidKey) {
      console.warn('[WEBHOOK] Từ chối yêu cầu do xác thực không hợp lệ.');
      return res.status(401).json({ success: false, message: 'Xác thực Webhook không hợp lệ.' });
    }
  }

  const body = req.body || {};
  const transferType = String(body.transferType || '').toLowerCase();
  if (transferType !== 'in') {
    return res.status(400).json({ success: false, message: 'Webhook không phải giao dịch tiền vào.' });
  }

  const transactionId = String(body.id || body.referenceCode || '').trim();
  const transferAmount = Number(body.transferAmount ?? body.amount);
  const content = String(body.content || body.description || '');
  const gateway = String(body.gateway || paymentConfig.bankName || 'SePay');
  const accountNumber = String(body.accountNumber || '');
  if (!transactionId || !Number.isSafeInteger(transferAmount) || transferAmount <= 0) {
    return res.status(400).json({ success: false, message: 'Webhook thiếu mã giao dịch hoặc số tiền hợp lệ.' });
  }

  const existingTx = db.prepare('SELECT id FROM payment_transactions WHERE transaction_id = ?').get(transactionId);
  if (existingTx) {
    return res.json({ success: true, message: 'Giao dịch đã được xử lý trước đó (Idempotent).' });
  }

  const orderNumber = extractOrderNumberFromContent(content);
  if (!orderNumber) {
    recordPaymentDiscrepancy({
      transactionId,
      expectedAmount: 0,
      receivedAmount: transferAmount,
      transferContent: content,
      reason: 'Không tìm thấy mã đơn hàng trong nội dung chuyển khoản.',
      gateway,
      accountNumber,
      body,
    });
    return res.json({
      success: false,
      reviewRequired: true,
      message: 'Không tìm thấy mã đơn hàng. Đã chuyển vào danh sách Cần xử lý của Quản trị viên.',
    });
  }

  const orderRow = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(orderNumber);
  if (!orderRow) {
    recordPaymentDiscrepancy({
      transactionId,
      orderNumber,
      expectedAmount: 0,
      receivedAmount: transferAmount,
      transferContent: content,
      reason: 'Mã đơn hàng trong nội dung chuyển khoản không tồn tại.',
      gateway,
      accountNumber,
      body,
    });
    return res.json({
      success: false,
      reviewRequired: true,
      message: `Đơn hàng #${orderNumber} không tồn tại. Đã chuyển vào danh sách Cần xử lý.`,
    });
  }

  const order = JSON.parse(orderRow.payload);
  checkAndExpireOrder(order);
  const expectedAccountNumber = String(paymentConfig.accountNumber || '').trim();
  if (accountNumber && expectedAccountNumber && accountNumber !== expectedAccountNumber) {
    recordPaymentDiscrepancy({
      transactionId,
      orderNumber,
      expectedAmount: order.totalAmount,
      receivedAmount: transferAmount,
      transferContent: content,
      reason: 'Giao dịch được báo về từ tài khoản nhận tiền không khớp cấu hình.',
      gateway,
      accountNumber,
      body,
    });
    return res.json({ success: false, reviewRequired: true, message: 'Tài khoản nhận tiền không khớp. Giao dịch đã chuyển vào danh sách Cần xử lý.' });
  }

  const decision = evaluateIncomingTransfer({
    amount: transferAmount,
    expectedAmount: order.totalAmount,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    expiresAt: order.paymentExpiresAt,
  });
  if (!decision.accepted) {
    const reasons = {
      ALREADY_PAID: 'Đơn hàng đã được thanh toán bằng một giao dịch khác.',
      UNDERPAID: 'Số tiền chuyển khoản thấp hơn tổng tiền đơn hàng.',
      OVERPAID: 'Số tiền chuyển khoản cao hơn tổng tiền đơn hàng.',
      EXPIRED: 'Giao dịch đến sau khi đơn hàng hết hạn.',
      NOT_PENDING: 'Đơn hàng không còn ở trạng thái chờ thanh toán.',
      NOT_BANK_TRANSFER: 'Đơn hàng không sử dụng phương thức chuyển khoản.',
    };
    recordPaymentDiscrepancy({
      transactionId,
      orderNumber,
      expectedAmount: order.totalAmount,
      receivedAmount: transferAmount,
      transferContent: content,
      reason: reasons[decision.reason] || 'Không thể tự động đối soát giao dịch.',
      gateway,
      accountNumber,
      body,
    });
    if (decision.reason !== 'EXPIRED' && decision.reason !== 'ALREADY_PAID' && order.paymentStatus === 'pending') {
      order.paymentStatus = 'review_required';
      updateOrder(order);
    }
    return res.json({ success: false, reviewRequired: true, message: 'Giao dịch chưa thể tự động xác nhận và đã chuyển vào danh sách Cần xử lý.' });
  }

  if (paymentConfig.confirmationMode === 'manual') {
    db.prepare(`
      INSERT INTO payment_transactions (id, transaction_id, order_number, amount, gateway, account_number, transfer_content, status, raw_payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'RECEIVED', ?)
    `).run(`tx-${crypto.randomUUID()}`, transactionId, orderNumber, transferAmount, gateway, accountNumber, content, JSON.stringify(body));
    order.customerNotifiedPayment = true;
    order.customerNotifiedAt = new Date().toISOString();
    updateOrder(order);
    return res.json({ success: true, message: 'Đã nhận thông tin giao dịch. Đơn hàng đang chờ quản trị viên đối soát.' });
  }

  order.status = 'confirmed';
  order.paymentStatus = 'paid';
  order.paidAmount = transferAmount;
  order.paidAt = new Date().toISOString();
  order.paymentProvider = `VietQR / SePay (${gateway})`;
  order.transactionId = transactionId;

  db.exec('BEGIN IMMEDIATE');
  try {
    const updatedOrder = db.prepare('UPDATE orders SET status = ?, total_amount = ?, payload = ? WHERE order_number = ? AND status = ?')
      .run('confirmed', order.totalAmount, JSON.stringify(order), orderNumber, 'pending');
    if (updatedOrder.changes !== 1) {
      db.exec('ROLLBACK');
      return res.json({ success: false, reviewRequired: true, message: 'Đơn hàng không còn ở trạng thái chờ thanh toán; giao dịch đã chuyển vào danh sách Cần xử lý.' });
    }
    db.prepare(`
      INSERT INTO payment_transactions (id, transaction_id, order_number, amount, gateway, account_number, transfer_content, status, raw_payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'SUCCESS', ?)
    `).run(`tx-${crypto.randomUUID()}`, transactionId, orderNumber, transferAmount, gateway, accountNumber, content, JSON.stringify(body));
    consumeOrderReservations(order, `Xuất kho sau khi xác nhận thanh toán đơn ${orderNumber}.`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    if (String(error.message).includes('UNIQUE constraint failed')) {
      return res.json({ success: true, message: 'Giao dịch đã được xử lý trước đó (Idempotent).' });
    }
    console.error('[WEBHOOK] Không thể cập nhật đơn hàng sau khi nhận tiền:', error);
    if (String(error.message).includes('giữ hàng') || String(error.message).includes('Tồn kho')) {
      return res.status(409).json({ success: false, reviewRequired: true, message: 'Không thể xuất kho cho đơn hàng. Giao dịch đã chuyển vào danh sách Cần xử lý.' });
    }
    return res.status(500).json({ success: false, message: 'Không thể ghi nhận thanh toán. Vui lòng gửi lại webhook.' });
  }

  const usedVoucherCode = String(order.couponCode || order.voucherCode || '').trim().toUpperCase();
  if (usedVoucherCode) {
    try {
      db.prepare(`
        UPDATE vouchers
        SET status = 'USED', used_at = CURRENT_TIMESTAMP, order_id = ?
        WHERE code = ? AND status = 'ACTIVE'
      `).run(orderNumber, usedVoucherCode);
    } catch (e) {
      console.warn('Could not mark voucher used:', e.message);
    }
  }

  try {
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${Date.now()}`,
      'SYSTEM_SEPAY',
      'Cổng SePay Tự Động',
      'XÁC NHẬN THANH TOÁN TỰ ĐỘNG (VIETQR)',
      'ORDER',
      orderNumber,
      `Đã nhận ${transferAmount.toLocaleString('vi-VN')} đ từ tài khoản ${accountNumber} (${gateway}). Mã giao dịch: ${transactionId}. Nội dung: "${content}".`
    );
  } catch (logError) {
    console.error('[WEBHOOK] Không thể ghi nhật ký thanh toán:', logError);
  }

  try {
    await sendOrderPaymentSuccessEmail({
      order,
      transaction: { gateway, transactionId, referenceCode: body.referenceCode || transactionId }
    });
  } catch (mailError) {
    console.error('[WEBHOOK] Không thể gửi email xác nhận thanh toán:', mailError);
  }

  return res.json({
    success: true,
    message: `Đơn hàng #${orderNumber} đã được thanh toán thành công.`,
    orderNumber,
    paidAmount: transferAmount,
  });
}

// Đăng ký tất cả các đường dẫn Webhook phổ biến cho SePay
app.all('/api/payments/webhook', handlePaymentWebhook);
app.all('/api/v1/payments/webhook', handlePaymentWebhook);
app.all('/webhook', handlePaymentWebhook);
app.all('/api/webhook', handlePaymentWebhook);
app.all('/hooks/sepay-payment', handlePaymentWebhook);
app.all('/sepay/webhook', handlePaymentWebhook);
app.all('/api/sepay/webhook', handlePaymentWebhook);
app.all('/api/v1/sepay/webhook', handlePaymentWebhook);
app.all('/', (req, res, next) => {
  if (req.method === 'POST') return handlePaymentWebhook(req, res);
  return res.json({ success: true, service: 'zenora-server', status: 'ok' });
});

// 8. Trình giả lập chỉ dành cho quản trị viên đã đăng nhập trong chế độ thử nghiệm
app.post('/api/v1/admin/payments/simulate-webhook', async (req, res) => {
  const paymentConfig = getPaymentConfig();
  if (paymentConfig.paymentMode !== 'sandbox') {
    return res.status(403).json({ success: false, message: 'Tính năng giả lập chỉ khả dụng trong chế độ thử nghiệm.' });
  }

  const { orderNumber, scenario = 'SUCCESS' } = req.body || {};
  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(orderNumber);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng cần thử nghiệm.' });
  const order = JSON.parse(row.payload);
  const scenarioKey = String(scenario).toUpperCase();
  if (!['SUCCESS', 'UNDERPAID', 'OVERPAID', 'DUPLICATE', 'EXPIRED', 'WRONG_CONTENT'].includes(scenarioKey)) {
    return res.status(400).json({ success: false, message: 'Tình huống giả lập không hợp lệ.' });
  }
  const scenarioId = scenarioKey === 'DUPLICATE' ? `SIM-DUPLICATE-${orderNumber}` : `SIM-${scenarioKey}-${orderNumber}-${crypto.randomUUID()}`;
  if (scenarioKey === 'EXPIRED') {
    order.paymentExpiresAt = new Date(Date.now() - 60_000).toISOString();
    updateOrder(order);
  }
  const mockPayload = {
    id: scenarioId,
    gateway: paymentConfig.bankName,
    transactionDate: new Date().toISOString().replace('T', ' ').slice(0, 19),
    accountNumber: paymentConfig.accountNumber,
    subAccount: null,
    transferType: 'in',
    transferAmount: scenarioKey === 'UNDERPAID' ? order.totalAmount - 1 : scenarioKey === 'OVERPAID' ? order.totalAmount + 1 : order.totalAmount,
    accumulated: 50000000,
    code: null,
    content: scenarioKey === 'WRONG_CONTENT' ? 'Chuyen tien khong co ma don' : order.orderNumber,
    referenceCode: `MBFT${Math.floor(10000000 + Math.random() * 90000000)}`,
    description: `Giao dịch thử nghiệm SePay: ${order.orderNumber}`,
  };

  const simulate = () => new Promise((resolve) => {
    const mockRequest = {
      body: mockPayload,
      isPaymentSimulator: true,
      get: () => process.env.SEPAY_API_KEY || process.env.PAYMENT_WEBHOOK_SECRET || '',
    };
    const mockResponse = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(value) { resolve({ status: this.statusCode, ...value }); return this; },
    };
    void handlePaymentWebhook(mockRequest, mockResponse);
  });
  const result = await simulate();
  if (scenarioKey === 'DUPLICATE') await simulate();
  return res.status(result.status).json(successPayload({ ...result, message: scenarioKey === 'DUPLICATE' ? 'Đã gửi lại cùng một mã giao dịch; bản gửi lặp được bỏ qua.' : result.message }));
});

app.post('/api/v1/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal || 0);

  if (!code) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập mã ưu đãi' });
  }

  // 1. Static discount codes
  const staticRules = {
    PTS10: { code: 'PTS10', discountAmount: Math.round(subtotal * 0.1), discountType: 'PERCENT', discountValue: 10, description: 'Giảm 10% cho đơn hàng', valid: true },
    ZEN50K: { code: 'ZEN50K', discountAmount: Math.min(50000, subtotal), discountType: 'FIXED', discountValue: 50000, description: 'Giảm 50.000đ cho đơn hàng', valid: true },
    ZENORA10: { code: 'ZENORA10', discountAmount: Math.round(subtotal * 0.1), discountType: 'PERCENT', discountValue: 10, description: 'Giảm 10% cho đơn hàng', valid: true },
    FREESHIP: {
      code: 'FREESHIP',
      discountAmount: 30000,
      discountType: 'SHIPPING',
      discountValue: 30000,
      minOrderValue: 1000000,
      description: 'Miễn phí vận chuyển cho đơn từ 1.000.000đ (giảm 30.000đ)',
      valid: true
    },
    FREESHIP0: {
      code: 'FREESHIP0',
      discountAmount: 30000,
      discountType: 'SHIPPING',
      discountValue: 30000,
      minOrderValue: 1000000,
      description: 'Miễn phí vận chuyển cho đơn từ 1.000.000đ (giảm 30.000đ)',
      valid: true
    },
    FREESHIP0D: {
      code: 'FREESHIP0D',
      discountAmount: 30000,
      discountType: 'SHIPPING',
      discountValue: 30000,
      minOrderValue: 1000000,
      description: 'Miễn phí vận chuyển cho đơn từ 1.000.000đ (giảm 30.000đ)',
      valid: true
    },
  };

  if (staticRules[code]) {
    if (subtotal < staticRules[code].minOrderValue) {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng chưa đạt giá trị tối thiểu ' + staticRules[code].minOrderValue.toLocaleString('vi-VN') + ' ₫ để áp dụng mã này',
      });
    }
    return res.json(successPayload(staticRules[code]));
  }

  // 2. Check vouchers table
  try {
    const voucher = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(code);
    if (!voucher) {
      return res.status(400).json({ success: false, message: 'Mã ưu đãi không tồn tại hoặc không hợp lệ' });
    }

    if (voucher.status === 'USED') {
      return res.status(400).json({ success: false, message: 'Mã ưu đãi này đã được sử dụng' });
    }

    const now = new Date();
    const expiry = new Date(voucher.expires_at);
    if (now > expiry || voucher.status === 'EXPIRED') {
      return res.status(400).json({ success: false, message: 'Mã ưu đãi này đã hết hạn sử dụng' });
    }

    const minOrder = Number(voucher.min_order_value || 0);
    if (subtotal < minOrder) {
      const minFormatted = minOrder.toLocaleString('vi-VN') + ' ₫';
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng chưa đạt giá trị tối thiểu ' + minFormatted + ' để áp dụng mã này',
      });
    }

    const isFreeshipCode = voucher.code.startsWith('FREESHIP') || voucher.discount_type === 'SHIPPING';
    const discountAmount = isFreeshipCode
      ? Number(voucher.discount_value || 30000)
      : voucher.discount_type === 'PERCENT'
        ? Math.round(subtotal * (Number(voucher.discount_value) / 100))
        : Math.min(subtotal, Number(voucher.discount_value));

    const description = isFreeshipCode
      ? 'Miễn phí vận chuyển cho đơn từ ' + minOrder.toLocaleString('vi-VN') + ' ₫'
      : voucher.discount_type === 'PERCENT'
        ? 'Giảm ' + voucher.discount_value + '% cho đơn hàng từ ' + minOrder.toLocaleString('vi-VN') + ' ₫'
        : 'Giảm ' + Number(voucher.discount_value).toLocaleString('vi-VN') + ' ₫ cho đơn hàng từ ' + minOrder.toLocaleString('vi-VN') + ' ₫';

    return res.json(successPayload({
      code: voucher.code,
      discountAmount,
      discountType: isFreeshipCode ? 'SHIPPING' : voucher.discount_type,
      discountValue: voucher.discount_value,
      minOrderValue: voucher.min_order_value,
      description,
      valid: true,
    }));
  } catch (err) {
    console.error('Error validating voucher:', err);
    return res.status(500).json({ success: false, message: 'Lỗi kiểm tra mã giảm giá' });
  }
});

const reviews = new Map();

app.get('/api/v1/reviews', (req, res) => {
  const productId = String(req.query.productId || '').trim();
  const items = productId ? reviews.get(productId) || [] : Array.from(reviews.values()).flat();
  const totalReviews = items.length;
  const averageRating = totalReviews ? items.reduce((sum, item) => sum + Number(item.rating || 5), 0) / totalReviews : 5;

  res.json(successPayload({ reviews: items, averageRating, totalReviews }));
});

app.post('/api/v1/reviews', (req, res) => {
  const payload = req.body || {};
  const review = {
    id: `rev-${Date.now()}`,
    productId: payload.productId,
    authorName: payload.authorName || 'Khách hàng',
    rating: Number(payload.rating || 5),
    comment: payload.comment || '',
    createdAt: new Date().toISOString(),
  };

  const existing = reviews.get(review.productId) || [];
  reviews.set(review.productId, [...existing, review]);
  res.status(201).json(successPayload(review));
});

app.get('/api/v1/blog', (req, res) => {
  res.json(successPayload([]));
});

app.get('/api/v1/blog/:slug', (req, res) => {
  res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
});

app.get('/api/v1/admin/dashboard', (req, res) => {
  const orders = getOrders();
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((order) => ['pending', 'processing', 'confirmed'].includes(String(order.status || '').toLowerCase())).length;

  res.json(successPayload({
    totalRevenue,
    totalOrders,
    pendingOrders,
    activeProducts: 20,
    lowStockAlerts: 1,
    recentOrders: orders.slice(0, 5),
  }));
});

app.get('/api/v1/admin/orders', (req, res) => {
  const orders = getOrders().map((order) => {
    checkAndExpireOrder(order);
    return {
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.shippingAddress?.fullName || 'Khách hàng',
      phone: order.shippingAddress?.phone || '—',
      shippingAddress: order.shippingAddress || {},
      productName: Array.isArray(order.items) ? order.items.map((item) => item.productName || item.name).join(', ') : 'Vòng phong thủy',
      items: Array.isArray(order.items) ? order.items.map((item) => ({
        productName: item.productName || item.name || 'Sản phẩm',
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.unitPrice || 0),
        customDesignSnapshot: item.customDesignSnapshot || item.customSnapshot || null,
      })) : [],
      totalAmount: Number(order.totalAmount || 0),
      status: order.status || 'pending',
      paymentMethod: order.paymentMethod || 'COD',
      paymentStatus: order.paymentStatus || 'pending',
      paidAmount: order.paidAmount || 0,
      paidAt: order.paidAt || null,
      paymentExpiresAt: order.paymentExpiresAt || null,
      customerNotifiedPayment: Boolean(order.customerNotifiedPayment),
      customerNotifiedAt: order.customerNotifiedAt || null,
      transferCode: order.transferCode || order.orderNumber,
      confirmedBy: order.confirmedBy || null,
      manualConfirmationNote: order.manualConfirmationNote || null,
      bankInfo: order.bankInfo || null,
      qrImageUrl: order.qrImageUrl || null,
      qrDataUrl: order.qrDataUrl || null,
      waybill: order.waybill || null,
      createdAt: order.createdAt || new Date().toISOString(),
    };
  });

  res.json(successPayload(orders));
});

app.patch('/api/v1/admin/orders/:id/status', (req, res) => {
  const orderId = String(req.params.id || '').trim();
  const nextStatus = String(req.body?.status || '').trim();

  if (!nextStatus) {
    return res.status(400).json({ success: false, message: 'Thiếu trạng thái mới.' });
  }

  const existing = db.prepare('SELECT payload FROM orders WHERE id = ? OR order_number = ?').get(orderId, orderId);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }

  const order = JSON.parse(existing.payload);
  const normalizedStatus = nextStatus.toLowerCase();
  if (!isValidOrderTransition(order.status, normalizedStatus)) {
    return res.status(409).json({
      success: false,
      message: `Không thể chuyển trạng thái từ "${order.status}" sang "${normalizedStatus}".`,
    });
  }
  const previousPaymentStatus = order.paymentStatus;
  order.status = normalizedStatus;
  if (normalizedStatus === 'refunded') order.paymentStatus = 'refunded';
  const adminName = req.admin?.fullName || req.admin?.username || 'Quản trị viên';

  db.exec('BEGIN IMMEDIATE');
  try {
    if (normalizedStatus === 'cancelled' || normalizedStatus === 'canceled') {
      if (previousPaymentStatus === 'paid') {
        restoreConsumedOrderStock(order, `Hoàn kho khi hủy đơn đã thanh toán ${order.orderNumber}.`, adminName);
      } else {
        releaseOrderReservations(order, `Trả giữ chỗ khi hủy đơn ${order.orderNumber}.`);
      }
    } else if (normalizedStatus === 'refunded') {
      restoreConsumedOrderStock(order, `Hoàn kho khi hoàn tiền đơn ${order.orderNumber}.`, adminName);
    }

    db.prepare('UPDATE orders SET status = ?, payload = ? WHERE id = ? OR order_number = ?')
      .run(normalizedStatus, JSON.stringify(order), order.id, order.orderNumber);
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${crypto.randomUUID()}`,
      req.admin?.username || 'admin',
      adminName,
      'CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG',
      'ORDER',
      order.orderNumber,
      `Trạng thái đơn hàng được đổi thành ${normalizedStatus}.`,
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('[ORDER] Không thể cập nhật trạng thái và tồn kho:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật trạng thái đơn hàng và tồn kho.' });
  }

  res.json(successPayload(order));
});

// Tạo hoặc cập nhật thông tin vận đơn bưu chính
app.post('/api/v1/admin/orders/:orderNumber/waybill', async (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').trim();
  const row = db.prepare('SELECT id, payload FROM orders WHERE order_number = ? OR id = ?').get(orderNumber, orderNumber);
  if (!row) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  const order = JSON.parse(row.payload);
  const body = req.body || {};

  const carrier = body.carrier || 'Viettel Post';
  const waybillNumber = body.waybillNumber || `VTP${order.orderNumber.slice(-4)}VN`;
  const serviceName = body.serviceName || 'Chuyển phát nhanh bưu kiện đá quý bảo hiểm';
  const status = body.status || 'SHIPPING';
  const statusText = body.statusText || 'Đang giao hàng';
  const weightGram = Number(body.weightGram) || 280;
  const estimatedDelivery = body.estimatedDelivery || '1-2 ngày tới';
  const shipper = body.shipper || {
    fullName: 'Nguyễn Văn Nam',
    phone: '0982.114.223',
    hub: 'Bưu cục Viettel Post',
  };

  const recipientAddress = [
    order.shippingAddress?.streetAddress,
    order.shippingAddress?.ward,
    order.shippingAddress?.district,
    order.shippingAddress?.city,
  ].filter(Boolean).join(', ') || 'Việt Nam';

  const newLog = {
    timestamp: new Date().toISOString(),
    timeDisplay: new Date().toLocaleString('vi-VN'),
    title: body.logTitle || 'Cập nhật vận đơn bưu cục',
    location: body.logLocation || 'Hệ thống Quản trị PTrangSuc',
    description: body.logDesc || `Vận đơn ${waybillNumber} (${carrier}) được cập nhật trạng thái: ${statusText}.`,
  };

  const existingLogs = Array.isArray(order.waybill?.trackingLogs) ? order.waybill.trackingLogs : [];

  order.waybill = {
    waybillNumber,
    carrier,
    carrierCode: carrier.includes('Viettel') ? 'VTP' : carrier.includes('GHTK') ? 'GHTK' : 'EMS',
    serviceName,
    serviceType: 'EXPRESS_SECURE',
    trackingUrl: carrier.includes('Viettel')
      ? `https://viettelpost.vn/tra-cuu-hanh-trinh-don-hang?code=${waybillNumber}`
      : `https://i.ghtk.vn/${waybillNumber}`,
    shippingFee: 0,
    codAmount: order.paymentStatus === 'paid' ? 0 : (order.totalAmount || 0),
    weightGram,
    packageDimensions: body.packageDimensions || '15 x 12 x 8 cm',
    insuredValue: order.totalAmount || 0,
    status,
    statusText,
    estimatedDelivery,
    createdAt: order.waybill?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sender: {
      storeName: 'PTrangSuc — Xưởng Chế Tác Kim Hoàn & Đá Quý',
      hotline: '0865 586 210',
      address: 'Số 68 Đường Kim Hoàn, Quận Cầu Giấy, Hà Nội',
    },
    recipient: {
      fullName: order.shippingAddress?.fullName || 'Khách hàng PTrangSuc',
      phone: order.shippingAddress?.phone || '',
      address: recipientAddress,
    },
    shipper,
    trackingLogs: [newLog, ...existingLogs],
  };

  order.status = status.toLowerCase() === 'shipping' ? 'shipping' : order.status;

  db.prepare('UPDATE orders SET status = ?, payload = ? WHERE id = ?')
    .run(order.status, JSON.stringify(order), row.id);

  db.prepare(`
    INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    `log-${crypto.randomUUID()}`,
    req.admin?.username || 'admin',
    req.admin?.fullName || 'Quản trị viên',
    'TẠO / CẬP NHẬT VẬN ĐƠN',
    'WAYBILL',
    order.orderNumber,
    `Đã gán vận đơn ${waybillNumber} (${carrier}) cho đơn #${order.orderNumber}`,
  );

  const siteUrl = process.env.SITE_URL || process.env.STOREFRONT_URL || 'http://localhost:3088';
  let emailNotification = null;
  try {
    emailNotification = await sendOrderShippingEmail({ order, siteUrl });
  } catch (err) {
    console.warn(`[MAILER] Không thể gửi email vận chuyển đơn #${order.orderNumber}:`, err.message);
    emailNotification = { success: false, message: err.message };
  }

  res.json(successPayload({ ...order, emailNotification }));
});

// --- ADMIN THANH TOÁN VIETQR & ĐỐI SOÁT NGÂN HÀNG ---

// A. Xác nhận đã nhận tiền thủ công (Bắt buộc ghi chú, ghi log admin và thời gian)
app.post('/api/v1/admin/orders/:orderNumber/manual-confirm-payment', async (req, res) => {
  const note = String(req.body?.note || '').trim();
  if (!note) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập ghi chú đối soát ngân hàng khi xác nhận tiền thủ công (ví dụ: Đã thấy tiền về trên app MBBank).',
    });
  }

  const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(req.params.orderNumber);
  if (!row) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  const order = JSON.parse(row.payload);
  checkAndExpireOrder(order);

  if (order.paymentStatus === 'paid') {
    return res.status(400).json({ success: false, message: 'Đơn hàng này đã được xác nhận thanh toán trước đó.' });
  }
  if (order.paymentMethod !== 'BANK_TRANSFER' || order.paymentStatus !== 'pending') {
    return res.status(409).json({ success: false, message: 'Chỉ có thể xác nhận đơn chuyển khoản đang chờ thanh toán.' });
  }

  const adminName = req.admin?.fullName || req.admin?.username || 'Quản trị viên';
  const now = new Date().toISOString();

  order.status = 'confirmed';
  order.paymentStatus = 'paid';
  order.paidAmount = order.totalAmount;
  order.paidAt = now;
  order.confirmedBy = adminName;
  order.paymentProvider = 'VietQR (Xác nhận thủ công bởi Quản trị viên)';
  order.manualConfirmationNote = note;

  const txId = `MANUAL-${crypto.randomUUID()}`;
  db.exec('BEGIN IMMEDIATE');
  try {
    const updated = db.prepare('UPDATE orders SET status = ?, payload = ? WHERE order_number = ? AND status = ?')
      .run('confirmed', JSON.stringify(order), order.orderNumber, 'pending');
    if (updated.changes !== 1) {
      db.exec('ROLLBACK');
      return res.status(409).json({ success: false, message: 'Đơn hàng không còn ở trạng thái chờ xác nhận.' });
    }
    consumeOrderReservations(order, `Xuất kho sau khi quản trị viên xác nhận thanh toán đơn ${order.orderNumber}.`);

    db.prepare(`
      INSERT INTO payment_transactions (id, transaction_id, order_number, amount, gateway, account_number, transfer_content, status, raw_payload)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      `tx-${crypto.randomUUID()}`,
      txId,
      order.orderNumber,
      order.totalAmount,
      getPaymentConfig().bankName,
      getPaymentConfig().accountNumber,
      `Xác nhận thủ công: ${note}`,
      'SUCCESS',
      JSON.stringify({ adminName, note, timestamp: now })
    );
    const usedVoucherCode = String(order.couponCode || '').trim().toUpperCase();
    if (usedVoucherCode) {
      db.prepare(`
        UPDATE vouchers
        SET status = 'USED', used_at = CURRENT_TIMESTAMP, order_id = ?
        WHERE code = ? AND status = 'ACTIVE'
      `).run(order.orderNumber, usedVoucherCode);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('[PAYMENT] Không thể ghi nhận xác nhận thủ công:', error);
    return res.status(500).json({ success: false, message: 'Không thể xác nhận thanh toán. Vui lòng thử lại.' });
  }

  try {
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${Date.now()}`,
      req.admin?.username || 'admin',
      adminName,
      'XÁC NHẬN THANH TOÁN THỦ CÔNG',
      'ORDER',
      order.orderNumber,
      `Quản trị viên ${adminName} xác nhận đã nhận đủ ${Number(order.totalAmount || 0).toLocaleString('vi-VN')} đ. Ghi chú: "${note}".`
    );
  } catch (e) {
    console.warn('Lỗi ghi audit log:', e.message);
  }

  // Gửi email xác nhận thanh toán
  try {
    await sendOrderPaymentSuccessEmail({
      order,
      transaction: { gateway: `${getPaymentConfig().bankName} (Xác nhận thủ công)`, transactionId: txId },
    });
  } catch (err) {
    console.error('Lỗi gửi email:', err);
  }

  res.json(successPayload({ order, message: `Đã xác nhận thanh toán thành công cho đơn #${order.orderNumber}.` }));
});

// B. Lấy cấu hình thanh toán đầy đủ cho admin
app.get('/api/v1/admin/payment/config', (req, res) => {
  res.json(successPayload(getPaymentConfig()));
});

// C. Cập nhật cấu hình thanh toán (Chỉ super_admin có quyền)
app.put('/api/v1/admin/payment/config', (req, res) => {
  if (req.admin?.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Chỉ Quản trị viên cấp cao (super_admin) mới có quyền chỉnh sửa cấu hình thanh toán.',
    });
  }

  const payload = req.body || {};
  const current = getPaymentConfig();

  const updatedConfig = {
    bankName: String(payload.bankName ?? current.bankName).trim(),
    bankCode: String(payload.bankCode ?? current.bankCode).trim(),
    bin: String(payload.bin ?? current.bin).trim(),
    accountNumber: String(payload.accountNumber ?? current.accountNumber).trim(),
    accountHolder: String(payload.accountHolder ?? current.accountHolder).trim().toUpperCase(),
    paymentMode: payload.paymentMode === 'live' ? 'live' : 'sandbox',
    confirmationMode: payload.confirmationMode === 'manual' ? 'manual' : 'automatic',
    provider: payload.provider === 'SEPAY' ? 'SEPAY' : 'MANUAL',
    qrExpiresMinutes: Math.max(5, Math.min(120, Number(payload.qrExpiresMinutes || 15))),
  };
  if (!/^\d{6}$/.test(updatedConfig.bin) || !/^\d{6,20}$/.test(updatedConfig.accountNumber) ||
      !updatedConfig.bankName || !/^[A-Z0-9 ]+$/.test(updatedConfig.accountHolder)) {
    return res.status(400).json({ success: false, message: 'Thông tin ngân hàng chưa hợp lệ. Vui lòng kiểm tra tên ngân hàng, mã BIN, số tài khoản và tên chủ tài khoản.' });
  }

  const exists = db.prepare('SELECT key FROM site_config WHERE key = ?').get('payment_config');
  if (exists) {
    db.prepare('UPDATE site_config SET payload = ? WHERE key = ?').run(JSON.stringify(updatedConfig), 'payment_config');
  } else {
    db.prepare('INSERT INTO site_config (key, payload) VALUES (?, ?)').run('payment_config', JSON.stringify(updatedConfig));
  }

  try {
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${Date.now()}`,
      req.admin?.username || 'super_admin',
      req.admin?.fullName || 'Quản trị viên cấp cao',
      'CẬP NHẬT CẤU HÌNH THANH TOÁN',
      'PAYMENT_CONFIG',
      'payment_config',
      `Cập nhật tài khoản ${updatedConfig.bankName} - STK: ${updatedConfig.accountNumber} - Chủ TK: ${updatedConfig.accountHolder} - Chế độ: ${updatedConfig.paymentMode}`
    );
  } catch (e) {
    console.warn('Lỗi ghi audit log:', e.message);
  }

  res.json(successPayload(updatedConfig));
});

// D. Danh sách giao dịch sai lệch ("Cần xử lý")
app.get('/api/v1/admin/payments/discrepancies', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM payment_discrepancies ORDER BY created_at DESC').all();
    res.json(successPayload(rows));
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi truy vấn sai lệch thanh toán: ' + err.message });
  }
});

// E. Xử lý bản ghi sai lệch giao dịch (Khớp vào đơn, Hoàn tiền, Đóng)
app.post('/api/v1/admin/payments/discrepancies/:id/resolve', (req, res) => {
  const { resolution, note, orderNumber } = req.body || {};
  const disc = db.prepare('SELECT * FROM payment_discrepancies WHERE id = ?').get(req.params.id);
  if (!disc) return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi sai lệch.' });

  const adminName = req.admin?.fullName || req.admin?.username || 'Quản trị viên';
  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`
      UPDATE payment_discrepancies
      SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = ?
      WHERE id = ?
    `).run(resolution || 'RESOLVED', note || '', adminName, now, disc.id);

    if (resolution === 'RESOLVED' && orderNumber) {
      const orderRow = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(orderNumber);
      if (orderRow) {
        const order = JSON.parse(orderRow.payload);
        if (order.paymentStatus !== 'pending' && order.paymentStatus !== 'review_required') {
          throw new Error('Đơn hàng không còn ở trạng thái có thể đối soát.');
        }
        order.status = 'confirmed';
        order.paymentStatus = 'paid';
        order.paidAmount = disc.received_amount;
        order.paidAt = now;
        order.confirmedBy = adminName;
        order.manualConfirmationNote = `Khớp từ sai lệch giao dịch: ${note || ''}`;
        db.prepare('UPDATE orders SET status = ?, payload = ? WHERE order_number = ?')
          .run('confirmed', JSON.stringify(order), orderNumber);
        consumeOrderReservations(order, `Xuất kho sau khi quản trị viên đối soát đơn ${orderNumber}.`);
        const usedVoucherCode = String(order.couponCode || '').trim().toUpperCase();
        if (usedVoucherCode) {
          db.prepare(`
            UPDATE vouchers
            SET status = 'USED', used_at = CURRENT_TIMESTAMP, order_id = ?
            WHERE code = ? AND status = 'ACTIVE'
          `).run(orderNumber, usedVoucherCode);
        }
      }
    }

    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${Date.now()}`,
      req.admin?.username || 'admin',
      adminName,
      'XỬ LÝ SAI LỆCH THANH TOÁN',
      'DISCREPANCY',
      disc.id,
      `Xử lý sai lệch: ${resolution}. Ghi chú: "${note || ''}".`
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('[PAYMENT] Không thể xử lý sai lệch và cập nhật tồn kho:', error);
    return res.status(409).json({ success: false, message: error.message || 'Không thể xử lý sai lệch và cập nhật tồn kho.' });
  }

  res.json(successPayload({ message: 'Đã cập nhật trạng thái xử lý sai lệch thanh toán.' }));
});

// F. Danh sách nhật ký hệ thống (Audit Logs)
app.get('/api/v1/admin/audit-logs', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
    res.json(successPayload(rows));
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi truy vấn nhật ký: ' + err.message });
  }
});

app.get('/api/v1/admin/inventory', (req, res) => {
  res.json(successPayload([
    { name: 'Thạch Anh Dâu Tây Xanh (8mm)', element: 'Mộc', stockQuantity: 420, minAlert: 100, costPrice: 15000, sellingPrice: 28000, status: 'Đủ tồn kho' },
    { name: 'Mã Não Vân Ren (8mm)', element: 'Thủy', stockQuantity: 310, minAlert: 80, costPrice: 18000, sellingPrice: 32000, status: 'Đủ tồn kho' },
    { name: 'Thạch Anh Tóc Vàng Tuyển Chọn (8mm)', element: 'Kim', stockQuantity: 45, minAlert: 50, costPrice: 38000, sellingPrice: 65000, status: 'Sắp hết hàng' },
    { name: 'Hắc Diệu Thạch Onyx (10mm)', element: 'Thủy', stockQuantity: 580, minAlert: 120, costPrice: 12000, sellingPrice: 25000, status: 'Đủ tồn kho' },
    { name: 'Gỗ Đàn Hương Cổ Thụ (8mm)', element: 'Thổ', stockQuantity: 260, minAlert: 80, costPrice: 19000, sellingPrice: 35000, status: 'Đủ tồn kho' },
  ]));
});

app.get('/api/v1/admin/products', (req, res) => {
  const products = getProducts();
  res.json(successPayload(products.map((product) => {
    const images = Array.isArray(product.images) ? product.images : [];
    const mainImg = images[0] || '/images/products/placeholder-jewelry.svg';
    const thumbImg = mainImg.includes('main.webp') ? mainImg.replace('main.webp', 'thumbnail.webp') : mainImg;
    const needsPhoto = Boolean(product.needsPhoto || product.needs_photo);
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      material: product.material,
      element: product.element,
      basePrice: Number(product.basePrice || 0),
      isFeatured: Boolean(product.isFeatured),
      description: product.description,
      images,
      thumbnail: thumbImg,
      altText: product.altText || `Trang sức ${product.name} phong thủy cao cấp PTrangSuc`,
      needsPhoto,
      isIllustration: needsPhoto,
      stockQuantity: product.stockQuantity,
      reservedQuantity: product.reservedQuantity,
      availableQuantity: product.availableQuantity,
      variants: product.variants,
      createdAt: new Date().toISOString(),
    };
  })));
});

app.get('/api/v1/admin/products/export', (req, res) => {
  const headers = ['id', 'name', 'slug', 'category', 'basePrice', 'material', 'element', 'description'];
  const rows = getProducts().map((product) => [
    product.id,
    product.name,
    product.slug,
    product.category,
    product.basePrice ?? product.base_price,
    product.material,
    product.element,
    product.description,
  ]);
  const escapeCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="ptrangsuc-products.csv"');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`\uFEFF${csv}`);
});

app.post('/api/v1/admin/upload', async (req, res) => {
  try {
    const { slug, imageBase64, filename } = req.body || {};
    if (!imageBase64) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp dữ liệu hình ảnh (imageBase64).' });
    }

    // Validate size (max 5 MB binary: ~7MB base64 string)
    if (imageBase64.length > 7.5 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'Kích thước tệp vượt quá giới hạn 5 MB. Vui lòng chọn tệp nhỏ hơn.' });
    }

    // Extract base64 buffer
    const matches = imageBase64.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    let imageBuffer = null;
    let format = 'png';
    if (matches) {
      format = matches[1].toLowerCase();
      imageBuffer = Buffer.from(matches[2], 'base64');
    } else {
      imageBuffer = Buffer.from(imageBase64, 'base64');
    }

    if (!['jpeg', 'jpg', 'png', 'webp'].includes(format)) {
      return res.status(400).json({ success: false, message: 'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận JPG, PNG, WebP.' });
    }

    const safeSlug = String(slug || `upload-${Date.now()}`).trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    const sfDir = path.resolve(__dirname, '../apps/storefront/public/images/products', safeSlug);
    const admDir = path.resolve(__dirname, '../apps/admin/public/images/products', safeSlug);
    fs.mkdirSync(sfDir, { recursive: true });
    fs.mkdirSync(admDir, { recursive: true });

    // Process using sharp into 1200x1200 WebP + JPEG
    const sharp = require('sharp');
    const metadata = await sharp(imageBuffer).metadata();
    const width = metadata.width || 1200;
    const height = metadata.height || 1200;

    const mainWebp = await sharp(imageBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .webp({ quality: 85, effort: 4 })
      .toBuffer();

    const mainJpg = await sharp(imageBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();

    const cropSize = Math.round(Math.min(width, height) * 0.58);
    const left = Math.round((width - cropSize) / 2);
    const top = Math.round((height - cropSize) / 2);

    const detailWebp = await sharp(imageBuffer)
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .webp({ quality: 85, effort: 4 })
      .toBuffer();

    const detailJpg = await sharp(imageBuffer)
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();

    const lifestyleWebp = await sharp(imageBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .webp({ quality: 85, effort: 4 })
      .toBuffer();

    const lifestyleJpg = await sharp(imageBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();

    const thumbWebp = await sharp(imageBuffer)
      .resize(400, 400, { fit: 'cover', position: 'center' })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();

    const thumbJpg = await sharp(imageBuffer)
      .resize(400, 400, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    const files = [
      { name: 'main.webp', data: mainWebp },
      { name: 'main.jpg', data: mainJpg },
      { name: 'detail.webp', data: detailWebp },
      { name: 'detail.jpg', data: detailJpg },
      { name: 'lifestyle.webp', data: lifestyleWebp },
      { name: 'lifestyle.jpg', data: lifestyleJpg },
      { name: 'thumbnail.webp', data: thumbWebp },
      { name: 'thumbnail.jpg', data: thumbJpg }
    ];

    files.forEach(({ name, data }) => {
      fs.writeFileSync(path.join(sfDir, name), data);
      fs.writeFileSync(path.join(admDir, name), data);
    });

    const mainUrl = `/images/products/${safeSlug}/main.webp`;
    const detailUrl = `/images/products/${safeSlug}/detail.webp`;
    const lifestyleUrl = `/images/products/${safeSlug}/lifestyle.webp`;

    return res.json(successPayload({
      url: mainUrl,
      images: [mainUrl, detailUrl, lifestyleUrl],
      thumbnail: `/images/products/${safeSlug}/thumbnail.webp`,
      message: 'Tải ảnh sản phẩm và tối ưu hóa thành công.'
    }));
  } catch (error) {
    console.error('Lỗi khi tải ảnh sản phẩm:', error);
    return res.status(500).json({ success: false, message: 'Không thể xử lý ảnh: ' + error.message });
  }
});

app.post('/api/v1/admin/products', (req, res) => {
  const payload = req.body || {};
  const product = {
    id: String(payload.id || `prod-admin-${Date.now()}`),
    slug: String(payload.slug || payload.name || `product-${Date.now()}`).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
    category: String(payload.category || 'nhan').trim(),
    name: String(payload.name || 'Sản phẩm mới').trim(),
    material: String(payload.material || 'Ngọc tự nhiên').trim(),
    element: String(payload.element || 'MỘC').trim().toUpperCase(),
    basePrice: Number(payload.basePrice || 0),
    isFeatured: Boolean(payload.isFeatured),
    description: String(payload.description || 'Mô tả sản phẩm mới').trim(),
    images: Array.isArray(payload.images) && payload.images.length ? payload.images : ['/images/products/placeholder-jewelry.svg'],
    needsPhoto: payload.needsPhoto !== undefined ? Boolean(payload.needsPhoto) : true,
    stockQuantity: 0,
    reservedQuantity: 0,
    availableQuantity: 0,
  };

  db.prepare(`
    INSERT INTO products (id, slug, category, name, material, element, base_price, is_featured, description, images, needs_photo, stock_quantity, payload)
    VALUES (@id, @slug, @category, @name, @material, @element, @base_price, @is_featured, @description, @images, @needs_photo, @stock_quantity, @payload)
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
      needs_photo = excluded.needs_photo,
      payload = excluded.payload
  `).run({
    id: product.id,
    slug: product.slug,
    category: product.category,
    name: product.name,
    material: product.material,
    element: product.element,
    base_price: product.basePrice,
    is_featured: product.isFeatured ? 1 : 0,
    description: product.description,
    images: JSON.stringify(product.images),
    needs_photo: product.needsPhoto ? 1 : 0,
    stock_quantity: 0,
    payload: JSON.stringify(product),
  });

  res.status(201).json(successPayload(product));
});

app.patch('/api/v1/admin/products/:id', (req, res) => {
  const existing = db.prepare('SELECT payload FROM products WHERE id = ? OR slug = ?').get(req.params.id, req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  }

  const current = JSON.parse(existing.payload);
  const next = { ...current, ...req.body };
  if (next.slug && typeof next.slug === 'string') {
    next.slug = String(next.slug).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }

  const needsPhotoNum = next.needsPhoto !== undefined ? (next.needsPhoto ? 1 : 0) : (next.needs_photo !== undefined ? (next.needs_photo ? 1 : 0) : (current.needsPhoto ? 1 : 0));
  next.needsPhoto = Boolean(needsPhotoNum);
  next.needs_photo = needsPhotoNum;
  next.isIllustration = Boolean(needsPhotoNum);
  const inventory = getProducts().find((product) => product.id === current.id);
  next.stockQuantity = inventory?.stockQuantity || 0;
  next.reservedQuantity = inventory?.reservedQuantity || 0;
  next.availableQuantity = inventory?.availableQuantity || 0;

  db.prepare(`
    UPDATE products
    SET slug = ?, category = ?, name = ?, material = ?, element = ?, base_price = ?, is_featured = ?, description = ?, images = ?, needs_photo = ?, payload = ?
    WHERE id = ? OR slug = ?
  `).run(
    next.slug || current.slug,
    next.category || current.category,
    next.name || current.name,
    next.material || current.material,
    String(next.element || current.element || 'MỘC').toUpperCase(),
    Number(next.basePrice || current.basePrice || 0),
    next.isFeatured === undefined ? Number(Boolean(current.isFeatured)) : Number(Boolean(next.isFeatured)),
    next.description || current.description,
    JSON.stringify(Array.isArray(next.images) ? next.images : current.images || []),
    needsPhotoNum,
    JSON.stringify(next),
    current.id,
    current.slug,
  );

  res.json(successPayload(next));
});

function requireInventoryAdmin(req, res) {
  if (!['admin', 'super_admin'].includes(req.admin?.role)) {
    res.status(403).json({ success: false, message: 'Chỉ quản trị viên mới được phép điều chỉnh và xem lịch sử tồn kho.' });
    return false;
  }
  return true;
}

app.post('/api/v1/admin/products/:id/stock-adjustments', (req, res) => {
  if (!requireInventoryAdmin(req, res)) return;
  const product = db.prepare('SELECT id FROM products WHERE id = ? OR slug = ?')
    .get(req.params.id, req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });

  const variantId = String(req.body?.variantId || '').trim() || null;
  const stockQuantity = Number(req.body?.stockQuantity);
  const reason = String(req.body?.reason || '').trim();
  if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
    return res.status(400).json({ success: false, message: 'Số lượng tồn kho phải là số nguyên không âm.' });
  }
  if (!reason) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập lý do điều chỉnh tồn kho.' });
  }

  const target = getInventoryTarget(product.id, variantId);
  if (!target) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm hoặc biến thể đang bán.' });
  const table = variantId ? 'product_variants' : 'products';
  const reservedQuantity = getReservedQuantity(product.id, variantId);
  if (stockQuantity < reservedQuantity) {
    return res.status(409).json({ success: false, message: 'Số lượng tồn không thể thấp hơn số lượng đang giữ chỗ.' });
  }
  const difference = stockQuantity - Number(target.stock_quantity);
  if (difference === 0) {
    return res.status(400).json({ success: false, message: 'Số lượng tồn kho không thay đổi.' });
  }

  const adminName = req.admin?.fullName || req.admin?.username || 'Quản trị viên';
  db.exec('BEGIN IMMEDIATE');
  try {
    const updated = db.prepare(`
      UPDATE ${table}
      SET stock_quantity = ?
      WHERE id = ? AND ? >= COALESCE((
        SELECT SUM(quantity) FROM stock_reservations
        WHERE product_id = ? AND status = 'RESERVED'
          AND ((variant_id = ?) OR (variant_id IS NULL AND ? IS NULL))
      ), 0)
    `).run(stockQuantity, target.id, stockQuantity, product.id, variantId, variantId);
    if (updated.changes !== 1) {
      db.exec('ROLLBACK');
      return res.status(409).json({ success: false, message: 'Tồn kho đã thay đổi hoặc thấp hơn số lượng đang giữ chỗ. Vui lòng tải lại.' });
    }

    recordInventoryMovement({
      productId: product.id,
      variantId,
      type: 'ADJUSTMENT',
      quantity: difference,
      stockAfter: stockQuantity,
      reason,
      createdBy: adminName,
    });
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${crypto.randomUUID()}`,
      req.admin?.username || 'admin',
      adminName,
      'ĐIỀU CHỈNH TỒN KHO SẢN PHẨM',
      'PRODUCT',
      product.id,
      `Tồn kho đổi từ ${target.stock_quantity} thành ${stockQuantity}. Lý do: ${reason}`,
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    console.error('[INVENTORY] Không thể điều chỉnh tồn kho:', error);
    return res.status(500).json({ success: false, message: 'Không thể lưu điều chỉnh tồn kho.' });
  }

  res.json(successPayload({
    productId: product.id,
    variantId,
    stockQuantity,
    reservedQuantity,
    availableQuantity: stockQuantity - reservedQuantity,
  }));
});

app.get('/api/v1/admin/products/:id/inventory-movements', (req, res) => {
  if (!requireInventoryAdmin(req, res)) return;
  const product = db.prepare('SELECT id FROM products WHERE id = ? OR slug = ?')
    .get(req.params.id, req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
  const variantId = String(req.query.variantId || '').trim() || null;
  const rows = variantId
    ? db.prepare('SELECT * FROM inventory_movements WHERE product_id = ? AND variant_id = ? ORDER BY created_at DESC LIMIT 100').all(product.id, variantId)
    : db.prepare('SELECT * FROM inventory_movements WHERE product_id = ? ORDER BY created_at DESC LIMIT 100').all(product.id);
  return res.json(successPayload(rows));
});

app.delete('/api/v1/admin/products/:id', (req, res) => {
  const result = db.prepare('DELETE FROM products WHERE id = ? OR slug = ?').run(req.params.id, req.params.id);
  if (!result.changes) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm cần xóa.' });
  }

  res.json(successPayload({ deletedId: req.params.id, deleted: true }));
});

app.post('/api/v1/customizer/calculate', (req, res) => {
  const { wristSizeMm = 160, beadSizeMm = 8, primaryStoneId = 'default' } = req.body || {};
  const beadCount = Math.max(12, Math.round((Number(wristSizeMm) + 16) / Number(beadSizeMm || 8)));
  const estimated = beadCount * 35000;

  res.json(successPayload({
    wristSizeMm: Number(wristSizeMm),
    beadSizeMm: Number(beadSizeMm),
    primaryStoneId,
    beadCount,
    estimatedPrice: estimated,
    message: 'Đã tính toán theo kích thước cổ tay và viên đá chọn trước.',
  }));
});

app.post('/api/v1/recommendations', (req, res) => {
  const { goal = 'tinh thần', preferredElement = 'WOOD', budget = 2000000 } = req.body || {};
  const recommendedProducts = getProducts().filter((product) => Number(product.basePrice || 0) <= Number(budget) + 2000000).slice(0, 4);

  res.json(successPayload({
    goal,
    preferredElement,
    budget,
    recommendations: recommendedProducts,
  }));
});

db.exec(`
  CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS vouchers (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    discount_type TEXT NOT NULL DEFAULT 'PERCENT',
    discount_value INTEGER NOT NULL,
    min_order_value INTEGER NOT NULL DEFAULT 500000,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    order_id TEXT,
    email_sent INTEGER NOT NULL DEFAULT 0,
    email_sent_at TEXT,
    error_message TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_vouchers_code ON vouchers(code);
  CREATE INDEX IF NOT EXISTS idx_vouchers_email ON vouchers(email);
`);

try { db.exec('ALTER TABLE vouchers ADD COLUMN email_sent INTEGER NOT NULL DEFAULT 0;'); } catch (e) {}
try { db.exec('ALTER TABLE vouchers ADD COLUMN email_sent_at TEXT;'); } catch (e) {}
try { db.exec('ALTER TABLE vouchers ADD COLUMN error_message TEXT;'); } catch (e) {}

async function handleNewsletterSubscription(req, res) {
  // 1. Honeypot check chống spam bot
  if (req.body?.hp_check || req.body?.website || req.body?.website_check || req.body?.nickname) {
    return res.status(200).json(successPayload({
      email: '',
      message: 'Đăng ký thành công! Mã ưu đãi đã được gửi đến email của bạn. Vui lòng kiểm tra cả hộp thư Spam/Quảng cáo.',
    }));
  }

  // 2. Email normalization & validation
  const email = String(req.body?.email || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập email hợp lệ' });
  }

  try {
    // 3. Duplicate check: Nếu đã gửi thành công mã cho email này trước đó thì không gửi lại
    const existing = db.prepare('SELECT * FROM vouchers WHERE email = ?').get(email);
    if (existing && existing.email_sent === 1) {
      return res.status(200).json({
        success: false,
        alreadySubscribed: true,
        message: 'Email này đã nhận mã ưu đãi trước đó.',
      });
    }

    // 4. Rate limit (tối đa 5 lượt phát sinh voucher mới / IP / giờ)
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || '127.0.0.1';
    if (!checkNewsletterRateLimit(clientIp)) {
      return res.status(429).json({
        success: false,
        message: 'Bạn đã gửi yêu cầu quá nhiều lần. Vui lòng thử lại sau.',
      });
    }

    // 5. Generate secure voucher
    let voucherCode = generateVoucherCode();
    let tries = 0;
    while (tries < 10) {
      const clash = db.prepare('SELECT id FROM vouchers WHERE code = ?').get(voucherCode);
      if (!clash) break;
      voucherCode = generateVoucherCode();
      tries++;
    }

    const tier = pickRandomDiscount();
    const discountValue = tier.value;
    const discountType = tier.type || 'PERCENT';
    const minOrderValue = 500000;
    const expiresAt = calculateExpiryDate(30);
    let voucherId = 'vouch-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex');

    // Lưu vào database TRƯỚC KHI gửi email (email_sent = 0)
    if (existing && !existing.email_sent) {
      voucherId = existing.id;
      db.prepare(`
        UPDATE vouchers
        SET code = ?, discount_type = ?, discount_value = ?, min_order_value = ?, status = 'ACTIVE', expires_at = ?, email_sent = 0, error_message = NULL
        WHERE id = ?
      `).run(voucherCode, discountType, discountValue, minOrderValue, expiresAt, existing.id);
    } else {
      db.prepare(`
        INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent)
        VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, 0)
      `).run(voucherId, voucherCode, email, discountType, discountValue, minOrderValue, expiresAt);
    }

    // 6. Thực hiện gửi email
    try {
      await sendVoucherEmail({
        email,
        voucherCode,
        discountValue,
        minOrderValue,
        expiresAt,
      });

      // Chỉ đánh dấu "đã gửi" (email_sent = 1) khi gửi email thành công!
      db.prepare(`
        UPDATE vouchers
        SET email_sent = 1, email_sent_at = CURRENT_TIMESTAMP, error_message = NULL
        WHERE id = ?
      `).run(voucherId);

      // Cập nhật danh sách người đăng ký nhận tin
      const subId = 'sub-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex');
      db.prepare(`
        INSERT OR IGNORE INTO newsletter_subscribers (id, email)
        VALUES (?, ?)
      `).run(subId, email);

      console.log(`[NEWSLETTER] Đã gửi mã ưu đãi ${voucherCode} (-${discountValue}%) thành công tới ${email}`);

      // 7. Phản hồi thành công (tuyệt đối không để lộ mã voucher trong JSON client)
      return res.status(201).json({
        success: true,
        message: 'Đăng ký thành công! Mã ưu đãi đã được gửi đến email của bạn. Vui lòng kiểm tra cả hộp thư Spam/Quảng cáo.',
      });
    } catch (mailError) {
      console.error(`[EMAIL SENDING ERROR] Lỗi gửi email mã ưu đãi tới ${email}:`, mailError);
      db.prepare(`
        UPDATE vouchers
        SET email_sent = 0, error_message = ?
        WHERE id = ?
      `).run(mailError.message || String(mailError), voucherId);

      return res.status(500).json({
        success: false,
        message: 'Gửi không thành công, vui lòng thử lại sau.',
      });
    }
  } catch (err) {
    console.error('Newsletter subscription error:', err);
    return res.status(500).json({
      success: false,
      message: 'Gửi không thành công, vui lòng thử lại sau.',
    });
  }
}

app.post('/api/v1/newsletter/subscribe', handleNewsletterSubscription);
if (process.env.NODE_ENV !== 'production') {
  app.post('/api/v1/test/reset-rate-limit', (req, res) => {
    resetNewsletterRateLimit();
    res.json({ success: true, message: 'Đã xóa bộ đệm giới hạn tần suất' });
  });
}
app.post('/api/v1/newsletter', handleNewsletterSubscription);

app.get('/api/v1/admin/vouchers', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM vouchers ORDER BY issued_at DESC').all();
    res.json(successPayload(rows));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── CONSULTATION ANALYTICS & FENG SHUI TRACKING ────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS consultation_analytics (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    birth_year INTEGER NOT NULL,
    birth_date TEXT,
    lunar_year INTEGER,
    can_chi TEXT,
    element TEXT NOT NULL,
    wish TEXT,
    recipient TEXT,
    completed_step INTEGER NOT NULL DEFAULT 1,
    is_completed INTEGER NOT NULL DEFAULT 0,
    recommended_products TEXT,
    clicked_product_id TEXT,
    voucher_copied INTEGER DEFAULT 0,
    card_downloaded INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_consultation_created ON consultation_analytics(created_at);
  CREATE TABLE IF NOT EXISTS personality_quiz_analytics (
    session_id TEXT PRIMARY KEY,
    completed_questions INTEGER NOT NULL DEFAULT 0,
    is_completed INTEGER NOT NULL DEFAULT 0,
    persona TEXT,
    recommended_products TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_personality_quiz_created ON personality_quiz_analytics(created_at);
`);

async function requireAnalyticsAdmin(req, res, next) {
  const sessionToken = readCookie(req, 'pts_admin_session');
  if (!sessionToken) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
  }
  const origin = req.get('origin');
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({ success: false, message: 'Nguồn yêu cầu không được phép.' });
  }

  try {
    const response = await fetch(`${ADMIN_AUTH_API_URL}/admin/session`, {
      headers: { cookie: `pts_admin_session=${encodeURIComponent(sessionToken)}` },
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401) {
      return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập quản trị.' });
    }
    if (!response.ok) {
      console.error(`Dịch vụ xác minh phiên quản trị trả về mã ${response.status}.`);
      return res.status(503).json({ success: false, message: 'Không thể xác minh phiên quản trị lúc này.' });
    }
    const sessionData = (await response.json()).data;
    if (!sessionData?.id || !['super_admin', 'admin'].includes(sessionData.role)) {
      return res.status(sessionData?.id ? 403 : 401).json({
        success: false,
        message: sessionData?.id ? 'Bạn không có quyền truy cập trang này.' : 'Vui lòng đăng nhập quản trị.',
      });
    }
    req.admin = sessionData;
    return next();
  } catch (error) {
    console.error('Không thể xác minh quyền xem báo cáo quản trị:', error);
    return res.status(503).json({ success: false, message: 'Không thể xác minh phiên quản trị lúc này.' });
  }
}

app.post('/api/v1/analytics/personality-quiz', (req, res) => {
  try {
    const {
      sessionId,
      completedQuestions,
      isCompleted = false,
      persona,
      recommendedProducts,
    } = req.body || {};
    if (
      typeof sessionId !== 'string' ||
      sessionId.length < 8 ||
      sessionId.length > 128 ||
      !Number.isInteger(completedQuestions) ||
      completedQuestions < 0 ||
      completedQuestions > 9
    ) {
      return res.status(400).json({ success: false, message: 'Dữ liệu tiến độ trắc nghiệm không hợp lệ.' });
    }
    const allowedPersonas = ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'];
    const safePersona = allowedPersonas.includes(persona) ? persona : null;
    const safeProducts = Array.isArray(recommendedProducts)
      ? recommendedProducts.filter((id) => typeof id === 'string' && id.length <= 100).slice(0, 20)
      : null;
    if (isCompleted && (!safePersona || !safeProducts)) {
      return res.status(400).json({ success: false, message: 'Thiếu dữ liệu kết quả trắc nghiệm.' });
    }

    db.prepare(`
      INSERT INTO personality_quiz_analytics (
        session_id, completed_questions, is_completed, persona, recommended_products
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        completed_questions = MAX(personality_quiz_analytics.completed_questions, excluded.completed_questions),
        is_completed = MAX(personality_quiz_analytics.is_completed, excluded.is_completed),
        persona = COALESCE(excluded.persona, personality_quiz_analytics.persona),
        recommended_products = COALESCE(excluded.recommended_products, personality_quiz_analytics.recommended_products),
        updated_at = CURRENT_TIMESTAMP
    `).run(
      sessionId,
      completedQuestions,
      isCompleted ? 1 : 0,
      safePersona,
      safeProducts ? JSON.stringify(safeProducts) : null,
    );
    return res.status(202).json(successPayload({ accepted: true }));
  } catch (error) {
    console.error('Không thể ghi nhận tiến độ trắc nghiệm phong thủy:', error);
    return res.status(500).json({ success: false, message: 'Không thể ghi nhận tiến độ trắc nghiệm.' });
  }
});

app.post('/api/v1/analytics/consultations', (req, res) => {
  try {
    const {
      sessionId,
      element,
      wish,
      completedStep = 1,
      isCompleted = 0,
      recommendedProducts = [],
      clickedProductId,
      voucherCopied = 0,
      cardDownloaded = 0,
    } = req.body || {};

    const sid = sessionId || 'sess-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex');
    const existing = db.prepare('SELECT id FROM consultation_analytics WHERE session_id = ?').get(sid);

    if (existing) {
      db.prepare(`
        UPDATE consultation_analytics
        SET birth_year = 0,
            birth_date = NULL,
            lunar_year = NULL,
            can_chi = NULL,
            element = COALESCE(?, element),
            wish = COALESCE(?, wish),
            recipient = NULL,
            completed_step = MAX(completed_step, ?),
            is_completed = MAX(is_completed, ?),
            recommended_products = COALESCE(?, recommended_products),
            clicked_product_id = COALESCE(?, clicked_product_id),
            voucher_copied = MAX(voucher_copied, ?),
            card_downloaded = MAX(card_downloaded, ?)
        WHERE id = ?
      `).run(
        element, wish,
        completedStep, isCompleted ? 1 : 0,
        Array.isArray(recommendedProducts) ? JSON.stringify(recommendedProducts) : null,
        clickedProductId, voucherCopied ? 1 : 0, cardDownloaded ? 1 : 0,
        existing.id
      );
      return res.json(successPayload({ id: existing.id, sessionId: sid }));
    } else {
      const id = 'cons-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex');
      db.prepare(`
        INSERT INTO consultation_analytics (
          id, session_id, birth_year, birth_date, lunar_year, can_chi, element, wish, recipient,
          completed_step, is_completed, recommended_products, clicked_product_id, voucher_copied, card_downloaded
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
          id, sid, 0, null, null, null,
          element || 'WOOD', wish || null, null,
        completedStep, isCompleted ? 1 : 0,
        Array.isArray(recommendedProducts) ? JSON.stringify(recommendedProducts) : null,
        clickedProductId || null, voucherCopied ? 1 : 0, cardDownloaded ? 1 : 0
      );
      return res.status(201).json(successPayload({ id, sessionId: sid }));
    }
  } catch (err) {
    console.error('Error logging consultation analytics:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/v1/analytics/consultations', requireAnalyticsAdmin, (req, res) => {
  try {
    const total = db.prepare('SELECT count(*) as count FROM consultation_analytics').get()?.count || 0;
    const completed = db.prepare('SELECT count(*) as count FROM consultation_analytics WHERE is_completed = 1').get()?.count || 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const elementRows = db.prepare('SELECT element, count(*) as count FROM consultation_analytics WHERE element IS NOT NULL GROUP BY element ORDER BY count DESC').all();
    const wishRows = db.prepare('SELECT wish, count(*) as count FROM consultation_analytics WHERE wish IS NOT NULL GROUP BY wish ORDER BY count DESC').all();
    const vouchersCopied = db.prepare('SELECT count(*) as count FROM consultation_analytics WHERE voucher_copied = 1').get()?.count || 0;
    const cardsDownloaded = db.prepare('SELECT count(*) as count FROM consultation_analytics WHERE card_downloaded = 1').get()?.count || 0;
    const recentRows = db.prepare(`
      SELECT id, element, wish, completed_step, is_completed, voucher_copied, card_downloaded, created_at
      FROM consultation_analytics
      ORDER BY created_at DESC
      LIMIT 30
    `).all();

    res.json(successPayload({
      totalSessions: total,
      completedSessions: completed,
      completionRate,
      vouchersCopied,
      cardsDownloaded,
      elements: elementRows,
      wishes: wishRows,
      recent: recentRows,
    }));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/v1/analytics/personality-quiz', requireAnalyticsAdmin, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT completed_questions, is_completed, persona, recommended_products
      FROM personality_quiz_analytics
    `).all();
    const completionByQuestion = Array.from({ length: 9 }, (_, index) => {
      const question = index + 1;
      return {
        question,
        count: rows.filter((row) => row.completed_questions >= question).length,
      };
    });
    const personas = {};
    const products = {};
    for (const row of rows) {
      if (row.is_completed && row.persona) {
        personas[row.persona] = (personas[row.persona] || 0) + 1;
      }
      if (row.is_completed && row.recommended_products) {
        try {
          const ids = JSON.parse(row.recommended_products);
          if (Array.isArray(ids)) {
            for (const id of ids) {
              if (typeof id === 'string') products[id] = (products[id] || 0) + 1;
            }
          }
        } catch (error) {
          console.error('Bỏ qua danh sách sản phẩm trắc nghiệm không hợp lệ:', error);
        }
      }
    }
    const completedSessions = rows.filter((row) => row.is_completed).length;
    const recommendedProducts = Object.entries(products)
      .map(([productId, count]) => ({ productId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
    return res.json(successPayload({
      totalSessions: rows.length,
      completedSessions,
      completionByQuestion,
      personas: Object.entries(personas).map(([persona, count]) => ({ persona, count })),
      recommendedProducts,
    }));
  } catch (error) {
    console.error('Không thể tổng hợp báo cáo trắc nghiệm phong thủy:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải báo cáo trắc nghiệm.' });
  }
});

app.get('/api/v1/emails/preview/latest', (req, res) => {
  const previewPath = path.resolve(__dirname, 'data/emails/latest.html');
  if (fs.existsSync(previewPath)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.sendFile(previewPath);
  }
  res.status(404).send('Chưa có email nào được tạo.');
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ success: false, message: error.message || 'Internal server error' });
});

const server = app.listen(PORT, () => {
  console.log(`ZENORA server listening on http://localhost:${PORT}`);
});

// Hỗ trợ đồng thời cổng 4000 cho Cloudflare Tunnel (chỉ mở ở local development)
if (process.env.NODE_ENV !== 'test' && process.env.NODE_ENV !== 'production') {
  try {
    const http = require('node:http');
    const server4000 = http.createServer(app);
    server4000.listen(4000, () => {
      console.log(`[SERVER] Đã mở thêm cổng http://localhost:4000 cho Cloudflare Tunnel`);
    });
    server4000.on('error', (err) => {
      console.warn(`[SERVER] Cổng phụ 4000: ${err.message}`);
    });
  } catch (e) {
    console.warn('[SERVER] Không thể mở cổng 4000:', e.message);
  }
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' || err.code === 'EACCES') {
    console.warn(`[SERVER] Cổng ${PORT} bị xung đột (${err.code}), đang thử cổng dự phòng 4089...`);
    app.listen(4089, () => {
      console.log(`ZENORA server listening on fallback port http://localhost:4089`);
    });
  } else {
    console.error('[SERVER] Lỗi khởi động máy chủ:', err);
  }
});
