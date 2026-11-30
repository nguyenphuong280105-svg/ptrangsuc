const path = require('path');
const fs = require('fs');

// Load environment variables from project root .env
try {
  require('../server/node_modules/dotenv').config({ path: path.join(__dirname, '../.env') });
} catch (e) {
  try {
    require('dotenv').config({ path: path.join(__dirname, '../.env') });
  } catch (e2) {}
}

const { sendVoucherEmail, formatVnDate } = require('../server/services/mailer');
const { calculateExpiryDate } = require('../server/services/voucher');

async function main() {
  console.log('======================================================================');
  console.log('📧 PTrangSuc – CÔNG CỤ KIỂM THỬ HỆ THỐNG GỬI EMAIL MÃ ƯU ĐÃI');
  console.log('======================================================================\n');

  const rawArg = process.argv[2];
  const email = String(rawArg || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email || !emailRegex.test(email)) {
    console.error('❌ Lỗi: Địa chỉ email người nhận không hợp lệ hoặc chưa được cung cấp.');
    console.log('\nCách sử dụng:');
    console.log('  npm run test:email -- you@example.com');
    console.log('  hoặc: node scripts/test-email.cjs you@example.com\n');
    process.exit(1);
  }

  const provider = String(process.env.EMAIL_PROVIDER || 'mock').toLowerCase();
  const from = process.env.EMAIL_FROM || 'PTrangSuc <chamsoc@ptrangsuc.vn>';
  const siteUrl = process.env.SITE_URL || 'http://localhost:3088';

  console.log('Thông tin cấu hình hiện tại:');
  console.log(`  ● Người gửi (FROM)    : ${from}`);
  console.log(`  ● Người nhận (TO)     : ${email}`);
  console.log(`  ● Nhà cung cấp email  : ${provider.toUpperCase()}`);
  console.log(`  ● Đường dẫn website   : ${siteUrl}`);

  if (provider === 'resend') {
    const key = process.env.RESEND_API_KEY || process.env.EMAIL_API_KEY;
    console.log(`  ● Khóa API Resend     : ${key ? key.slice(0, 7) + '...' + key.slice(-4) : '⚠️ Chưa cấu hình'}`);
  } else if (provider === 'sendgrid') {
    const key = process.env.SENDGRID_API_KEY || process.env.EMAIL_API_KEY;
    console.log(`  ● Khóa API SendGrid   : ${key ? key.slice(0, 7) + '...' + key.slice(-4) : '⚠️ Chưa cấu hình'}`);
  } else if (provider === 'brevo') {
    const key = process.env.BREVO_API_KEY || process.env.EMAIL_API_KEY;
    console.log(`  ● Khóa API Brevo      : ${key ? key.slice(0, 7) + '...' + key.slice(-4) : '⚠️ Chưa cấu hình'}`);
  } else if (provider === 'smtp') {
    console.log(`  ● Máy chủ SMTP        : ${process.env.SMTP_HOST || '⚠️ Chưa cấu hình'}:${process.env.SMTP_PORT || '587'}`);
    console.log(`  ● Tài khoản SMTP      : ${process.env.SMTP_USER || '⚠️ Chưa cấu hình'}`);
  } else {
    console.log('  ● Chế độ hoạt động    : MOCK / FILE SYSTEM (Không tốn cước API, lưu file HTML cục bộ)');
  }

  console.log('\n----------------------------------------------------------------------');
  console.log('⏳ Đang khởi tạo và gửi email thử nghiệm...');

  const testVoucherCode = 'PTS-TEST-' + Math.floor(1000 + Math.random() * 9000);
  const discountValue = 10;
  const minOrderValue = 500000;
  const expiresAt = calculateExpiryDate(30);

  try {
    const result = await sendVoucherEmail({
      email,
      voucherCode: testVoucherCode,
      discountValue,
      minOrderValue,
      expiresAt,
    });

    console.log('\n======================================================================');
    console.log('✅ GỬI EMAIL THỬ NGHIỆM THÀNH CÔNG!');
    console.log('======================================================================');
    console.log(`  ● Nhà cung cấp thực thi : ${result.provider}`);
    console.log(`  ● Mã thư điện tử        : ${result.id || result.emailId || result.messageId || 'N/A'}`);
    console.log(`  ● Mã ưu đãi đính kèm    : ${testVoucherCode} (-${discountValue}%)`);
    console.log(`  ● Hạn sử dụng           : ${formatVnDate(expiresAt)} (30 ngày)`);

    const previewPath = path.resolve(__dirname, '../server/data/emails/latest.html');
    if (fs.existsSync(previewPath)) {
      console.log(`\n📄 Bản xem trước nội dung email HTML đã được lưu tại:`);
      console.log(`   ${previewPath}`);
      console.log(`   (Hoặc xem trực tiếp qua trình duyệt tại: http://localhost:4088/api/v1/emails/preview/latest)`);
    }

    console.log('\nChúc mừng! Hệ thống email của bạn đã hoạt động chính xác.\n');
  } catch (err) {
    console.error('\n======================================================================');
    console.error('❌ GỬI EMAIL THẤT BẠI!');
    console.error('======================================================================');
    console.error(`  ● Chi tiết lỗi : ${err.message}`);
    console.error('\n💡 Hướng dẫn xử lý:');
    if (provider === 'smtp') {
      console.error('  - Kiểm tra xem SMTP_HOST, SMTP_USER, SMTP_PASS có chính xác không.');
      console.error('  - Nếu dùng Gmail, hãy sử dụng "Mật khẩu ứng dụng" (App Password 16 chữ số), không dùng mật khẩu Gmail chính.');
      console.error('  - Đảm bảo cổng 587 (TLS) hoặc 465 (SSL) không bị tường lửa chặn.');
    } else if (['resend', 'sendgrid', 'brevo'].includes(provider)) {
      console.error('  - Kiểm tra xem API Key đã kích hoạt và có quyền gửi thư (Mail.Send) chưa.');
      console.error('  - Kiểm tra tên miền người gửi (EMAIL_FROM) đã được xác minh (verify domain) trên bảng điều khiển của nhà cung cấp chưa.');
    } else {
      console.error('  - Đảm bảo thư mục server/data/emails có quyền ghi file.');
    }
    console.error('');
    process.exit(1);
  }
}

main();
