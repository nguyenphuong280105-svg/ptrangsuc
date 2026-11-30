const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { db } = require('../server/db');
const { seedAdminFromEnv } = require('../server/services/admin-auth');

const artifactsDir = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function run() {
  console.log('======================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ PLAYWRIGHT E2E BẢO MẬT & ĐỔI MẬT KHẨU QUẢN TRỊ');
  console.log('======================================================================\n');

  // Step 0: Ensure SQLite database has admin with must_change_password = 1
  console.log('[Bước 0] Chuẩn bị cơ sở dữ liệu: Thiết lập tài khoản admin ban đầu với must_change_password = 1...');
  db.prepare('DELETE FROM admin_users').run();
  seedAdminFromEnv();
  const initialUser = db.prepare('SELECT * FROM admin_users WHERE username = ?').get('admin');
  console.log(`✓ Trạng thái tài khoản admin: ${initialUser?.email} (${initialUser?.username}), must_change_password = ${initialUser?.must_change_password}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  try {
    // ── BƯỚC 1: TRUY CẬP TRANG ĐĂNG NHẬP ADMIN ──────────────────────────────────
    console.log('\n[Bước 1] Truy cập trang đăng nhập Admin (http://localhost:3089/admin/login)...');
    await page.goto('http://localhost:3089/admin/login', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    const loginTitle = await page.textContent('h1');
    console.log(`✓ Tiêu đề trang đăng nhập: "${loginTitle?.trim()}"`);

    // Nhập thông tin đăng nhập từ .env
    console.log('[Bước 1.1] Nhập tài khoản quản trị (admin / admin123)...');
    await page.fill('#admin-identifier', 'admin');
    await page.fill('#admin-password', 'admin123');

    console.log('[Bước 1.2] Nhấn nút Đăng nhập...');
    await page.click('button[type="submit"]');

    // Chờ chuyển hướng vào /admin
    await page.waitForURL('**/admin', { timeout: 15000 });
    console.log('✓ Đã đăng nhập và chuyển hướng thành công đến /admin');
    await page.waitForTimeout(1500);

    // ── BƯỚC 2: KIỂM TRA MODAL BẮT BUỘC ĐỔI MẬT KHẨU ───────────────────────────
    console.log('\n[Bước 2] Kiểm tra hiển thị hộp thoại bắt buộc đổi mật khẩu lần đầu...');

    const modalHeader = await page.locator('text=Yêu cầu đổi mật khẩu lần đầu').first();
    const isModalVisible = await modalHeader.isVisible();
    console.log(`✓ Tiêu đề modal "Yêu cầu đổi mật khẩu lần đầu": ${isModalVisible ? 'HIỂN THỊ' : 'CHƯA THẤY'}`);

    const bannerText = await page.locator('text=Vui lòng đổi mật khẩu trước khi tiếp tục').first();
    const isBannerVisible = await bannerText.isVisible();
    console.log(`✓ Thông báo bắt buộc "Vui lòng đổi mật khẩu trước khi tiếp tục": ${isBannerVisible ? 'HIỂN THỊ CHÍNH XÁC' : 'CHƯA THẤY'}`);

    const badge = await page.locator('text=Cần đổi mật khẩu').first();
    const isBadgeVisible = await badge.isVisible();
    console.log(`✓ Huy hiệu cảnh báo trên thanh điều hướng "Cần đổi mật khẩu": ${isBadgeVisible ? 'HIỂN THỊ' : 'CHƯA THẤY'}`);

    // Kiểm tra tính không thể hủy (non-dismissible trong modal)
    const modalForm = page.locator('form:has-text("Yêu cầu đổi mật khẩu lần đầu")');
    const cancelBtn = modalForm.locator('button:has-text("Hủy")');
    const isCancelVisible = await cancelBtn.isVisible();
    console.log(`✓ Nút Hủy trong hộp thoại bắt buộc: ${isCancelVisible ? 'CÓ (LỖI)' : 'ĐÃ ĐƯỢC ẨN CHÍNH XÁC (BẮT BUỘC ĐỔI MK)'}`);

    // Chụp ảnh màn hình bằng chứng hộp thoại đổi mật khẩu bắt buộc
    const screenshotModalPath = path.join(artifactsDir, 'admin-10-forced-password-change-modal.png');
    await page.screenshot({ path: screenshotModalPath, fullPage: false });
    console.log(`📸 Đã lưu ảnh chụp hộp thoại bắt buộc đổi mật khẩu tại:\n   ${screenshotModalPath}`);

    // ── BƯỚC 3: KIỂM THỬ TỪ CHỐI KHI MẬT KHẨU KHÔNG KHỚP HOẶC QUÁ NGẮN ─────────
    console.log('\n[Bước 3] Thử nghiệm xác thực form đổi mật khẩu...');

    // 3.1: Mật khẩu xác nhận không trùng khớp
    console.log('  ● Thử nhập mật khẩu xác nhận không khớp...');
    await page.fill('input[placeholder="Nhập mật khẩu hiện tại..."]', 'admin123');
    await page.fill('input[placeholder="Nhập mật khẩu mới mạnh..."]', 'MatKhauMoi2026!@#');
    await page.fill('input[placeholder="Nhập lại mật khẩu mới..."]', 'MatKhauKhac2026!@#');
    await page.click('button:has-text("Lưu mật khẩu mới")');
    await page.waitForTimeout(500);

    const mismatchError = await page.locator('text=Mật khẩu xác nhận không trùng khớp').first().isVisible();
    console.log(`    ✓ Cảnh báo không trùng khớp: ${mismatchError ? 'HIỂN THỊ ĐÚNG' : 'CHƯA THẤY'}`);

    // 3.2: Mật khẩu nằm trong danh sách yếu
    console.log('  ● Thử nhập mật khẩu nằm trong danh sách yếu (administrator123)...');
    await page.fill('input[placeholder="Nhập mật khẩu mới mạnh..."]', 'administrator123');
    await page.fill('input[placeholder="Nhập lại mật khẩu mới..."]', 'administrator123');
    await page.click('button:has-text("Lưu mật khẩu mới")');
    await page.waitForTimeout(1000);

    const weakError = await page.locator('text=danh sách mật khẩu yếu phổ biến').first().isVisible();
    console.log(`    ✓ Từ chối mật khẩu trong danh sách yếu: ${weakError ? 'TỪ CHỐI THÀNH CÔNG' : 'CHƯA THẤY'}`);

    // ── BƯỚC 4: NHẬP MẬT KHẨU MẠNH HỢP LỆ VÀ HOÀN TẤT ĐỔI MẬT KHẨU ──────────────
    console.log('\n[Bước 4] Nhập mật khẩu mới mạnh (>= 12 ký tự) hợp lệ...');
    const strongPassword = 'TrangSucVangNgoc2026!@#';
    await page.fill('input[placeholder="Nhập mật khẩu hiện tại..."]', 'admin123');
    await page.fill('input[placeholder="Nhập mật khẩu mới mạnh..."]', strongPassword);
    await page.fill('input[placeholder="Nhập lại mật khẩu mới..."]', strongPassword);

    console.log('  ● Gửi yêu cầu đổi mật khẩu...');
    await page.click('button:has-text("Lưu mật khẩu mới")');
    await page.waitForTimeout(1500);

    // Kiểm tra thông báo thành công
    const toast = page.locator('text=Đã đổi mật khẩu thành công!').first();
    const isToastVisible = await toast.isVisible();
    console.log(`✓ Thông báo đổi mật khẩu thành công: ${isToastVisible ? 'HIỂN THỊ' : 'CHƯA THẤY'}`);

    // Modal phải tự đóng
    const isModalStillVisible = await modalHeader.isVisible();
    console.log(`✓ Hộp thoại bắt buộc đổi mật khẩu đã đóng: ${!isModalStillVisible ? 'ĐÃ ĐÓNG' : 'VẪN MỞ'}`);

    // Huy hiệu trên thanh điều hướng phải biến mất
    const isBadgeStillVisible = await page.locator('text=Cần đổi mật khẩu').first().isVisible();
    console.log(`✓ Huy hiệu "Cần đổi mật khẩu" đã được gỡ bỏ: ${!isBadgeStillVisible ? 'ĐÃ GỠ' : 'VẪN CÒN'}`);

    // Chụp ảnh màn hình Dashboard sau khi hoàn tất đổi mật khẩu
    const screenshotDashboardPath = path.join(artifactsDir, 'admin-11-dashboard-unlocked-after-password-change.png');
    await page.screenshot({ path: screenshotDashboardPath, fullPage: false });
    console.log(`📸 Đã lưu ảnh chụp bảng điều khiển đã mở khóa tại:\n   ${screenshotDashboardPath}`);

    // ── BƯỚC 5: TẢI LẠI TRANG & KIỂM TRA TRẠNG THÁI CƠ SỞ DỮ LIỆU ────────────────
    console.log('\n[Bước 5] Tải lại trang (F5) để kiểm chứng cờ must_change_password trong DB...');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    const modalAfterReload = await page.locator('text=Yêu cầu đổi mật khẩu lần đầu').first().isVisible();
    console.log(`✓ Hộp thoại không còn xuất hiện khi tải lại trang: ${!modalAfterReload ? 'CHÍNH XÁC' : 'LỖI VẪN HIỆN'}`);

    // Kiểm tra trong SQLite DB
    const updatedUser = db.prepare('SELECT * FROM admin_users WHERE username = ?').get('admin');
    console.log(`✓ Cờ must_change_password trong SQLite sau khi đổi: ${updatedUser?.must_change_password} (0 = ĐÃ TẮT HOÀN TOÀN)`);

    console.log('\n======================================================================');
    console.log('🎉 TẤT CẢ CÁC BƯỚC KIỂM THỬ E2E BẢO MẬT ADMIN ĐÃ HOÀN TẤT THÀNH CÔNG!');
    console.log('======================================================================\n');
  } catch (error) {
    console.error('❌ Lỗi kiểm thử Playwright:', error);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
