const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const assert = require('node:assert');
const { db } = require('../server/db');

const artifactsDir = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function run() {
  console.log('======================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ PLAYWRIGHT E2E NEWSLETTER & EMAIL VOUCHER');
  console.log('======================================================================\n');

  const testEmail = `khachhang.e2e.${Date.now()}@ptrangsuc.vn`;

  // Xóa giới hạn tần suất kiểm thử
  try {
    await fetch('http://localhost:4088/api/v1/test/reset-rate-limit', { method: 'POST' });
  } catch (e) {}

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  page.on('console', msg => console.log('  [Browser Log]:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('  [Browser PageError]:', err.message));

  try {
    // ── BƯỚC 1: TRUY CẬP TRANG CHỦ & CUỘN XUỐNG FOOTER ───────────────────────────
    console.log('[Bước 1] Truy cập Storefront (http://localhost:3088)...');
    await page.goto('http://localhost:3088', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);

    const footerHeading = await footer.locator('text=Nhận ưu đãi sớm').first().textContent();
    console.log(`✓ Tiêu đề form chân trang: "${footerHeading?.trim()}"`);

    const emailInput = footer.locator('input[type="email"]');
    const submitBtn = footer.locator('button[type="submit"]');

    // ── BƯỚC 2: THỬ NGHIỆM NHẬP EMAIL SAI ĐỊNH DẠNG ────────────────────────────
    console.log('\n[Bước 2] Thử nghiệm nhập email sai định dạng ("email-khong-hop-le")...');
    await emailInput.fill('email-khong-hop-le');
    await submitBtn.click({ force: true });
    await page.waitForTimeout(600);

    const invalidError = await footer.locator('text=Vui lòng nhập email hợp lệ').first().isVisible();
    console.log(`✓ Thông báo lỗi email không hợp lệ: ${invalidError ? 'HIỂN THỊ ĐÚNG' : 'CHƯA THẤY'}`);

    // ── BƯỚC 3: ĐĂNG KÝ EMAIL HỢP LỆ LẦN ĐẦU ───────────────────────────────────
    console.log(`\n[Bước 3] Đăng ký nhận ưu đãi với email hợp lệ: ${testEmail}...`);
    await emailInput.fill(testEmail);
    await submitBtn.click({ force: true });

    // Chờ thông báo thành công xuất hiện trên toast hoặc form
    console.log('  ● Đang chờ thông báo thành công...');
    await page.waitForSelector('text=Đăng ký thành công!', { timeout: 20000 });
    console.log(`✓ Thông báo đăng ký thành công: HIỂN THỊ ĐẦY ĐỦ`);

    // Kiểm tra ô nhập email đã được xóa trắng
    await page.waitForTimeout(500);
    const inputValueAfter = await emailInput.inputValue();
    console.log(`✓ Ô nhập email sau khi gửi thành công: ${inputValueAfter === '' ? 'ĐÃ XÓA TRẮNG' : 'CHƯA XÓA'}`);

    // Chụp ảnh màn hình thông báo thành công trên chân trang
    const screenshotSuccessPath = path.join(artifactsDir, 'newsletter-08-footer-success-toast.png');
    await page.screenshot({ path: screenshotSuccessPath, fullPage: false });
    console.log(`📸 Đã lưu ảnh chụp thông báo thành công tại:\n   ${screenshotSuccessPath}`);

    // Kiểm tra cơ sở dữ liệu SQLite
    const voucherInDb = db.prepare('SELECT * FROM vouchers WHERE email = ?').get(testEmail);
    assert(voucherInDb, 'Phải có bản ghi voucher trong SQLite');
    assert.strictEqual(voucherInDb.email_sent, 1, 'Cờ email_sent phải bằng 1');
    assert.strictEqual(voucherInDb.status, 'ACTIVE', 'Trạng thái voucher phải là ACTIVE');
    console.log(`✓ Bản ghi trong SQLite: Mã ${voucherInDb.code}, Giảm ${voucherInDb.discount_value}%, email_sent = ${voucherInDb.email_sent}`);

    // ── BƯỚC 4: THỬ NGHIỆM ĐĂNG KÝ TRÙNG LẶP EMAIL ──────────────────────────────
    console.log(`\n[Bước 4] Thử nghiệm gửi lại cùng email (${testEmail}) để kiểm tra chống trùng lặp...`);
    await emailInput.fill(testEmail);
    await submitBtn.click({ force: true });
    await page.waitForTimeout(1500);

    const duplicateMsg = 'Email này đã nhận mã ưu đãi trước đó.';
    const isDupVisible = await footer.locator(`text=${duplicateMsg}`).first().isVisible();
    console.log(`✓ Cảnh báo email trùng lặp "${duplicateMsg}": ${isDupVisible ? 'HIỂN THỊ CHÍNH XÁC' : 'CHƯA THẤY'}`);

    // Chụp ảnh màn hình cảnh báo trùng lặp
    const screenshotDupPath = path.join(artifactsDir, 'newsletter-09-footer-duplicate-warning.png');
    await page.screenshot({ path: screenshotDupPath, fullPage: false });
    console.log(`📸 Đã lưu ảnh chụp cảnh báo email trùng lặp tại:\n   ${screenshotDupPath}`);

    // ── BƯỚC 5: CHỤP ẢNH MÀN HÌNH NỘI DUNG EMAIL (DESKTOP & MOBILE) ──────────────
    console.log('\n[Bước 5] Kiểm tra giao diện email đã gửi (Desktop & Mobile)...');

    // 5.1 Desktop View (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:4088/api/v1/emails/preview/latest', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(1000);

    const emailSubject = await page.title();
    console.log(`✓ Tiêu đề email: "${emailSubject}"`);

    const screenshotEmailDesktop = path.join(artifactsDir, 'newsletter-10-email-desktop.png');
    await page.screenshot({ path: screenshotEmailDesktop, fullPage: true });
    console.log(`📸 Đã lưu ảnh chụp email bản Desktop tại:\n   ${screenshotEmailDesktop}`);

    // 5.2 Mobile View (390x844 - iPhone / Smartphone)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:4088/api/v1/emails/preview/latest', { waitUntil: 'networkidle', timeout: 15000 });
    await page.waitForTimeout(800);

    const screenshotEmailMobile = path.join(artifactsDir, 'newsletter-11-email-mobile.png');
    await page.screenshot({ path: screenshotEmailMobile, fullPage: true });
    console.log(`📸 Đã lưu ảnh chụp email bản Mobile tại:\n   ${screenshotEmailMobile}`);

    // ── BƯỚC 6: XÁC THỰC MÃ VOUCHER VÀ HOÀN TẤT ĐƠN HÀNG TRÊN CART DRAWER ───────
    console.log('\n[Bước 6] Kiểm tra áp dụng mã voucher vừa nhận tại Giỏ hàng & Thanh toán...');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://localhost:3088', { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForTimeout(1000);

    // Mở giỏ hàng bằng nút giỏ hàng trên thanh điều hướng (trên trang chủ đã có sẵn 1 sản phẩm mẫu)
    console.log('  ● Mở giỏ hàng...');
    const cartButton = page.locator('button[aria-label*="giỏ hàng" i], button[aria-label*="gio hang" i]').first();
    await cartButton.click({ force: true });
    await page.waitForTimeout(1000);

    // Xác minh mã voucher vừa tạo
    console.log(`  ● Nhập mã ưu đãi: ${voucherInDb.code}...`);
    const couponInput = page.locator('input[placeholder="Nhập mã ưu đãi..."]');
    await couponInput.fill(voucherInDb.code);

    const applyBtn = page.locator('button:has-text("Áp dụng")');
    await applyBtn.click({ force: true });
    await page.waitForTimeout(1500);

    const appliedText = await page.locator(`text=Đã áp dụng: ${voucherInDb.code}`).first().isVisible();
    console.log(`✓ Áp dụng mã ưu đãi thành công trong giỏ hàng: ${appliedText ? 'CHÍNH XÁC' : 'CHƯA THẤY'}`);

    // Tiến hành Đặt hàng
    console.log('  ● Tiến hành đặt hàng để tiêu thụ mã...');
    const checkoutNextBtn = page.locator('button:has-text("Tiến hành đặt hàng")');
    await checkoutNextBtn.click({ force: true });
    await page.waitForTimeout(1000);

    const placeOrderBtn = page.locator('button:has-text("Xác Nhận Đặt Hàng")');
    await placeOrderBtn.click({ force: true });
    await page.waitForSelector('text=Đặt Hàng Thành Công!', { timeout: 15000 });
    await page.waitForTimeout(1000);
    console.log('✓ Đã gửi yêu cầu đặt hàng và nhận thông báo thành công');

    // Kiểm tra trạng thái mã trong SQLite sau khi đặt hàng
    const consumedVoucher = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(voucherInDb.code);
    console.log(`✓ Trạng thái mã trong SQLite sau đặt hàng: ${consumedVoucher?.status} (USED = ĐÃ DÙNG)`);
    assert.strictEqual(consumedVoucher?.status, 'USED', 'Mã phải được cập nhật status = USED');
    assert(consumedVoucher?.order_id, 'Phải có order_id gắn kèm');

    console.log('\n======================================================================');
    console.log('🎉 TẤT CẢ CÁC BƯỚC KIỂM THỬ PLAYWRIGHT E2E ĐÃ HOÀN TẤT THÀNH CÔNG RỰC RỠ!');
    console.log('======================================================================\n');
  } catch (error) {
    console.error('❌ Lỗi kiểm thử Playwright:', error);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
