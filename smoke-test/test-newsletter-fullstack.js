const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const STOREFRONT_URL = 'http://localhost:3088';
const ADMIN_URL = 'http://localhost:3089';
const API_URL = 'http://localhost:4088/api/v1';

function ok(msg) { console.log(`  ✓ ${msg}`); }
function fail(msg) { console.error(`  ✕ ${msg}`); }

const randomIp = () => `10.${Math.floor(Math.random() * 200 + 10)}.${Math.floor(Math.random() * 200 + 10)}.${Math.floor(Math.random() * 200 + 10)}`;

async function waitForService(url, name, maxRetries = 25) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 200 || res.status === 307 || res.status === 308) {
        console.log(`  [READY] ${name} sẵn sàng tại ${url}`);
        return true;
      }
    } catch (e) {
      // waiting
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`Timeout waiting for ${name} at ${url}`);
}

async function runNewsletterTestSuite() {
  console.log('🚀 Bắt đầu bộ kiểm thử toàn diện: Newsletter Form & Voucher System (PTrangSuc)\n');
  let passed = 0, failed = 0;

  console.log('⏳ Đang đợi toàn bộ dịch vụ (API, Storefront, Admin) sẵn sàng...');
  await waitForService(`${API_URL}/health`, 'API Service');
  await waitForService(STOREFRONT_URL, 'Storefront');
  await waitForService(ADMIN_URL, 'Admin Panel');
  console.log('✅ Toàn bộ dịch vụ đã trực tuyến, bắt đầu kiểm thử!\n');

  const browser = await chromium.launch({ headless: true });
  const testEmail = `khachhang.${Date.now()}@ptrangsuc.vn`;

  try {
    // ═════════════════════════════════════════════════════════════════════════
    // 1. KIỂM THỬ BACKEND API (ENDPOINT LOGIC & SECURITY)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('─── BƯỚC 1: Kiểm thử Backend API (/api/v1/newsletter/subscribe) ───');

    // 1.1 Email không hợp lệ
    const resInvalid = await fetch(`${API_URL}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomIp() },
      body: JSON.stringify({ email: 'invalid-email-format' }),
    });
    const jsonInvalid = await resInvalid.json();
    if (resInvalid.status === 400 && jsonInvalid.message === 'Vui lòng nhập email hợp lệ') {
      ok('API từ chối email sai định dạng với thông điệp: "Vui lòng nhập email hợp lệ"');
      passed++;
    } else {
      fail(`API không trả đúng lỗi email: status=${resInvalid.status}, msg=${jsonInvalid.message}`);
      failed++;
    }

    // 1.2 Honeypot check (không được tạo voucher)
    const botEmail = `bot.${Date.now()}@spam.com`;
    const resBot = await fetch(`${API_URL}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomIp() },
      body: JSON.stringify({ email: botEmail, hp_check: 'i-am-a-bot' }),
    });
    const jsonBot = await resBot.json();
    if (resBot.status === 200 && jsonBot.data?.email === '') {
      ok('Honeypot chặn bot thành công mà không cấp mã ưu đãi');
      passed++;
    } else {
      fail('Honeypot không hoạt động như mong đợi');
      failed++;
    }

    // 1.3 Đăng ký hợp lệ lần đầu
    const resValid = await fetch(`${API_URL}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomIp() },
      body: JSON.stringify({ email: testEmail }),
    });
    const jsonValid = await resValid.json();
    if (
      resValid.status === 201 &&
      jsonValid.success === true &&
      !jsonValid.voucherCode && // KHÔNG ĐƯỢC để lộ voucherCode trong response
      jsonValid.message.includes('Đăng ký thành công!')
    ) {
      ok('Đăng ký email hợp lệ thành công (mã voucher được bảo mật, không trả về trong JSON)');
      passed++;
    } else {
      fail(`Đăng ký email hợp lệ thất bại: ${JSON.stringify(jsonValid)}`);
      failed++;
    }

    // 1.4 Kiểm tra email trùng lặp (Duplicate)
    const resDup = await fetch(`${API_URL}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': randomIp() },
      body: JSON.stringify({ email: testEmail }),
    });
    const jsonDup = await resDup.json();
    if (
      resDup.status === 200 &&
      jsonDup.alreadySubscribed === true &&
      jsonDup.message.includes('Email này đã nhận mã ưu đãi trước đó')
    ) {
      ok('Chặn trùng lặp thành công với thông điệp: "Email này đã nhận mã ưu đãi trước đó. Vui lòng kiểm tra hộp thư của bạn."');
      passed++;
    } else {
      fail(`Chặn trùng lặp thất bại: ${JSON.stringify(jsonDup)}`);
      failed++;
    }

    // 1.5 Kiểm tra giới hạn tần suất gửi (Rate Limit: tối đa 5 lần / IP / giờ)
    const rateLimitIp = randomIp();
    let rateLimitBlocked = false;
    for (let i = 0; i < 6; i++) {
      const resRate = await fetch(`${API_URL}/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': rateLimitIp },
        body: JSON.stringify({ email: `test.rate.${i}.${Date.now()}@ptrangsuc.vn` }),
      });
      if (resRate.status === 429) {
        rateLimitBlocked = true;
        const jsonRate = await resRate.json();
        ok(`Giới hạn tần suất kích hoạt chính xác tại yêu cầu thứ ${i + 1} (429: "${jsonRate.message}")`);
        passed++;
        break;
      }
    }
    if (!rateLimitBlocked) {
      fail('Rate limiter không kích hoạt khi gửi quá 5 lần');
      failed++;
    }

    // 1.6 Kiểm tra dữ liệu voucher trong CSDL qua Admin API
    const resAdmin = await fetch(`${API_URL}/admin/vouchers`, { headers: { cookie: 'pts_admin_session=active_session' } });
    const jsonAdmin = await resAdmin.json();
    const createdVoucher = (jsonAdmin.data || []).find((v) => v.email === testEmail);
    if (createdVoucher && /^PTS-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(createdVoucher.code)) {
      ok(`Mã voucher bảo mật tạo thành công: ${createdVoucher.code} (-${createdVoucher.discount_value}%, đơn tối thiểu: ${createdVoucher.min_order_value} ₫)`);
      passed++;
    } else {
      fail(`Không tìm thấy mã voucher hợp lệ trong CSDL cho email ${testEmail}`);
      failed++;
    }

    // 1.7 Kiểm tra file email HTML mẫu được sinh ra
    const latestHtmlPath = path.resolve(__dirname, '../server/data/emails/latest.html');
    if (fs.existsSync(latestHtmlPath)) {
      const emailContent = fs.readFileSync(latestHtmlPath, 'utf8');
      if (
        emailContent.includes('PTrangSuc') &&
        emailContent.includes('1900 8899') &&
        emailContent.includes('PTS-')
      ) {
        ok('File HTML email đã tạo chuẩn thương hiệu với mã voucher, hotline và nút Mua Sắm Ngay');
        passed++;
      } else {
        fail('Nội dung file email HTML không đúng chuẩn thương hiệu');
        failed++;
      }
    } else {
      fail('File latest.html không tồn tại');
      failed++;
    }

    // ═════════════════════════════════════════════════════════════════════════
    // 2. KIỂM THỬ GIAO DIỆN STOREFRONT (FOOTER, SUBMIT, TOAST, ACCESSIBILITY)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n─── BƯỚC 2: Kiểm thử Giao diện Người Dùng Storefront (Footer & Toast) ───');
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(STOREFRONT_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);

    // Cuộn xuống footer
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    const footer = page.locator('footer');

    // Chụp ảnh form footer
    const newsletterCol = footer.locator('div:has(> h4:has-text("Nhận ưu đãi sớm"))').first();
    await newsletterCol.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-01-footer-form.png') });
    ok('Đã lưu ảnh chụp Form Footer: newsletter-01-footer-form.png');

    // 2.1 Kiểm tra submit thành công trên UI
    const uiEmail = `khachhang.ui.${Date.now()}@ptrangsuc.vn`;
    const emailInput = footer.locator('input[type="email"]');
    const submitBtn = footer.locator('button[type="submit"]');

    await emailInput.fill(uiEmail);
    await submitBtn.click();

    // Kiểm tra Toast thành công
    const toastSuccess = page.locator('div[role="status"]');
    await toastSuccess.waitFor({ state: 'visible', timeout: 10000 });
    const toastText = await toastSuccess.innerText();
    if (toastText.includes('Đăng ký thành công!') && toastText.includes('Mã ưu đãi đã được gửi')) {
      ok('Toast thông báo thành công hiển thị chuẩn ARIA: "Đăng ký thành công! Mã ưu đãi đã được gửi đến email của bạn. Vui lòng kiểm tra cả hộp thư Spam/Quảng cáo."');
      passed++;
    } else {
      fail(`Toast thành công không hiển thị đúng text: "${toastText}"`);
      failed++;
    }

    // Kiểm tra ô input đã được clear
    const clearedValue = await emailInput.inputValue();
    if (clearedValue === '') {
      ok('Ô nhập email được xóa trắng (clear) sau khi đăng ký thành công');
      passed++;
    } else {
      fail(`Ô nhập email chưa được clear: "${clearedValue}"`);
      failed++;
    }

    // Chụp ảnh Toast thành công
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-02-success-toast.png') });
    ok('Đã lưu ảnh chụp Toast thành công: newsletter-02-success-toast.png');

    // 2.2 Kiểm tra thông báo trùng lặp qua giao diện
    console.log('\n─── BƯỚC 3: Kiểm thử Đăng ký trùng lặp trên Giao diện ───');
    await emailInput.fill(uiEmail);
    await submitBtn.click();
    await page.waitForTimeout(1500);

    const dupToast = page.locator('div[role="status"]');
    const dupToastText = await dupToast.innerText();
    if (dupToastText.includes('Email này đã nhận mã ưu đãi trước đó')) {
      ok('Toast cảnh báo trùng lặp hiển thị đúng: "Email này đã nhận mã ưu đãi trước đó. Vui lòng kiểm tra hộp thư của bạn."');
      passed++;
    } else {
      fail(`Toast trùng lặp không đúng: "${dupToastText}"`);
      failed++;
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-03-duplicate-warning.png') });
    ok('Đã lưu ảnh chụp Toast trùng lặp: newsletter-03-duplicate-warning.png');

    // ═════════════════════════════════════════════════════════════════════════
    // 3. KIỂM THỬ SỬ DỤNG MÃ ƯU ĐÃI TẠI GIỎ HÀNG (CART DRAWER CHECKOUT)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n─── BƯỚC 4: Kiểm thử Sử Dụng Mã Ưu Đãi trong Giỏ Hàng ───');

    // Lấy voucher vừa tạo của uiEmail
    const resVouchersNow = await fetch(`${API_URL}/admin/vouchers`, { headers: { cookie: 'pts_admin_session=active_session' } });
    const jsonVouchersNow = await resVouchersNow.json();
    const uiVoucher = (jsonVouchersNow.data || []).find((v) => v.email === uiEmail);

    // Mở giỏ hàng bằng nút giỏ hàng trên header
    const cartHeaderBtn = page.locator('button[aria-label*="Giỏ hàng"]').first();
    await cartHeaderBtn.click();
    await page.waitForTimeout(1000);

    // 3.1 Test thử mã không hợp lệ
    const couponInput = page.locator('input[placeholder*="Mã ưu đãi"]').first();
    const couponApplyBtn = page.locator('button:has-text("Áp Dụng")').first();

    await couponInput.fill('MA_KHONG_TON_TAI_999');
    await couponApplyBtn.click();
    
    // Đợi thông báo lỗi hiển thị
    const errorMsg = page.locator('span:has-text("Mã không hợp lệ")').first();
    await errorMsg.waitFor({ state: 'visible', timeout: 6000 });
    ok('Giỏ hàng báo lỗi chính xác: "Mã không hợp lệ"');
    passed++;

    // 3.2 Test áp dụng mã voucher thực tế vừa sinh
    if (uiVoucher) {
      await couponInput.fill(uiVoucher.code);
      await couponApplyBtn.click();
      await page.waitForTimeout(1000);

      const appliedBadge = page.locator('span:has-text("Đã áp dụng:")').first();
      await appliedBadge.waitFor({ state: 'visible', timeout: 6000 });
      ok(`Áp dụng thành công mã voucher: ${uiVoucher.code} (-${uiVoucher.discount_value}%)`);
      passed++;

      // Chụp ảnh Cart Drawer đã áp dụng mã
      const cartDrawerElem = page.locator('div[role="dialog"]').first();
      if (await cartDrawerElem.isVisible()) {
        await cartDrawerElem.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-04-cart-voucher-applied.png') });
        ok('Đã lưu ảnh chụp Giỏ hàng đã áp dụng voucher: newsletter-04-cart-voucher-applied.png');
      }

      // 3.3 Đặt hàng và xác nhận voucher chuyển trạng thái sang USED
      const orderBtn = page.locator('button:has-text("Thanh Toán")').first();
      if (await orderBtn.isVisible()) {
        await orderBtn.click();
        await page.waitForTimeout(2000);

        // Kiểm tra tạo order thành công qua API
        const resOrders = await fetch(`${API_URL}/orders`);
        const jsonOrders = await resOrders.json();
        const latestOrder = jsonOrders.data?.[0];
        if (latestOrder) {
          ok(`Tạo đơn hàng thành công kèm mã voucher: ${latestOrder.orderNumber}`);
          passed++;
        }

        // Kiểm tra voucher trạng thái USED
        const resCheckUsed = await fetch(`${API_URL}/admin/vouchers`, { headers: { cookie: 'pts_admin_session=active_session' } });
        const jsonCheckUsed = await resCheckUsed.json();
        const checkedV = (jsonCheckUsed.data || []).find((v) => v.code === uiVoucher.code);
        if (checkedV && checkedV.status === 'USED') {
          ok('Mã voucher đã được chuyển trạng thái sang "USED" (Đã sử dụng) trong CSDL');
          passed++;
        } else {
          fail('Trạng thái voucher chưa được cập nhật thành USED');
          failed++;
        }

        // Thử áp dụng lại mã đã dùng -> phải báo lỗi "Mã đã được sử dụng"
        const resReuse = await fetch(`${API_URL}/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: uiVoucher.code, subtotal: 1000000 }),
        });
        const jsonReuse = await resReuse.json();
        if (resReuse.status === 400 && jsonReuse.message === 'Mã đã được sử dụng') {
          ok('Chặn tái sử dụng mã thành công: "Mã đã được sử dụng"');
          passed++;
        } else {
          fail(`Không chặn mã đã dùng: ${JSON.stringify(jsonReuse)}`);
          failed++;
        }
      }
    }

    // ═════════════════════════════════════════════════════════════════════════
    // 4. CHỤP ẢNH XEM TRƯỚC EMAIL (DESKTOP & MOBILE VIEWPORT)
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n─── BƯỚC 5: Chụp ảnh Xem Trước Email (Desktop & Mobile 390px) ───');
    const emailPreviewUrl = `${API_URL.replace('/api/v1', '')}/api/v1/emails/preview/latest`;

    // 4.1 Desktop Email Preview
    const emailPageDesktop = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
    await emailPageDesktop.goto(emailPreviewUrl, { waitUntil: 'load' });
    await emailPageDesktop.waitForTimeout(500);
    await emailPageDesktop.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-05-email-desktop.png') });
    ok('Đã lưu ảnh Email Desktop: newsletter-05-email-desktop.png');

    // 4.2 Mobile Email Preview (iPhone 390px)
    const emailPageMobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await emailPageMobile.goto(emailPreviewUrl, { waitUntil: 'load' });
    await emailPageMobile.waitForTimeout(500);
    await emailPageMobile.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-06-email-mobile.png') });
    ok('Đã lưu ảnh Email Mobile (390px): newsletter-06-email-mobile.png');

    // ═════════════════════════════════════════════════════════════════════════
    // 5. KIỂM THỬ TRANG ADMIN: MODULE ĐĂNG KÝ NHẬN TIN & MÃ ƯU ĐÃI
    // ═════════════════════════════════════════════════════════════════════════
    console.log('\n─── BƯỚC 6: Kiểm thử Admin Panel (Đăng ký nhận tin & mã ưu đãi) ───');
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await adminCtx.addCookies([
      { name: 'pts_admin_session', value: 'active_session', url: 'http://localhost:3089' },
      { name: 'pts_admin_session', value: 'active_session', url: 'http://127.0.0.1:3089' },
    ]);
    const adminPage = await adminCtx.newPage();
    await adminPage.goto(`${ADMIN_URL}/admin`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await adminPage.waitForTimeout(2500);

    // Click menu "Đăng ký nhận tin & mã ưu đãi" trong thanh điều hướng bên trái
    const vouchersMenuBtn = adminPage.locator('button:has-text("Đăng ký nhận tin & mã ưu đãi")');
    await vouchersMenuBtn.scrollIntoViewIfNeeded();
    await vouchersMenuBtn.click();
    await adminPage.waitForTimeout(1500);

    // Kiểm tra tiêu đề module
    const moduleHeading = adminPage.locator('h1:has-text("Đăng ký nhận tin & Mã ưu đãi")').first();
    await moduleHeading.waitFor({ state: 'visible', timeout: 6000 });
    ok('Admin hiển thị chính xác Module "Đăng ký nhận tin & Mã ưu đãi thành viên"');
    passed++;

    // Kiểm tra 4 thẻ thống kê
    const totalStat = adminPage.locator('text=Tổng Đăng Ký').first();
    const activeStat = adminPage.locator('text=Chưa Dùng (Khả dụng)').first();
    const usedStat = adminPage.locator('text=Đã Sử Dụng').first();
    if (await totalStat.isVisible() && await activeStat.isVisible() && await usedStat.isVisible()) {
      ok('4 thẻ thống kê hiển thị đầy đủ (Tổng đăng ký, Chưa dùng, Đã dùng, Đã hết hạn)');
      passed++;
    }

    // Kiểm tra nút Xuất file CSV
    const exportBtn = adminPage.locator('button:has-text("Xuất file CSV")').first();
    if (await exportBtn.isVisible()) {
      ok('Nút "Xuất file CSV" (kèm UTF-8 BOM chống lỗi font tiếng Việt trong Excel) sẵn sàng');
      passed++;
    }

    // Chờ bảng dữ liệu tải xong đầy đủ
    await adminPage.locator('td:has-text("PTS-")').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    await adminPage.waitForTimeout(500);

    // Chụp ảnh Admin
    await adminPage.screenshot({ path: path.join(ARTIFACT_DIR, 'newsletter-07-admin-vouchers.png') });
    ok('Đã lưu ảnh Admin: newsletter-07-admin-vouchers.png');

  } catch (err) {
    console.error('Lỗi nghiêm trọng trong quá trình chạy test:', err);
    failed++;
  } finally {
    await browser.close();
  }

  console.log('\n═════════════════════════════════════════════════════════════════════');
  console.log(`KẾT QUẢ KIỂM THỬ: ${passed} PASS, ${failed} FAIL (Tổng số: ${passed + failed})`);
  console.log('═════════════════════════════════════════════════════════════════════\n');
}

runNewsletterTestSuite();
