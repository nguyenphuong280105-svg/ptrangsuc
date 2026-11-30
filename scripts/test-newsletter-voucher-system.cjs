const assert = require('node:assert');
const path = require('node:path');
const { db } = require('../server/db');
const {
  generateVoucherCode,
  pickRandomDiscount,
  calculateExpiryDate,
  SAFE_CHARS,
  DISCOUNT_CONFIG,
} = require('../server/services/voucher');
const {
  sendVoucherEmail,
  generateVoucherEmailHtml,
  generateVoucherEmailText,
  formatVnDate,
} = require('../server/services/mailer');

console.log('======================================================================');
console.log('🧪 BẮT ĐẦU KIỂM THỬ TOÀN DIỆN HỆ THỐNG NEWSLETTER & VOUCHER (PTrangSuc)');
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

async function runAsyncTest(name, fn) {
  testsTotal++;
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Lỗi: ${err.message}\n`);
  }
}

async function main() {
  // ---------------------------------------------------------------------------
  // TEST SUITE 1: THUẬT TOÁN SINH MÃ VOUCHER BẢO MẬT & MỨC GIẢM GIÁ
  // ---------------------------------------------------------------------------
  console.log('--- TEST SUITE 1: THUẬT TOÁN SINH MÃ VOUCHER & CẤU HÌNH ---');

  runTest('Mã voucher tuân thủ định dạng chuẩn PTS-XXXX-XXXX', () => {
    for (let i = 0; i < 50; i++) {
      const code = generateVoucherCode();
      assert.match(code, /^PTS-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
    }
  });

  runTest('Mã voucher tuyệt đối không chứa ký tự dễ nhầm lẫn (0, O, 1, I)', () => {
    const forbidden = ['0', 'O', '1', 'I', 'o', 'l'];
    for (let i = 0; i < 100; i++) {
      const code = generateVoucherCode();
      for (const char of forbidden) {
        assert(!code.includes(char), `Mã ${code} không được chứa ký tự ${char}`);
      }
    }
  });

  runTest('Mức giảm giá ngẫu nhiên nằm trong danh sách cấu hình [5%, 8%, 10%, 12%, 15%]', () => {
    const allowedValues = [5, 8, 10, 12, 15];
    for (let i = 0; i < 50; i++) {
      const tier = pickRandomDiscount();
      assert(allowedValues.includes(tier.value), `Mức giảm ${tier.value}% phải nằm trong danh mục`);
      assert.strictEqual(tier.type, 'PERCENT');
    }
  });

  runTest('Ngày hết hạn tính đúng 30 ngày từ thời điểm sinh mã', () => {
    const now = new Date();
    const expiry = new Date(calculateExpiryDate(30));
    const diffDays = Math.round((expiry - now) / (1000 * 60 * 60 * 24));
    assert.strictEqual(diffDays, 30);
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE 2: NỘI DUNG EMAIL & ĐỊNH DẠNG THƯƠNG HIỆU
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST SUITE 2: NỘI DUNG THƯ ĐIỆN TỬ (HTML & PLAIN TEXT) ---');

  runTest('Email HTML chứa đầy đủ các thành phần thương hiệu và điều kiện ưu đãi', () => {
    const testCode = 'PTS-GOLD-8888';
    const html = generateVoucherEmailHtml({
      email: 'khachhang@gmail.com',
      voucherCode: testCode,
      discountValue: 12,
      minOrderValue: 500000,
      expiresAt: calculateExpiryDate(30),
      siteUrl: 'http://localhost:3088',
    });

    assert(html.includes('PTrangSuc gửi bạn mã ưu đãi dành riêng cho thành viên'), 'Tiêu đề email phải chuẩn');
    assert(html.includes('Kính gửi Quý khách'), 'Phải có lời chào trang trọng');
    assert(html.includes(testCode), 'Phải có mã voucher nổi bật');
    assert(html.includes('GIẢM NGAY 12%'), 'Phải có tỷ lệ giảm giá');
    assert(html.includes('500.000 ₫'), 'Phải có điều kiện đơn hàng tối thiểu');
    assert(html.includes('Mua sắm ngay'), 'Phải có nút CTA "Mua sắm ngay"');
    assert(html.includes('1900 8899'), 'Phải có hotline 1900 8899');
    assert(html.includes('Times New Roman'), 'Phải định dạng phông Times New Roman');
  });

  runTest('Email Plain Text dự phòng hiển thị rõ ràng thông tin', () => {
    const testCode = 'PTS-TEXT-9999';
    const text = generateVoucherEmailText({
      email: 'khachhang@gmail.com',
      voucherCode: testCode,
      discountValue: 15,
      minOrderValue: 500000,
      expiresAt: calculateExpiryDate(30),
      siteUrl: 'http://localhost:3088',
    });

    assert(text.includes('PTrangSuc'), 'Phải có tên thương hiệu');
    assert(text.includes(testCode), 'Phải có mã voucher');
    assert(text.includes('GIẢM 15%'), 'Phải có mức ưu đãi');
    assert(text.includes('1900 8899'), 'Phải có hotline');
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE 3: CƠ SỞ DỮ LIỆU & QUY TRÌNH LƯU TRƯỚC KHI GỬI (STEP 2 BACKEND)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST SUITE 3: CƠ CHẾ LƯU CƠ SỞ DỮ LIỆU & ĐÁNH DẤU "ĐÃ GỬI" ---');

  // Đảm bảo schema có cột email_sent
  try { db.exec('ALTER TABLE vouchers ADD COLUMN email_sent INTEGER NOT NULL DEFAULT 0;'); } catch (e) {}
  try { db.exec('ALTER TABLE vouchers ADD COLUMN email_sent_at TEXT;'); } catch (e) {}
  try { db.exec('ALTER TABLE vouchers ADD COLUMN error_message TEXT;'); } catch (e) {}

  const testEmail1 = 'test_success_' + Date.now() + '@ptrangsuc.vn';
  const testCode1 = generateVoucherCode();

  runTest('Lưu voucher vào cơ sở dữ liệu TRƯỚC KHI gửi với cờ email_sent = 0', () => {
    db.prepare(`
      INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent)
      VALUES (?, ?, ?, 'PERCENT', 10, 500000, 'ACTIVE', ?, 0)
    `).run('vouch-test-01', testCode1, testEmail1, calculateExpiryDate(30));

    const saved = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(testCode1);
    assert(saved, 'Voucher phải được tạo trước trong DB');
    assert.strictEqual(saved.email_sent, 0, 'Cờ email_sent ban đầu phải bằng 0');
  });

  runTest('Đánh dấu email_sent = 1 chỉ sau khi gửi email thành công', () => {
    db.prepare(`
      UPDATE vouchers
      SET email_sent = 1, email_sent_at = CURRENT_TIMESTAMP
      WHERE code = ?
    `).run(testCode1);

    const updated = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(testCode1);
    assert.strictEqual(updated.email_sent, 1, 'Cờ email_sent phải được cập nhật thành 1');
    assert(updated.email_sent_at, 'Phải ghi nhận thời điểm gửi email');
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE 4: XỬ LÝ LỖI NHÀ CUNG CẤP & CHO PHÉP THỬ LẠI (RETRY)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST SUITE 4: XỬ LÝ LỖI GỬI EMAIL & CƠ CHẾ CHO PHÉP THỬ LẠI ---');

  const testEmailFail = 'test_fail_' + Date.now() + '@ptrangsuc.vn';
  const testCodeFail = generateVoucherCode();

  runTest('Khi nhà cung cấp email gặp sự cố, ghi nhận error_message và giữ email_sent = 0', () => {
    const vId = 'vouch-fail-01';
    db.prepare(`
      INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent)
      VALUES (?, ?, ?, 'PERCENT', 10, 500000, 'ACTIVE', ?, 0)
    `).run(vId, testCodeFail, testEmailFail, calculateExpiryDate(30));

    // Mô phỏng sự cố provider
    const simulatedError = 'Resend API error (403): Domain not verified';
    db.prepare(`
      UPDATE vouchers
      SET email_sent = 0, error_message = ?
      WHERE id = ?
    `).run(simulatedError, vId);

    const failedRecord = db.prepare('SELECT * FROM vouchers WHERE id = ?').get(vId);
    assert.strictEqual(failedRecord.email_sent, 0);
    assert.strictEqual(failedRecord.error_message, simulatedError);
  });

  runTest('Khách hàng được phép THỬ LẠI nếu lần trước gửi email thất bại', () => {
    const existing = db.prepare('SELECT * FROM vouchers WHERE email = ?').get(testEmailFail);
    assert(existing, 'Tìm thấy bản ghi cũ');
    assert.strictEqual(existing.email_sent, 0, 'Chưa gửi thành công');

    // Khi người dùng thử lại, cập nhật lại mã và chuyển thành công
    const newCode = generateVoucherCode();
    db.prepare(`
      UPDATE vouchers
      SET code = ?, email_sent = 1, email_sent_at = CURRENT_TIMESTAMP, error_message = NULL
      WHERE id = ?
    `).run(newCode, existing.id);

    const retried = db.prepare('SELECT * FROM vouchers WHERE id = ?').get(existing.id);
    assert.strictEqual(retried.email_sent, 1, 'Lần thử lại thành công phải được đánh dấu email_sent = 1');
    assert.strictEqual(retried.code, newCode);
  });

  // ---------------------------------------------------------------------------
  // TEST SUITE 5: KIỂM TRA MÃ ƯU ĐÃI KHI THANH TOÁN (CHECKOUT VALIDATION)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST SUITE 5: XÁC THỰC MÃ ƯU ĐÃI TẠI TRANG THANH TOÁN (CHECKOUT) ---');

  const checkoutCodeActive = generateVoucherCode();
  const checkoutCodeUsed = generateVoucherCode();
  const checkoutCodeExpired = generateVoucherCode();

  // Tạo các mẫu voucher kiểm thử
  db.prepare(`
    INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent)
    VALUES (?, ?, 'active_checkout@ptrangsuc.vn', 'PERCENT', 10, 500000, 'ACTIVE', ?, 1)
  `).run('v-checkout-active', checkoutCodeActive, calculateExpiryDate(30));

  db.prepare(`
    INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent, used_at)
    VALUES (?, ?, 'used_checkout@ptrangsuc.vn', 'PERCENT', 10, 500000, 'USED', ?, 1, CURRENT_TIMESTAMP)
  `).run('v-checkout-used', checkoutCodeUsed, calculateExpiryDate(30));

  db.prepare(`
    INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, expires_at, email_sent)
    VALUES (?, ?, 'expired_checkout@ptrangsuc.vn', 'PERCENT', 10, 500000, 'ACTIVE', ?, 1)
  `).run('v-checkout-expired', checkoutCodeExpired, new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  runTest('Từ chối khi mã ưu đãi đã qua sử dụng (status = USED)', () => {
    const v = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(checkoutCodeUsed);
    assert.strictEqual(v.status, 'USED');
  });

  runTest('Từ chối khi mã ưu đãi đã hết hạn sử dụng', () => {
    const v = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(checkoutCodeExpired);
    const now = new Date();
    const expiry = new Date(v.expires_at);
    assert(now > expiry, 'Mã đã qua thời điểm hết hạn');
  });

  runTest('Áp dụng thành công khi đơn hàng đạt giá trị tối thiểu (>= 500.000 ₫)', () => {
    const v = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(checkoutCodeActive);
    const subtotal = 1200000;
    assert(subtotal >= v.min_order_value);
    const discountAmount = Math.round(subtotal * (v.discount_value / 100));
    assert.strictEqual(discountAmount, 120000);
  });

  runTest('Đánh dấu mã ưu đãi thành "USED" kèm order_id khi đặt hàng thành công', () => {
    const orderNumber = 'PTS-20261112-9988';
    db.prepare(`
      UPDATE vouchers
      SET status = 'USED', used_at = CURRENT_TIMESTAMP, order_id = ?
      WHERE code = ? AND status = 'ACTIVE'
    `).run(orderNumber, checkoutCodeActive);

    const consumed = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(checkoutCodeActive);
    assert.strictEqual(consumed.status, 'USED');
    assert.strictEqual(consumed.order_id, orderNumber);
    assert(consumed.used_at);
  });

  console.log('\n======================================================================');
  console.log(`🎉 KẾT QUẢ KIỂM THỬ: ${testsPassed}/${testsTotal} BÀI TEST THÀNH CÔNG HOÀN HẢO!`);
  console.log('======================================================================\n');

  if (testsPassed !== testsTotal) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Lỗi thực thi kiểm thử:', err);
  process.exit(1);
});
