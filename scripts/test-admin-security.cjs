const assert = require('node:assert');
const path = require('node:path');
const {
  COMMON_WEAK_PASSWORDS,
  checkAdminSecurityStartup,
  seedAdminFromEnv,
  authenticateAdmin,
  validateAdminSession,
  changeAdminPassword,
} = require('../server/services/admin-auth');
const { db } = require('../server/db');

console.log('======================================================================');
console.log('🧪 BẮT ĐẦU KIỂM THỬ BẢO MẬT KHỞI ĐỘNG VÀ ĐỔI MẬT KHẨU QUẢN TRỊ VIÊN');
console.log('======================================================================\n');

let testsPassed = 0;
let testsTotal = 0;

function runTest(name, fn) {
  testsTotal++;
  try {
    fn();
    console.log(`✅ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Lỗi: ${err.message}\n`);
  }
}

// -----------------------------------------------------------------------------
// TEST SUITE 1: PRODUCTION STARTUP SECURITY CHECKS
// -----------------------------------------------------------------------------
console.log('--- TEST SUITE 1: TỪ CHỐI KHỞI ĐỘNG TRÊN PRODUCTION KHI CẤU HÌNH YẾU ---');

// Backup environment variables
const origEnv = { ...process.env };

runTest('Từ chối khởi động khi ADMIN_USERNAME là "admin"', () => {
  process.env.NODE_ENV = 'production';
  process.env.ADMIN_USERNAME = 'admin';
  process.env.ADMIN_PASSWORD = 'StrongPassword2026!@#';
  process.env.ADMIN_EMAIL = 'admin_safe@ptrangsuc.vn';

  assert.throws(
    () => checkAdminSecurityStartup(),
    (err) => {
      return (
        err.message.includes('[LỖI BẢO MẬT KHỞI ĐỘNG PRODUCTION]') &&
        err.message.includes('Tên đăng nhập quản trị không được là "admin"')
      );
    },
    'Hệ thống phải ném ngoại lệ từ chối khởi động khi username là "admin"'
  );
});

runTest('Từ chối khởi động khi ADMIN_PASSWORD ngắn hơn 12 ký tự', () => {
  process.env.NODE_ENV = 'production';
  process.env.ADMIN_USERNAME = 'super_safe_admin';
  process.env.ADMIN_PASSWORD = 'Short12345'; // 10 chars
  process.env.ADMIN_EMAIL = 'admin_safe@ptrangsuc.vn';

  assert.throws(
    () => checkAdminSecurityStartup(),
    (err) => {
      return (
        err.message.includes('[LỖI BẢO MẬT KHỞI ĐỘNG PRODUCTION]') &&
        err.message.includes('Mật khẩu ADMIN_PASSWORD quá ngắn (10 ký tự). Yêu cầu tối thiểu 12 ký tự.')
      );
    },
    'Hệ thống phải từ chối khi mật khẩu < 12 ký tự'
  );
});

for (const weakPwd of ['admin123', 'admin123@', 'password', '123456']) {
  runTest(`Từ chối khởi động khi ADMIN_PASSWORD thuộc danh sách phổ biến: "${weakPwd}"`, () => {
    process.env.NODE_ENV = 'production';
    process.env.ADMIN_USERNAME = 'super_safe_admin';
    process.env.ADMIN_PASSWORD = weakPwd;
    process.env.ADMIN_EMAIL = 'admin_safe@ptrangsuc.vn';

    assert.throws(
      () => checkAdminSecurityStartup(),
      (err) => {
        return (
          err.message.includes('[LỖI BẢO MẬT KHỞI ĐỘNG PRODUCTION]') &&
          err.message.includes('Mật khẩu ADMIN_PASSWORD nằm trong danh sách mật khẩu yếu phổ biến')
        );
      },
      `Hệ thống phải từ chối khi mật khẩu là "${weakPwd}"`
    );
  });
}

runTest('Cho phép khởi động khi tài khoản Production hợp lệ (username khác admin, mật khẩu >=12 ký tự mạnh)', () => {
  process.env.NODE_ENV = 'production';
  process.env.ADMIN_USERNAME = 'ptrangsuc_master_2026';
  process.env.ADMIN_PASSWORD = 'KimCuongNgocBich#2026_SecureKey';
  process.env.ADMIN_EMAIL = 'security@ptrangsuc.vn';

  assert.doesNotThrow(() => checkAdminSecurityStartup());
});

// -----------------------------------------------------------------------------
// TEST SUITE 2: LOCAL DEVELOPMENT SEED & MUST CHANGE PASSWORD FLAG
// -----------------------------------------------------------------------------
console.log('\n--- TEST SUITE 2: SEED ADMIN TRÊN LOCAL DEV VÀ CỜ BẮT BUỘC ĐỔI MẬT KHẨU ---');

// Restore dev environment
process.env.NODE_ENV = 'development';
process.env.ADMIN_USERNAME = 'admin';
process.env.ADMIN_PASSWORD = 'admin123';
process.env.ADMIN_EMAIL = 'thuphuong280105@gmail.com';
process.env.ADMIN_FULL_NAME = 'Quản Trị Viên';

runTest('Khởi động dev thành công và seed tài khoản với must_change_password = 1', () => {
  assert.doesNotThrow(() => checkAdminSecurityStartup());

  seedAdminFromEnv();

  // Reset admin table record for deterministic test
  db.prepare('DELETE FROM admin_users WHERE username = ? OR email = ?').run('admin', 'thuphuong280105@gmail.com');

  seedAdminFromEnv();

  const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get('admin');
  assert(user, 'Tài khoản admin phải tồn tại trong SQLite');
  assert.strictEqual(user.must_change_password, 1, 'Cờ must_change_password phải bằng 1');
});

let sessionToken = '';
let adminId = '';

runTest('Đăng nhập admin lần đầu trả về mustChangePassword = true và thông báo tiếng Việt', () => {
  const result = authenticateAdmin('admin', 'admin123');
  assert(result.success, 'Đăng nhập phải thành công');
  assert.strictEqual(result.admin.mustChangePassword, true, 'mustChangePassword phải là true');
  assert.strictEqual(
    result.message,
    'Vui lòng đổi mật khẩu trước khi tiếp tục',
    'Thông báo phải là: "Vui lòng đổi mật khẩu trước khi tiếp tục"'
  );
  assert(result.token, 'Phải có session token');
  sessionToken = result.token;
  adminId = result.admin.id;
});

runTest('Phiên làm việc (validateAdminSession) xác nhận trạng thái mustChangePassword = true', () => {
  const session = validateAdminSession(sessionToken);
  assert(session, 'Phiên làm việc phải hợp lệ');
  assert.strictEqual(session.mustChangePassword, true, 'Phiên làm việc phải có mustChangePassword = true');
});

// -----------------------------------------------------------------------------
// TEST SUITE 3: CHANGE PASSWORD VALIDATION & CLEARING FLAG
// -----------------------------------------------------------------------------
console.log('\n--- TEST SUITE 3: THỰC HIỆN ĐỔI MẬT KHẨU VÀ TẮT CỜ MUST_CHANGE_PASSWORD ---');

runTest('Từ chối đổi mật khẩu nếu mật khẩu mới < 12 ký tự', () => {
  const res = changeAdminPassword(adminId, 'admin123', 'ngan123');
  assert.strictEqual(res.success, false);
  assert(res.message.includes('12 ký tự'));
});

runTest('Từ chối đổi mật khẩu nếu mật khẩu mới nằm trong danh sách yếu', () => {
  const res = changeAdminPassword(adminId, 'admin123', 'administrator123');
  assert.strictEqual(res.success, false);
  assert(res.message.includes('mật khẩu yếu'));
});

runTest('Từ chối đổi mật khẩu nếu mật khẩu mới trùng mật khẩu hiện tại', () => {
  const res = changeAdminPassword(adminId, 'admin123', 'admin123');
  assert.strictEqual(res.success, false);
  assert(res.message.includes('không được trùng'));
});

runTest('Đổi mật khẩu thành công khi dùng mật khẩu mạnh >= 12 ký tự', () => {
  const strongNewPassword = 'NgocBichHoangKim2026!@#';
  const res = changeAdminPassword(adminId, 'admin123', strongNewPassword);
  assert.strictEqual(res.success, true, 'Đổi mật khẩu phải thành công');
  assert(res.message.includes('thành công'));

  // Kiểm tra cờ trong cơ sở dữ liệu
  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(adminId);
  assert.strictEqual(user.must_change_password, 0, 'Cờ must_change_password trong DB phải về 0');
});

runTest('Kiểm tra phiên làm việc sau khi đổi mật khẩu: mustChangePassword đã về false', () => {
  const session = validateAdminSession(sessionToken);
  assert(session, 'Phiên làm việc vẫn hợp lệ');
  assert.strictEqual(session.mustChangePassword, false, 'mustChangePassword phải là false');
});

// Restore original env
for (const key in process.env) {
  if (!(key in origEnv)) delete process.env[key];
}
Object.assign(process.env, origEnv);

console.log('\n======================================================================');
console.log(`🎉 KẾT QUẢ KIỂM THỬ: ${testsPassed}/${testsTotal} BÀI TEST THÀNH CÔNG!`);
console.log('======================================================================\n');

if (testsPassed !== testsTotal) {
  process.exit(1);
}
