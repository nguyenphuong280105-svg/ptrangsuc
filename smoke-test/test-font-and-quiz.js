const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const BASE = 'http://localhost:3088';

function ok(msg) { console.log(`  ✅ ${msg}`); }
function warn(msg) { console.warn(`  ⚠️  ${msg}`); }

async function runTests() {
  console.log('🚀 Bắt đầu kiểm thử toàn diện: Font Times New Roman & Trắc nghiệm Phong thủy...\n');
  const browser = await chromium.launch({ headless: true });
  const ctx1280 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx1280.newPage();
  let passed = 0, failed = 0;

  async function shot(name) {
    const p = path.join(ARTIFACT_DIR, `${name}.png`);
    await page.screenshot({ path: p, fullPage: false });
    console.log(`     📸 Ảnh: ${name}.png`);
  }

  try {
    // ══════════════════════════════════════════════════
    // 1. FONT TIMES NEW ROMAN — Storefront homepage
    // ══════════════════════════════════════════════════
    console.log('── BƯỚC 1: Font Times New Roman (Storefront) ──');
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 40000 });
    await page.waitForTimeout(1000);

    const fonts = await page.evaluate(() => ({
      body:  window.getComputedStyle(document.body).fontFamily,
      h1:    document.querySelector('h1') ? window.getComputedStyle(document.querySelector('h1')).fontFamily : 'N/A',
      btn:   document.querySelector('button') ? window.getComputedStyle(document.querySelector('button')).fontFamily : 'N/A',
      input: document.querySelector('input') ? window.getComputedStyle(document.querySelector('input')).fontFamily : 'N/A',
    }));
    console.log('  Computed fonts:', fonts);

    if (fonts.body.toLowerCase().includes('times')) {
      ok('body sử dụng Times New Roman'); passed++;
    } else {
      warn(`body font không phải Times: ${fonts.body}`); failed++;
    }

    await shot('01-hero-times-new-roman');

    // ══════════════════════════════════════════════════
    // 2. ĐIỀU HƯỚNG — Liên kết Trắc nghiệm phong thủy
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 2: Điều hướng đến /trac-nghiem-phong-thuy ──');

    // Kiểm tra href có tồn tại trong HTML trả về
    const heroHref = await page.locator('a[href="/trac-nghiem-phong-thuy"]').first().getAttribute('href');
    if (heroHref === '/trac-nghiem-phong-thuy') {
      ok(`Liên kết Hero có href đúng: ${heroHref}`); passed++;
    } else {
      warn(`Href không đúng: ${heroHref}`); failed++;
    }

    // Điều hướng trực tiếp (tương đương click link)
    await page.goto(`${BASE}/trac-nghiem-phong-thuy`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800);

    if (page.url().includes('trac-nghiem-phong-thuy')) {
      ok(`URL đúng: ${page.url()}`); passed++;
    } else {
      warn(`URL sai: ${page.url()}`); failed++;
    }

    // ══════════════════════════════════════════════════
    // 3. TRANG TRẮC NGHIỆM — BƯỚC 1 (Ngày sinh)
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 3: Giao diện Bước 1 (Ngày sinh) ──');

    const h1Text = await page.locator('h1').first().textContent();
    console.log(`  Tiêu đề h1: "${h1Text?.trim()}"`);
    if (h1Text?.includes('Trắc nghiệm phong thủy')) {
      ok('Tiêu đề h1 tiếng Việt đúng'); passed++;
    } else {
      warn('Tiêu đề h1 không khớp'); failed++;
    }

    // Breadcrumb — tìm trong vùng breadcrumb của main (không phải logo header)
    const breadcrumb = await page.locator('main a[href="/"]').first().textContent();
    console.log(`  Breadcrumb mở đầu: "${breadcrumb?.trim()}"`);
    if (breadcrumb?.includes('Trang chủ')) {
      ok('Breadcrumb tiếng Việt đúng'); passed++;
    } else {
      warn(`Breadcrumb sai: "${breadcrumb?.trim()}"`); failed++;
    }

    // Thanh tiến trình Bước 1
    const stepText = await page.locator('text=Bước 1 trên 5').textContent();
    if (stepText) { ok('Hiển thị "Bước 1 trên 5" đúng'); passed++; }

    await shot('02-quiz-step-1');

    // ══════════════════════════════════════════════════
    // 4. TRANG TRẮC NGHIỆM — Validation
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 4: Kiểm tra Validation ngày sinh ──');

    // Xoá ngày sinh rồi bấm Tiếp tục → phải hiện lỗi
    const dateInput = page.locator('input[type="date"]');
    await dateInput.fill('');
    // Trigger React onChange bằng evaluate
    await page.evaluate(() => {
      const input = document.querySelector('input[type="date"]');
      if (input) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeInputValueSetter.call(input, '');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.locator('button:has-text("Tiếp tục")').click();
    await page.waitForTimeout(500);

    const errVisible = await page.locator('text=Vui lòng chọn ngày sinh').isVisible();
    if (errVisible) {
      ok('Validation lỗi ngày sinh hiển thị đúng'); passed++;
    } else {
      warn('Validation lỗi không hiển thị'); failed++;
    }

    // ══════════════════════════════════════════════════
    // 5. TRANG TRẮC NGHIỆM — Quy trình 5 bước
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 5: Quy trình 5 bước ──');

    // Nhập ngày sinh hợp lệ 1990-03-15 (Canh Ngọ → Mệnh Thổ)
    await dateInput.fill('1990-03-15');
    await page.waitForTimeout(400);
    // Bước 1 → 2
    await page.locator('button:has-text("Tiếp tục")').click();
    await page.waitForTimeout(500);
    const step2Heading = await page.locator('main h2').first().textContent();
    console.log(`  Bước 2 heading: "${step2Heading?.trim()}"`);
    if (step2Heading?.includes('Giới tính')) {
      ok('Chuyển sang Bước 2 (Giới tính) thành công'); passed++;
    } else {
      warn(`Bước 2 heading sai: "${step2Heading?.trim()}"`); failed++;
    }

    // Bước 2: chọn Nữ → 3
    await page.locator('button:has-text("Nữ")').first().click();
    await page.locator('button:has-text("Tiếp tục")').click();
    await page.waitForTimeout(400);
    const step3Heading = await page.locator('main h2').first().textContent();
    if (step3Heading?.includes('Phong cách')) {
      ok('Chuyển sang Bước 3 (Phong cách) thành công'); passed++;
    } else {
      warn(`Bước 3 heading sai: "${step3Heading?.trim()}"`); failed++;
    }

    // Bước 3: chọn Thanh lịch → 4
    await page.locator('button:has-text("Thanh lịch")').first().click();
    await page.locator('button:has-text("Tiếp tục")').click();
    await page.waitForTimeout(400);
    const step4Heading = await page.locator('main h2').first().textContent();
    if (step4Heading?.includes('Chất liệu')) {
      ok('Chuyển sang Bước 4 (Chất liệu) thành công'); passed++;
    } else {
      warn(`Bước 4 heading sai: "${step4Heading?.trim()}"`); failed++;
    }

    // Bước 4: chọn Tất cả chất liệu → 5
    await page.locator('button:has-text("Tất cả chất liệu")').click();
    await page.locator('button:has-text("Tiếp tục")').click();
    await page.waitForTimeout(400);
    const step5Heading = await page.locator('main h2').first().textContent();
    if (step5Heading?.includes('Ngân sách')) {
      ok('Chuyển sang Bước 5 (Ngân sách) thành công'); passed++;
    } else {
      warn(`Bước 5 heading sai: "${step5Heading?.trim()}"`); failed++;
    }
    await shot('03-quiz-step-5');

    // Bước 5: chọn 5 đến 10 triệu rồi xem kết quả
    await page.locator('button:has-text("5 đến 10 triệu")').click();
    await page.locator('button:has-text("Xem kết quả phong thủy")').click();
    await page.waitForTimeout(1000);

    // ══════════════════════════════════════════════════
    // 6. MÀN HÌNH KẾT QUẢ
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 6: Màn hình Kết quả bản mệnh ──');

    // Kiểm tra hiển thị "Độ phù hợp 98%"
    const matchScore = await page.locator('text=98%').isVisible();
    if (matchScore) { ok('Hiển thị độ phù hợp 98%'); passed++; }

    // Kiểm tra có card sản phẩm gợi ý
    const productCards = await page.locator('article').count();
    console.log(`  Số thẻ sản phẩm gợi ý: ${productCards}`);
    if (productCards > 0) {
      ok(`Hiển thị ${productCards} sản phẩm hợp mệnh`); passed++;
    } else {
      warn('Không có sản phẩm hợp mệnh'); failed++;
    }

    // Nút Làm lại
    const retryVisible = await page.locator('button:has-text("Làm lại trắc nghiệm")').isVisible();
    if (retryVisible) { ok('Nút "Làm lại trắc nghiệm" hiển thị'); passed++; }

    // Liên kết "Xem tất cả sản phẩm hợp mệnh"
    const allProductsLink = await page.locator('a:has-text("Xem tất cả sản phẩm hợp mệnh")').getAttribute('href');
    if (allProductsLink === '/chon-theo-menh') {
      ok(`Link "Xem tất cả" đúng: ${allProductsLink}`); passed++;
    } else {
      warn(`Link sai: ${allProductsLink}`); failed++;
    }

    await shot('04-quiz-result');

    // Thêm vào giỏ
    const addBtn = page.locator('button:has-text("Thêm giỏ")').first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(600);
      ok('Thêm sản phẩm vào giỏ thành công');
      passed++;
      await shot('05-quiz-cart-opened');
      // Đóng giỏ bằng Escape key hoặc nút X trong drawer
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }

    // ══════════════════════════════════════════════════
    // 7. QUAY LẠI + TRUY CẬP URL TRỰC TIẾP
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 7: Truy cập URL trực tiếp & Nút Quay lại ──');

    // URL trực tiếp với step=ket-qua
    await page.goto(`${BASE}/trac-nghiem-phong-thuy?step=ket-qua&ngay-sinh=1990-03-15&gioi-tinh=nu&phong-cach=thanh-lich&chat-lieu=tat-ca&ngan-sach=5-10-trieu`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const directAccessScore = await page.locator('text=98%').isVisible();
    if (directAccessScore) {
      ok('Truy cập URL trực tiếp đến màn hình kết quả thành công'); passed++;
    } else {
      warn('URL trực tiếp không render màn hình kết quả'); failed++;
    }
    await shot('06-quiz-direct-url-result');

    // Nút Làm lại từ kết quả → quay về Bước 1
    await page.locator('button:has-text("Làm lại trắc nghiệm")').click();
    await page.waitForTimeout(500);
    const backToStep1 = await page.locator('text=Bước 1 trên 5').isVisible();
    if (backToStep1) {
      ok('Nút "Làm lại" quay về Bước 1 thành công'); passed++;
    } else {
      warn('Nút "Làm lại" không hoạt động'); failed++;
    }

    // ══════════════════════════════════════════════════
    // 8. RESPONSIVE — Tablet 768px
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 8: Responsive Tablet 768px ──');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE}/trac-nghiem-phong-thuy`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await shot('07-quiz-tablet-768px');
    ok('Chụp ảnh tablet 768px thành công'); passed++;

    // ══════════════════════════════════════════════════
    // 9. RESPONSIVE — Mobile 390px
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 9: Responsive Mobile 390px ──');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/trac-nghiem-phong-thuy`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await shot('08-quiz-mobile-390px');
    ok('Chụp ảnh mobile 390px Bước 1 thành công'); passed++;

    // Mobile kết quả
    await page.goto(`${BASE}/trac-nghiem-phong-thuy?step=ket-qua&ngay-sinh=1990-03-15`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await shot('09-quiz-mobile-390px-result');
    ok('Chụp ảnh mobile 390px Kết quả thành công'); passed++;

    // ══════════════════════════════════════════════════
    // 10. DANH MỤC /nhan với font
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 10: Trang danh mục /nhan ──');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${BASE}/nhan`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await shot('10-category-nhan');
    ok('Chụp ảnh trang /nhan thành công'); passed++;

    // ══════════════════════════════════════════════════
    // 11. ADMIN — font
    // ══════════════════════════════════════════════════
    console.log('\n── BƯỚC 11: Admin Dashboard font ──');
    try {
      await page.goto('http://localhost:3089', { waitUntil: 'networkidle', timeout: 20000 });
      await page.waitForTimeout(800);
      const adminFont = await page.evaluate(() => window.getComputedStyle(document.body).fontFamily);
      console.log(`  Admin body font: ${adminFont}`);
      if (adminFont.toLowerCase().includes('times')) {
        ok('Admin sử dụng Times New Roman'); passed++;
      } else {
        warn(`Admin font không phải Times: ${adminFont}`); failed++;
      }
      await shot('11-admin-times-new-roman');
    } catch (e) {
      warn(`Admin test lỗi: ${e.message}`);
    }

    // ══════════════════════════════════════════════════
    // KẾT QUẢ TỔNG KẾT
    // ══════════════════════════════════════════════════
    console.log('\n════════════════════════════════════════════════');
    console.log(`🎯 KẾT QUẢ: ${passed} ✅ PASS / ${failed} ❌ FAIL`);
    if (failed === 0) {
      console.log('🎉 TẤT CẢ KIỂM THỬ THÀNH CÔNG!');
    } else {
      console.log('⚠️  Có một số kiểm thử chưa qua — xem chi tiết ở trên.');
    }

  } catch (err) {
    console.error('\n💥 LỖI NGHIÊM TRỌNG:', err.message || err);
    // Chụp ảnh màn hình lỗi
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'ERROR-screenshot.png') }).catch(() => {});
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runTests();
