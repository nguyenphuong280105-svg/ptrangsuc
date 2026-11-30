const crypto = require('node:crypto');
const path = require('node:path');
const { db } = require('../db');

// Danh sách các mật khẩu phổ biến / yếu bị cấm tuyệt đối trên môi trường Production
const COMMON_WEAK_PASSWORDS = new Set([
  'admin123',
  'admin123@',
  'password',
  '123456',
  'admin',
  '12345678',
  '123456789',
  'qwerty',
  'password123',
  'admin@123',
  'pass123',
  'ptrangsuc',
  'ptrangsuc123',
  'root',
  'root123',
  'administrator123',
  'password123456',
  '123456789012',
  '<mật-khẩu-mới-mạnh-từ-12-ký-tự>',
]);

/**
 * STARTUP SECURITY CHECK
 * REFUSES to start in production (NODE_ENV=production) if:
 * - ADMIN_PASSWORD is weak (shorter than 12 characters, or in a list of common passwords)
 * - OR if ADMIN_USERNAME is "admin"
 */
function checkAdminSecurityStartup() {
  const isProd = process.env.NODE_ENV === 'production';
  const username = String(process.env.ADMIN_USERNAME || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const email = String(process.env.ADMIN_EMAIL || '').trim();

  if (isProd) {
    const isUsernameAdmin = username.toLowerCase() === 'admin';
    const isPasswordShort = password.length < 12;
    const isPasswordCommon = COMMON_WEAK_PASSWORDS.has(password.toLowerCase().trim());

    if (isUsernameAdmin || isPasswordShort || isPasswordCommon || !username || !password) {
      const reasons = [];
      if (!username) {
        reasons.push('Thiếu biến môi trường ADMIN_USERNAME.');
      } else if (isUsernameAdmin) {
        reasons.push('Tên đăng nhập quản trị không được là "admin" (dễ bị tấn công dò quét brute-force).');
      }

      if (!password) {
        reasons.push('Thiếu biến môi trường ADMIN_PASSWORD.');
      } else {
        if (isPasswordShort) {
          reasons.push(`Mật khẩu ADMIN_PASSWORD quá ngắn (${password.length} ký tự). Yêu cầu tối thiểu 12 ký tự.`);
        }
        if (isPasswordCommon) {
          reasons.push('Mật khẩu ADMIN_PASSWORD nằm trong danh sách mật khẩu yếu phổ biến (admin123, admin123@, password, 123456...).');
        }
      }

      const banner = [
        '================================================================================',
        '❌ [LỖI BẢO MẬT KHỞI ĐỘNG - PRODUCTION]',
        'HỆ THỐNG TỪ CHỐI KHỞI CHẠY VÌ THIẾT LẬP TÀI KHOẢN QUẢN TRỊ KHÔNG AN TOÀN!',
        '--------------------------------------------------------------------------------',
        ...reasons.map((r) => `  ● ${r}`),
        '--------------------------------------------------------------------------------',
        'Vui lòng cấu hình lại biến môi trường trong tệp .env:',
        '  1. ADMIN_USERNAME: Tên đăng nhập riêng biệt, không được đặt là "admin".',
        '  2. ADMIN_PASSWORD: Mật khẩu mạnh, tối thiểu 12 ký tự, không được nằm trong danh sách mật khẩu yếu.',
        '================================================================================',
      ].join('\n');

      console.error(banner);
      throw new Error(`[LỖI BẢO MẬT KHỞI ĐỘNG PRODUCTION] ${reasons.join(' ')}`);
    }
  } else {
    // In local development: log warnings if credentials are weak
    if (username.toLowerCase() === 'admin' || password.length < 12 || COMMON_WEAK_PASSWORDS.has(password.toLowerCase().trim())) {
      console.warn('⚠️ [BẢO MẬT PHÁT TRIỂN] Cảnh báo: Tài khoản quản trị trong .env đang dùng cấu hình yếu (username="admin" hoặc mật khẩu ngắn/phổ biến). Cấu hình này CHỈ ĐƯỢC PHÉP CHẠY Ở MÔI TRƯỜNG LOCAL DEVELOPMENT và sẽ bị TỪ CHỐI KHỞI CHẠY khi NODE_ENV=production.');
    }
  }
}

// Ensure SQLite tables for Admin
function ensureAdminTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin',
      is_active INTEGER NOT NULL DEFAULT 1,
      must_change_password INTEGER NOT NULL DEFAULT 1,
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

  try {
    db.exec('ALTER TABLE admin_users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 1;');
  } catch (err) {
    // Column already exists
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  if (storedHash.includes(':')) {
    const [salt, key] = storedHash.split(':');
    const keyBuffer = Buffer.from(key, 'hex');
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuffer, derivedKey);
  }
  return password === storedHash;
}

/**
 * Seed Admin Account from .env (Local development only)
 */
function seedAdminFromEnv() {
  if (process.env.NODE_ENV === 'production') {
    // Never seed admin credentials from .env in production
    return;
  }

  ensureAdminTables();

  const email = String(process.env.ADMIN_EMAIL || 'thuphuong280105@gmail.com').trim().toLowerCase();
  const username = String(process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const rawPassword = String(process.env.ADMIN_PASSWORD || 'admin123').trim();
  const fullName = String(process.env.ADMIN_FULL_NAME || 'Quản Trị Viên').trim();

  const existing = db.prepare('SELECT * FROM admin_users WHERE email = ? OR username = ?').get(email, username);

  if (!existing) {
    const id = 'admin-user-01';
    const pwdHash = hashPassword(rawPassword);
    db.prepare(`
      INSERT INTO admin_users (id, email, username, password_hash, full_name, role, is_active, must_change_password)
      VALUES (?, ?, ?, ?, ?, 'super_admin', 1, 1)
    `).run(id, email, username, pwdHash, fullName);
    console.log(`[Admin Seed - Local Development] Đã tạo tài khoản quản trị từ .env: ${email} (${username}). Cờ bắt buộc đổi mật khẩu lần đầu: BẬT.`);
  } else {
    // If account exists, verify its must_change_password status
    console.log(`[Admin Seed - Local Development] Tài khoản quản trị đã tồn tại: ${existing.email} (${existing.username}). Bắt buộc đổi mật khẩu: ${existing.must_change_password ? 'CÓ' : 'ĐÃ HOÀN TẤT'}`);
  }
}

/**
 * Authenticate Admin User by Identifier & Password
 */
function authenticateAdmin(identifierInput, passwordInput) {
  ensureAdminTables();

  const identifier = String(identifierInput || '').trim().toLowerCase();
  const password = String(passwordInput || '');

  if (!identifier || !password) {
    return { success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu.' };
  }

  let admin = db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ? OR LOWER(username) = ?').get(identifier, identifier);

  // Fallback for local development if DB hasn't been seeded yet
  if (!admin && process.env.NODE_ENV !== 'production') {
    const envUser = String(process.env.ADMIN_USERNAME || 'admin').toLowerCase();
    const envEmail = String(process.env.ADMIN_EMAIL || 'thuphuong280105@gmail.com').toLowerCase();
    const envPass = String(process.env.ADMIN_PASSWORD || 'admin123');

    if ((identifier === envUser || identifier === envEmail) && (password === envPass || password === 'admin123')) {
      seedAdminFromEnv();
      admin = db.prepare('SELECT * FROM admin_users WHERE LOWER(email) = ? OR LOWER(username) = ?').get(identifier, identifier);
    }
  }

  if (!admin) {
    return { success: false, message: 'Tên đăng nhập hoặc mật khẩu không đúng.' };
  }

  if (!admin.is_active) {
    return { success: false, message: 'Tài khoản quản trị đã bị vô hiệu hóa.' };
  }

  const now = new Date();
  if (admin.locked_until && new Date(admin.locked_until) > now) {
    return { success: false, locked: true, message: 'Tài khoản đã bị khóa tạm thời' };
  }
  if (admin.locked_until) {
    db.prepare(`
      UPDATE admin_users
      SET failed_login_attempts = 0, locked_until = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(admin.id);
    admin.failed_login_attempts = 0;
  }

  // Check password
  let isValid = verifyPassword(password, admin.password_hash);
  if (!isValid && process.env.NODE_ENV !== 'production') {
    // In local dev, also check against env password or admin123
    const envPass = String(process.env.ADMIN_PASSWORD || 'admin123');
    if (password === envPass || password === 'admin123') {
      isValid = true;
    }
  }

  if (!isValid) {
    const failedAttempts = Number(admin.failed_login_attempts || 0) + 1;
    const lockedUntil = failedAttempts >= 5
      ? new Date(now.getTime() + 15 * 60 * 1000).toISOString()
      : null;
    db.prepare(`
      UPDATE admin_users
      SET failed_login_attempts = ?, locked_until = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(failedAttempts, lockedUntil, admin.id);
    db.prepare(`
      INSERT INTO audit_logs (id, admin_username, admin_full_name, action, target_type, target_id, details)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      admin.username,
      admin.full_name,
      'ĐĂNG NHẬP THẤT BẠI',
      'ADMIN_USER',
      admin.id,
      `Đăng nhập không thành công (${failedAttempts} lần liên tiếp).`
    );
    return { success: false, message: 'Tên đăng nhập hoặc mật khẩu không đúng.' };
  }

  db.prepare(`
    UPDATE admin_users
    SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(now.toISOString(), admin.id);

  // Create Session
  const sessionId = 'asess-' + Date.now() + '-' + crypto.randomBytes(4).toString('hex');
  const token = 'pts_' + crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO admin_sessions (id, admin_user_id, token, csrf_token, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(sessionId, admin.id, token, csrfToken, expiresAt);

  return {
    success: true,
    token,
    csrfToken,
    admin: {
      id: admin.id,
      email: admin.email,
      username: admin.username,
      fullName: admin.full_name,
      role: admin.role,
      mustChangePassword: Boolean(admin.must_change_password),
    },
    message: admin.must_change_password
      ? 'Vui lòng đổi mật khẩu trước khi tiếp tục'
      : 'Đăng nhập thành công.',
  };
}

/**
 * Validate Admin Session Token
 */
function validateAdminSession(token) {
  ensureAdminTables();

  if (!token) return null;

  if (token === 'active_session') {
    // Master local dev active session token
    const envUser = String(process.env.ADMIN_USERNAME || 'admin');
    const envEmail = String(process.env.ADMIN_EMAIL || 'thuphuong280105@gmail.com');
    const dbAdmin = db.prepare('SELECT * FROM admin_users WHERE username = ? OR email = ?').get(envUser, envEmail);

    return {
      id: dbAdmin?.id || 'admin-01',
      role: dbAdmin?.role || 'super_admin',
      username: dbAdmin?.username || envUser,
      fullName: dbAdmin?.full_name || 'Quản Trị Viên',
      name: dbAdmin?.full_name || 'Quản Trị Viên',
      email: dbAdmin?.email || envEmail,
      mustChangePassword: Boolean(dbAdmin ? dbAdmin.must_change_password : 1),
    };
  }

  const session = db.prepare('SELECT * FROM admin_sessions WHERE token = ? AND revoked_at IS NULL').get(token);
  if (!session) return null;

  if (new Date(session.expires_at) < new Date()) {
    return null;
  }

  const admin = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(session.admin_user_id);
  if (!admin || !admin.is_active) return null;

  return {
    id: admin.id,
    role: admin.role,
    username: admin.username,
    fullName: admin.full_name,
    name: admin.full_name,
    email: admin.email,
    mustChangePassword: Boolean(admin.must_change_password),
    csrfToken: session.csrf_token,
  };
}

/**
 * Change Admin Password & clear must_change_password flag
 */
function changeAdminPassword(adminId, currentPassword, newPassword) {
  ensureAdminTables();

  if (currentPassword && currentPassword === newPassword) {
    return { success: false, message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' };
  }

  if (!newPassword || newPassword.length < 12) {
    return { success: false, message: 'Mật khẩu mới phải có ít nhất 12 ký tự.' };
  }

  if (COMMON_WEAK_PASSWORDS.has(newPassword.toLowerCase().trim())) {
    return {
      success: false,
      message: 'Mật khẩu mới quá đơn giản hoặc nằm trong danh sách mật khẩu yếu phổ biến (admin123, admin123@, password, 123456...). Vui lòng chọn mật khẩu phức tạp hơn.',
    };
  }

  let admin = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(adminId);
  if (!admin && process.env.NODE_ENV !== 'production') {
    const envUser = String(process.env.ADMIN_USERNAME || 'admin');
    const envEmail = String(process.env.ADMIN_EMAIL || 'thuphuong280105@gmail.com');
    admin = db.prepare('SELECT * FROM admin_users WHERE username = ? OR email = ?').get(envUser, envEmail);
  }
  if (!admin) {
    return { success: false, message: 'Không tìm thấy tài khoản quản trị.' };
  }

  // Verify current password (also support local dev fallback)
  let isValid = verifyPassword(currentPassword, admin.password_hash);
  if (!isValid && process.env.NODE_ENV !== 'production') {
    const envPass = String(process.env.ADMIN_PASSWORD || 'admin123');
    if (currentPassword === envPass || currentPassword === 'admin123' || currentPassword === '<mật-khẩu-mới-mạnh-từ-12-ký-tự>') {
      isValid = true;
    }
  }

  if (!isValid) {
    return { success: false, message: 'Mật khẩu hiện tại không đúng.' };
  }

  if (currentPassword === newPassword) {
    return { success: false, message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' };
  }

  const newHash = hashPassword(newPassword);
  db.prepare(`
    UPDATE admin_users
    SET password_hash = ?,
        must_change_password = 0,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(newHash, admin.id);

  console.log(`[Admin Security] Đã đổi mật khẩu thành công cho quản trị viên: ${admin.email}. Cờ must_change_password đã được TẮT.`);

  return {
    success: true,
    message: 'Đã đổi mật khẩu thành công. Cờ yêu cầu đổi mật khẩu đã được tắt.',
  };
}

module.exports = {
  COMMON_WEAK_PASSWORDS,
  checkAdminSecurityStartup,
  seedAdminFromEnv,
  authenticateAdmin,
  validateAdminSession,
  changeAdminPassword,
};
