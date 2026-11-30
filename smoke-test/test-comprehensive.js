const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const STOREFRONT_URL = 'http://localhost:3088';
const ADMIN_URL = 'http://localhost:3089';

function ok(msg) { console.log(`  ✅ ${msg}`); }
function warn(msg) { console.warn(`  ⚠️  ${msg}`); }

async function runComprehensiveTests() {
  console.log('🚀 Bắt đầu kiểm thử toàn diện Typography Times New Roman & Trắc nghiệm Phong thủy mới...\n');
  const browser = await chromium.launch({ headless: true });
  let passed = 0, failed = 0;

  try {
    // ═════════════════════════════════════════════════════════════════
    // TEST 1: STOREFRONT HOMEPAGE (1280px) — FONT FAMILY & FONT SIZES
    // ═════════════════════════════════════════════════════════════════
    console.log('── KIỂM THỬ 1: Typography Storefront (1280px) ──');
    const ctx1280 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx1280.newPage();

    await page.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    const typography = await page.evaluate(() => {
      const getFs = (sel) => {
        const el = document.querySelector(sel);
        return el ? parseFloat(window.getComputedStyle(el).fontSize) : null;
      };
      const getFf = (sel) => {
        const el = document.querySelector(sel);
        return el ? window.getComputedStyle(el).fontFamily : null;
      };

      return {
        bodyFf: window.getComputedStyle(document.body).fontFamily,
        bodyFs: parseFloat(window.getComputedStyle(document.body).fontSize),
        h1Ff: getFf('h1'),
        h1Fs: getFs('h1'),
        navFf: getFf('header nav a'),
        navFs: getFs('header nav a'),
        heroBtnFs: getFs('section a[href="/nhan"], section button'),
        promoFs: getFs('header .tracking-wider'),
        footerHeadingFs: getFs('footer h4'),
        footerLinkFs: getFs('footer li a'),
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  Storefront Typography computed:', typography);

    if (typography.bodyFf.toLowerCase().includes('times')) {
      ok(`Body font-family là Times New Roman: "${typography.bodyFf}"`); passed++;
    } else {
      warn(`Body font-family không phải Times: "${typography.bodyFf}"`); failed++;
    }

    if (typography.bodyFs >= 17) {
      ok(`Body font-size >= 17px/18px: ${typography.bodyFs}px`); passed++;
    } else {
      warn(`Body font-size nhỏ hơn 17px: ${typography.bodyFs}px`); failed++;
    }

    if (typography.h1Fs >= 40) {
      ok(`Hero H1 font-size clamp đạt >= 40px: ${typography.h1Fs}px`); passed++;
    } else {
      warn(`Hero H1 font-size nhỏ hơn 40px: ${typography.h1Fs}px`); failed++;
    }

    if (typography.navFs >= 16) {
      ok(`Nav link font-size >= 16px: ${typography.navFs}px`); passed++;
    } else {
      warn(`Nav link font-size nhỏ hơn 16px: ${typography.navFs}px`); failed++;
    }

    if (!typography.hasHorizontalScroll) {
      ok('Giao diện 1280px không bị tràn ngang (No horizontal scroll overflow)'); passed++;
    } else {
      warn('Giao diện 1280px bị tràn ngang!'); failed++;
    }

    // Screenshots
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-header-and-hero-1280px.png') });
    console.log('     📸 Đã lưu 01-header-and-hero-1280px.png');

    // Scroll to category grid
    const catGrid = page.locator('text=Khám Phá Theo Danh Mục').first();
    await catGrid.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '02-category-grid-1280px.png') });
    console.log('     📸 Đã lưu 02-category-grid-1280px.png');

    // Scroll to Product Cards
    const prodSec = page.locator('article').first();
    await prodSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '04-product-card-typography.png') });
    console.log('     📸 Đã lưu 04-product-card-typography.png');

    // Scroll to Footer
    const footer = page.locator('footer').first();
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '03-footer-1280px.png') });
    console.log('     📸 Đã lưu 03-footer-1280px.png');

    // ═════════════════════════════════════════════════════════════════
    // TEST 2: ADMIN APP (PORT 3089) — FONT FAMILY & SCALED FONT SIZE
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 2: Typography Admin Dashboard (Port 3089) ──');
    const adminPage = await ctx1280.newPage();
    try {
      await adminPage.goto(ADMIN_URL, { waitUntil: 'networkidle', timeout: 15000 });
      await adminPage.waitForTimeout(1000);

      const adminTypo = await adminPage.evaluate(() => {
        return {
          bodyFf: window.getComputedStyle(document.body).fontFamily,
          bodyFs: parseFloat(window.getComputedStyle(document.body).fontSize),
          btnFf: document.querySelector('button') ? window.getComputedStyle(document.querySelector('button')).fontFamily : null,
          tableFf: document.querySelector('table') ? window.getComputedStyle(document.querySelector('table')).fontFamily : null,
        };
      });

      console.log('  Admin Typography computed:', adminTypo);
      if (adminTypo.bodyFf.toLowerCase().includes('times')) {
        ok(`Admin body sử dụng Times New Roman: "${adminTypo.bodyFf}"`); passed++;
      } else {
        warn(`Admin body font không phải Times: "${adminTypo.bodyFf}"`); failed++;
      }

      if (adminTypo.bodyFs >= 16) {
        ok(`Admin base font-size >= 16px: ${adminTypo.bodyFs}px`); passed++;
      } else {
        warn(`Admin font-size nhỏ hơn 16px: ${adminTypo.bodyFs}px`); failed++;
      }

      await adminPage.screenshot({ path: path.join(ARTIFACT_DIR, '11-admin-times-new-roman-scaled.png') });
      console.log('     📸 Đã lưu 11-admin-times-new-roman-scaled.png');
    } catch (err) {
      console.warn('  ⚠️ Không thể truy cập Admin:', err.message);
    } finally {
      await adminPage.close();
    }

    // ═════════════════════════════════════════════════════════════════
    // TEST 3: CATEGORY PAGE & SUPPORT PAGE TYPOGRAPHY
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 3: Trang Danh mục & Trang Hỗ trợ ──');
    await page.goto(`${STOREFRONT_URL}/nhan`, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '12-category-page-scaled.png') });
    console.log('     📸 Đã lưu 12-category-page-scaled.png');

    await page.goto(`${STOREFRONT_URL}/ho-tro/huong-dan-do-size`, { waitUntil: 'networkidle', timeout: 20000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '13-support-page-scaled.png') });
    console.log('     📸 Đã lưu 13-support-page-scaled.png');

    // ═════════════════════════════════════════════════════════════════
    // TEST 4: TRẮC NGHIỆM PHONG THỦY MỚI (8 BƯỚC + RESULT)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 4: Quy trình 8 bước Trắc nghiệm Phong thủy (1992 Nhâm Thân -> Kim) ──');
    await page.goto(`${STOREFRONT_URL}/trac-nghiem-phong-thuy`, { waitUntil: 'networkidle', timeout: 25000 });
    await page.waitForTimeout(800);

    const h1 = await page.locator('h1').first().textContent();
    if (h1 && h1.includes('Trắc nghiệm phong thủy')) {
      ok(`Tiêu đề trang trắc nghiệm: "${h1.trim()}"`); passed++;
    }

    const clickNext = async () => {
      await page.locator('main button:has-text("Tiếp tục")').click();
      await page.waitForTimeout(600);
    };

    // BƯỚC 1: Ngày sinh
    console.log('  → Kiểm tra Bước 1 & Live Lunar Preview...');
    const dateInput = page.locator('input[type="date"]');
    await dateInput.fill('1992-08-10');
    await page.waitForTimeout(500);

    const livePreviewText = await page.locator('text=Năm Âm Lịch:').locator('..').textContent();
    console.log(`    Live preview: "${livePreviewText?.replace(/\s+/g, ' ').trim()}"`);
    if (livePreviewText && livePreviewText.includes('1992') && livePreviewText.includes('Nhâm Thân') && livePreviewText.includes('Kiếm Phong Kim')) {
      ok('Live Lunar Preview quy đổi chính xác 1992 Nhâm Thân – Kiếm Phong Kim'); passed++;
    } else {
      warn(`Live preview không khớp: "${livePreviewText}"`); failed++;
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '05-quiz-step1-lunar-conversion.png') });
    console.log('     📸 Đã lưu 05-quiz-step1-lunar-conversion.png');

    // Chuyển sang Bước 2
    await clickNext();

    // BƯỚC 2: Giới tính
    console.log('  → Bước 2: Giới tính');
    await page.locator('main button:has-text("Nữ")').first().click();
    await clickNext();

    // BƯỚC 3: Chọn cho ai
    console.log('  → Bước 3: Đối tượng & Quà tặng');
    // Test toggle người nhận quà
    await page.locator('main button:has-text("Tặng vợ hoặc người yêu")').click();
    await page.waitForTimeout(400);

    const recipientInputVisible = await page.locator('text=Nhập ngày sinh người nhận').isVisible();
    if (recipientInputVisible) {
      ok('Trường ngày sinh người nhận quà hiển thị khi chọn mua tặng'); passed++;
    } else {
      warn('Trường ngày sinh người nhận quà không hiển thị'); failed++;
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '06-quiz-step3-recipient.png') });
    console.log('     📸 Đã lưu 06-quiz-step3-recipient.png');

    // Chọn lại cho chính mình để tiếp tục
    await page.locator('main button:has-text("Cho chính mình")').click();
    await clickNext();

    // BƯỚC 4: Dịp sử dụng
    console.log('  → Bước 4: Dịp sử dụng');
    await page.locator('main button:has-text("Đeo hằng ngày")').click();
    await clickNext();

    // BƯỚC 5: Loại trang sức (Multi-select)
    console.log('  → Bước 5: Loại trang sức (Multi-select)');
    await page.locator('main button:has-text("Nhẫn")').first().click();
    await page.locator('main button:has-text("Vòng tay")').first().click();
    await clickNext();

    // BƯỚC 6: Phong cách
    console.log('  → Bước 6: Phong cách thiết kế');
    await page.locator('main button:has-text("Tối giản thanh lịch")').click();
    await clickNext();

    // BƯỚC 7: Chất liệu & Dị ứng
    console.log('  → Bước 7: Chất liệu & Da nhạy cảm / Dị ứng');
    await page.locator('main button:has-text("Vàng 18K")').first().click();
    // Check da nhạy cảm
    await page.locator('main button:has-text("Có da nhạy cảm")').click();
    await page.waitForTimeout(400);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '07-quiz-step7-allergy-material.png') });
    console.log('     📸 Đã lưu 07-quiz-step7-allergy-material.png');

    await clickNext();

    // BƯỚC 8: Ngân sách & Mức độ ưu tiên
    console.log('  → Bước 8: Ngân sách & Xem kết quả');
    await page.locator('main button:has-text("5 đến 10 triệu")').click();
    await page.locator('main button:has-text("Hợp bản mệnh")').click();

    // Submit xem kết quả
    await page.locator('main button:has-text("Xem kết quả phong thủy")').click();
    await page.waitForTimeout(1200);

    // BƯỚC 9: MÀN HÌNH KẾT QUẢ
    console.log('  → Bước 9: Màn hình kết quả Bản Mệnh');
    const resultHeading = await page.locator('text=Kiếm Phong Kim').first().textContent();
    if (resultHeading && resultHeading.includes('Kiếm Phong Kim')) {
      ok(`Hiển thị chuẩn Nạp Âm: "${resultHeading.trim()}"`); passed++;
    } else {
      warn(`Không tìm thấy Kiếm Phong Kim: "${resultHeading}"`); failed++;
    }

    const elementTag = await page.locator('text=Mệnh Kim').first().textContent();
    if (elementTag && elementTag.includes('Mệnh Kim')) {
      ok(`Xác định chuẩn ngũ hành: "${elementTag.trim()}"`); passed++;
    }

    const tuongSinhDesc = await page.locator('text=Thổ sinh Kim').first().textContent();
    if (tuongSinhDesc) {
      ok('Hiển thị quy luật ngũ hành tương sinh: Thổ sinh Kim'); passed++;
    }

    // Kiểm tra sản phẩm gợi ý
    const recCardsCount = await page.locator('main article').count();
    console.log(`    Số sản phẩm gợi ý hiển thị: ${recCardsCount}`);
    if (recCardsCount >= 3) {
      ok(`Hiển thị danh sách sản phẩm gợi ý cá nhân hóa (${recCardsCount} sản phẩm)`); passed++;
    } else {
      warn(`Số sản phẩm gợi ý ít hơn 3: ${recCardsCount}`); failed++;
    }

    // Kiểm tra nút Thêm giỏ hàng trên thẻ gợi ý
    const addBtn = page.locator('main article button:has-text("Thêm giỏ")').first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(800);
      const cartTitleVisible = await page.locator('text=Giỏ Hàng Của Bạn').isVisible();
      if (cartTitleVisible) {
        ok('Nút Thêm Giỏ Hàng từ kết quả trắc nghiệm kích hoạt CartDrawer thành công'); passed++;
        // Đóng cart
        await page.locator('button[aria-label="Đóng"]').click();
        await page.waitForTimeout(500);
      }
    }

    // Kiểm tra nút Sao chép liên kết
    const copyBtn = page.locator('button:has-text("Sao chép liên kết kết quả")');
    if (await copyBtn.isVisible()) {
      await copyBtn.click();
      await page.waitForTimeout(400);
      const copyText = await copyBtn.textContent();
      if (copyText && copyText.includes('Đã sao chép')) {
        ok('Nút Chia sẻ / Sao chép liên kết hoạt động tốt (phản hồi "Đã sao chép!")'); passed++;
      }
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '08-quiz-result-kim-1992.png') });
    console.log('     📸 Đã lưu 08-quiz-result-kim-1992.png');

    // ═════════════════════════════════════════════════════════════════
    // TEST 5: TEST CASE 2 — 1995 ẤT HỢI (MỆNH HỎA · SƠN ĐẦU HỎA)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 5: Test Case 2 (1995 Ất Hợi -> Sơn Đầu Hỏa / Hỏa) ──');
    await page.locator('button:has-text("Làm lại trắc nghiệm")').click();
    await page.waitForTimeout(800);

    const dateInput2 = page.locator('input[type="date"]');
    await dateInput2.fill('1995-05-12');
    await page.waitForTimeout(400);
    await clickNext(); // Bước 1 -> 2
    await page.locator('main button:has-text("Nữ")').first().click(); // Bước 2: Nữ
    await clickNext(); // Bước 2 -> 3
    await page.locator('main button:has-text("Cho chính mình")').click(); // Bước 3: Mình
    await clickNext(); // Bước 3 -> 4
    await page.locator('main button:has-text("Dự tiệc, sự kiện")').click(); // Bước 4
    await clickNext(); // Bước 4 -> 5
    await page.locator('main button:has-text("Dây chuyền")').first().click(); // Bước 5
    await clickNext(); // Bước 5 -> 6
    await page.locator('main button:has-text("Cổ điển sang trọng")').click(); // Bước 6
    await clickNext(); // Bước 6 -> 7
    await page.locator('main button:has-text("Vàng 18K")').first().click(); // Bước 7
    await clickNext(); // Bước 7 -> 8
    await page.locator('main button:has-text("Trên 10 triệu")').click(); // Bước 8
    await page.locator('main button:has-text("Hợp bản mệnh")').click();
    await page.locator('main button:has-text("Xem kết quả phong thủy")').click();
    await page.waitForTimeout(1200);

    const hoaHeading = await page.locator('text=Sơn Đầu Hỏa').first().textContent();
    if (hoaHeading && hoaHeading.includes('Sơn Đầu Hỏa')) {
      ok(`Xác định đúng Sơn Đầu Hỏa: "${hoaHeading.trim()}"`); passed++;
    } else {
      warn(`Không tìm thấy Sơn Đầu Hỏa: "${hoaHeading}"`); failed++;
    }

    const hoaElement = await page.locator('text=Mệnh Hỏa').first().textContent();
    if (hoaElement && hoaElement.includes('Mệnh Hỏa')) {
      ok(`Xác định đúng Mệnh Hỏa: "${hoaElement.trim()}"`); passed++;
    }

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '09-quiz-result-hoa-1995.png') });
    console.log('     📸 Đã lưu 09-quiz-result-hoa-1995.png');

    // ═════════════════════════════════════════════════════════════════
    // TEST 6: RESPONSIVE CHECK (390px Mobile iPhone 12/13/14)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 6: Mobile 390px Responsive Check ──');
    const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page390 = await ctx390.newPage();
    await page390.goto(`${STOREFRONT_URL}/trac-nghiem-phong-thuy`, { waitUntil: 'networkidle', timeout: 20000 });
    await page390.waitForTimeout(600);

    const mobileOverflow = await page390.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });

    if (!mobileOverflow) {
      ok('Giao diện Mobile 390px hoàn toàn không bị tràn ngang (No horizontal overflow)'); passed++;
    } else {
      warn('Giao diện Mobile 390px bị tràn ngang!'); failed++;
    }

    await page390.screenshot({ path: path.join(ARTIFACT_DIR, '10-quiz-mobile-390px.png') });
    console.log('     📸 Đã lưu 10-quiz-mobile-390px.png');

    await ctx390.close();
    await ctx1280.close();

    console.log(`\n🎉 HOÀN TẤT KIỂM THỬ: ${passed} PASS, ${failed} FAIL`);
  } catch (err) {
    console.error('Lỗi kiểm thử:', err);
  } finally {
    await browser.close();
  }
}

runComprehensiveTests();
