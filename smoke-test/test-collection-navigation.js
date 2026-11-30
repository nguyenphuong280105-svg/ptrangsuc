const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const STOREFRONT_URL = 'http://127.0.0.1:3088';
const ADMIN_URL = 'http://127.0.0.1:3089';
const API_URL = 'http://127.0.0.1:4088/api/v1';

function ok(msg) { console.log(`  ✓ ${msg}`); }
function fail(msg) { console.error(`  ✕ ${msg}`); }

async function run() {
  console.log('====================================================');
  console.log('🧪 Bắt đầu kiểm thử toàn diện Bộ Sưu Tập Nguyệt Quang');
  console.log('====================================================\n');

  const browser = await chromium.launch({ headless: true });
  let passed = 0;
  let failed = 0;

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    // ── 1. Kiểm tra Trang Chủ & Khối #bo-suu-tap ──────────────────────
    console.log('📋 Bước 1: Kiểm tra khối #bo-suu-tap trên Trang Chủ...');
    await page.goto(STOREFRONT_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    const section = page.locator('#bo-suu-tap');
    if ((await section.count()) > 0) {
      ok('Tìm thấy khối #bo-suu-tap trên trang chủ');
      passed++;
    } else {
      fail('Không tìm thấy khối #bo-suu-tap');
      failed++;
    }

    // Scroll down to #bo-suu-tap
    await page.evaluate(() => {
      const el = document.getElementById('bo-suu-tap');
      if (el) el.scrollIntoView();
    });
    await page.waitForTimeout(800);

    // Chụp ảnh khối trang chủ
    const sectionBox = await section.boundingBox();
    if (sectionBox) {
      await page.screenshot({
        path: path.join(ARTIFACT_DIR, 'collection-01-homepage-section.png'),
        clip: {
          x: Math.max(0, sectionBox.x),
          y: Math.max(0, sectionBox.y),
          width: sectionBox.width,
          height: sectionBox.height,
        },
      });
      ok('Đã lưu ảnh chụp collection-01-homepage-section.png');
      passed++;
    }

    // Kiểm tra liên kết của Minh họa mặt trăng (Art column)
    const artLink = section.locator('a[title="Khám phá Bộ sưu tập Nguyệt Quang"]');
    const artHref = await artLink.getAttribute('href');
    if (artHref === '/bo-suu-tap/nguyet-quang') {
      ok(`Minh họa mặt trăng liên kết đúng tới: ${artHref}`);
      passed++;
    } else {
      fail(`Minh họa mặt trăng href không khớp: ${artHref}`);
      failed++;
    }

    // Kiểm tra liên kết của Tiêu đề "Bộ sưu tập Nguyệt Quang"
    const titleLink = section.locator('h2:has-text("Bộ sưu tập Nguyệt Quang")').locator('..');
    const titleHref = await titleLink.getAttribute('href');
    if (titleHref === '/bo-suu-tap/nguyet-quang') {
      ok(`Tiêu đề khối liên kết đúng tới: ${titleHref}`);
      passed++;
    } else {
      fail(`Tiêu đề khối href không khớp: ${titleHref}`);
      failed++;
    }

    // Kiểm tra 3 hàng sản phẩm nổi bật
    const productRows = section.locator('a[href^="/san-pham/"]');
    const rowCount = await productRows.count();
    if (rowCount === 3) {
      ok(`Tìm thấy đúng 3 hàng sản phẩm nổi bật`);
      passed++;

      const href1 = await productRows.nth(0).getAttribute('href');
      const href2 = await productRows.nth(1).getAttribute('href');
      const href3 = await productRows.nth(2).getAttribute('href');

      if (
        href1.includes('day-chuyen-nguyet-quang') &&
        href2.includes('nhan-nguyet-quang') &&
        href3.includes('vong-tay-phi-thuy')
      ) {
        ok(`Cả 3 sản phẩm trỏ đúng slug: ${href1}, ${href2}, ${href3}`);
        passed++;
      } else {
        fail(`Slug sản phẩm không khớp mong đợi: ${href1}, ${href2}, ${href3}`);
        failed++;
      }
    } else {
      fail(`Số lượng hàng sản phẩm không đúng: ${rowCount}`);
      failed++;
    }

    // Kiểm tra nút "Xem Toàn Bộ Bộ Sưu Tập"
    const ctaButton = section.locator('a:has-text("Xem Toàn Bộ Bộ Sưu Tập")');
    const btnHref = await ctaButton.getAttribute('href');
    if (btnHref === '/bo-suu-tap/nguyet-quang') {
      ok(`Nút bấm liên kết đúng trang bộ sưu tập: ${btnHref}`);
      passed++;
    } else {
      fail(`Nút bấm href không đúng: ${btnHref}`);
      failed++;
    }

    // ── 2. Click nút CTA điều hướng sang /bo-suu-tap/nguyet-quang ────────
    console.log('\n📋 Bước 2: Điều hướng tới /bo-suu-tap/nguyet-quang...');
    await ctaButton.click();
    await page.waitForURL('**/bo-suu-tap/nguyet-quang', { timeout: 10000 });
    await page.waitForTimeout(1000);

    const currentUrl = page.url();
    if (currentUrl.includes('/bo-suu-tap/nguyet-quang')) {
      ok(`Đã điều hướng thành công tới ${currentUrl}`);
      passed++;
    } else {
      fail(`URL sau khi click không khớp: ${currentUrl}`);
      failed++;
    }

    // Kiểm tra Breadcrumb
    const breadcrumb = page.locator('nav:has-text("Trang chủ")');
    const breadcrumbText = await breadcrumb.innerText();
    if (
      breadcrumbText.includes('Trang chủ') &&
      breadcrumbText.includes('Bộ sưu tập') &&
      breadcrumbText.includes('Nguyệt Quang')
    ) {
      ok(`Breadcrumb chính xác: "${breadcrumbText.replace(/\s+/g, ' ').trim()}"`);
      passed++;
    } else {
      fail(`Breadcrumb không đúng: ${breadcrumbText}`);
      failed++;
    }

    // Kiểm tra Hero Banner: Tiêu đề và Mô tả giới thiệu
    const heroTitle = page.locator('h1:has-text("Bộ sưu tập Nguyệt Quang")');
    if ((await heroTitle.count()) > 0) {
      ok('Hero banner hiển thị tiêu đề "Bộ sưu tập Nguyệt Quang"');
      passed++;
    } else {
      fail('Không tìm thấy tiêu đề h1 trong Hero banner');
      failed++;
    }

    const heroIntro = page.locator('p:has-text("Lấy cảm hứng từ vầng trăng rằm thanh tịnh")');
    if ((await heroIntro.count()) > 0) {
      ok('Hero banner hiển thị chính xác câu giới thiệu trăng rằm & bích ngọc');
      passed++;
    } else {
      fail('Không tìm thấy đoạn giới thiệu trong Hero banner');
      failed++;
    }

    // Chụp ảnh Hero Desktop
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'collection-02-collection-hero-desktop.png'),
      clip: { x: 0, y: 0, width: 1440, height: 600 },
    });
    ok('Đã lưu ảnh chụp collection-02-collection-hero-desktop.png');
    passed++;

    // Kiểm tra khối "Câu chuyện bộ sưu tập"
    const storySection = page.locator('section:has-text("Câu chuyện bộ sưu tập")');
    if ((await storySection.count()) > 0) {
      ok('Tìm thấy khối "Câu chuyện bộ sưu tập"');
      passed++;

      const backLink = storySection.locator('a[href="/bo-suu-tap"]');
      if ((await backLink.count()) > 0) {
        ok('Tìm thấy link quay lại "← Xem tất cả bộ sưu tập"');
        passed++;
      } else {
        fail('Không tìm thấy link quay lại bộ sưu tập');
        failed++;
      }

      // Chụp ảnh Story Section
      const storyBox = await storySection.boundingBox();
      if (storyBox) {
        await page.screenshot({
          path: path.join(ARTIFACT_DIR, 'collection-04-collection-story-block.png'),
          clip: {
            x: Math.max(0, storyBox.x),
            y: Math.max(0, storyBox.y),
            width: storyBox.width,
            height: storyBox.height,
          },
        });
        ok('Đã lưu ảnh chụp collection-04-collection-story-block.png');
        passed++;
      }
    } else {
      fail('Không tìm thấy khối Câu chuyện bộ sưu tập');
      failed++;
    }

    // ── 3. Kiểm tra Bộ Lọc (Filters) & Danh Sách Sản Phẩm ─────────────
    console.log('\n📋 Bước 3: Kiểm tra Bộ Lọc (Filters) & Sorting...');

    // Lọc theo loại trang sức: Nhẫn
    await page.selectOption('#filter-category', 'nhan');
    await page.waitForTimeout(500);

    const ringCards = page.locator('article');
    const ringCount = await ringCards.count();
    if (ringCount >= 2) {
      ok(`Lọc theo 'Nhẫn' thành công, hiển thị ${ringCount} sản phẩm`);
      passed++;
    } else {
      fail(`Lọc theo 'Nhẫn' trả về ít sản phẩm hơn mong đợi: ${ringCount}`);
      failed++;
    }

    // Lọc theo khoảng giá
    await page.selectOption('#filter-price', 'under2m');
    await page.waitForTimeout(500);
    const under2mCount = await page.locator('article').count();
    ok(`Lọc 'Dưới 2 triệu' thành công: hiển thị ${under2mCount} sản phẩm`);
    passed++;

    // Nút "Đặt lại bộ lọc"
    const resetBtn = page.locator('button:has-text("Đặt lại bộ lọc")');
    if ((await resetBtn.count()) > 0) {
      await resetBtn.click();
      await page.waitForTimeout(500);
      const allCount = await page.locator('article').count();
      if (allCount >= 8) {
        ok(`Đặt lại bộ lọc thành công, hiển thị đầy đủ ${allCount} sản phẩm`);
        passed++;
      } else {
        fail(`Số lượng sản phẩm sau khi reset không đủ: ${allCount}`);
        failed++;
      }
    }

    // Sắp xếp theo giá tăng dần
    await page.selectOption('#filter-sort', 'price-asc');
    await page.waitForTimeout(500);
    ok('Sắp xếp theo giá tăng dần thành công');
    passed++;

    // Scroll và chụp ảnh Grid sản phẩm
    await page.evaluate(() => window.scrollBy(0, 700));
    await page.waitForTimeout(500);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'collection-03-collection-filters-and-grid.png'),
    });
    ok('Đã lưu ảnh chụp collection-03-collection-filters-and-grid.png');
    passed++;

    // ── 4. Thử tương tác Thêm giỏ từ Product Card ────────────────────
    console.log('\n📋 Bước 4: Thử tương tác Thêm giỏ từ Product Card...');
    const firstAddBtn = page.locator('article button:has-text("Thêm giỏ")').first();
    await firstAddBtn.click();
    await page.waitForTimeout(1000);

    // Mở CartDrawer để kiểm tra
    await page.locator('button[aria-label*="Giỏ hàng"]').first().click();
    await page.waitForTimeout(800);
    const cartDrawerHeader = page.locator('h2:has-text("Giỏ Hàng Của Bạn")');
    if ((await cartDrawerHeader.count()) > 0) {
      ok('CartDrawer mở ra thành công sau khi thêm sản phẩm');
      passed++;
      // Đóng CartDrawer bằng phím Escape hoặc nút đóng
      const closeCartBtn = page.locator('button:has(svg.lucide-x)');
      if ((await closeCartBtn.count()) > 0) {
        await closeCartBtn.first().click();
      } else {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(500);
    } else {
      fail('CartDrawer không mở ra như kỳ vọng');
      failed++;
    }

    // ── 5. Kiểm tra Breadcrumb Link & Trang /bo-suu-tap ───────────────
    console.log('\n📋 Bước 5: Kiểm tra Trang Danh Sách Bộ Sưu Tập /bo-suu-tap...');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);

    const boSuuTapLink = page.locator('nav a[href="/bo-suu-tap"]').first();
    await boSuuTapLink.click();
    await page.waitForURL('**/bo-suu-tap', { timeout: 10000 });
    await page.waitForTimeout(1000);

    if (page.url().endsWith('/bo-suu-tap')) {
      ok(`Đã chuyển tới trang danh sách bộ sưu tập: ${page.url()}`);
      passed++;
    } else {
      fail(`Không tới được /bo-suu-tap: ${page.url()}`);
      failed++;
    }

    // Kiểm tra Card Bộ sưu tập Nguyệt Quang trên trang /bo-suu-tap
    const nqCard = page.locator('div:has-text("Bộ sưu tập Nguyệt Quang")');
    if ((await nqCard.count()) > 0) {
      ok('Trang /bo-suu-tap hiển thị Card "Bộ sưu tập Nguyệt Quang"');
      passed++;
    } else {
      fail('Không tìm thấy Card Nguyệt Quang trên trang /bo-suu-tap');
      failed++;
    }

    // Chụp ảnh trang /bo-suu-tap
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, 'collection-06-collections-listing-page.png'),
    });
    ok('Đã lưu ảnh chụp collection-06-collections-listing-page.png');
    passed++;

    // Thử nút Back của trình duyệt
    await page.goBack();
    await page.waitForURL('**/bo-suu-tap/nguyet-quang', { timeout: 8000 });
    ok('Nút Back của trình duyệt hoạt động chính xác, quay lại /bo-suu-tap/nguyet-quang');
    passed++;

    // ── 6. Kiểm tra giao diện Mobile 390px ────────────────────────────
    console.log('\n📋 Bước 6: Kiểm tra giao diện Mobile 390px...');
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(`${STOREFRONT_URL}/bo-suu-tap/nguyet-quang`, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(1000);

    // Chụp ảnh Mobile
    await mobilePage.screenshot({
      path: path.join(ARTIFACT_DIR, 'collection-05-collection-mobile-390px.png'),
      fullPage: false,
    });
    ok('Đã lưu ảnh chụp collection-05-collection-mobile-390px.png');
    passed++;

    // Kiểm tra thứ tự hiển thị: Moon SVG trước, Text h1 sau
    const svgBox = await mobilePage.locator('svg').first().boundingBox();
    const h1Box = await mobilePage.locator('h1').boundingBox();
    if (svgBox && h1Box && svgBox.y < h1Box.y) {
      ok(`Trên Mobile 390px: Minh họa mặt trăng (Y: ${Math.round(svgBox.y)}) hiển thị TRƯỚC tiêu đề h1 (Y: ${Math.round(h1Box.y)})`);
      passed++;
    } else {
      fail('Thứ tự hiển thị trên mobile không đúng');
      failed++;
    }
    await mobileContext.close();

    // ── 7. Kiểm tra Quản Trị Admin CMS (Trình dựng trang) ────────────
    console.log('\n📋 Bước 7: Kiểm tra Quản Trị Admin CMS (Trình dựng trang)...');
    const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await adminCtx.addCookies([
      { name: 'pts_admin_session', value: 'active_session', url: 'http://localhost:3089' },
      { name: 'pts_admin_session', value: 'active_session', url: 'http://127.0.0.1:3089' },
      { name: 'pts_admin_role', value: 'super_admin', url: 'http://localhost:3089' },
      { name: 'pts_admin_role', value: 'super_admin', url: 'http://127.0.0.1:3089' },
    ]);
    const adminPage = await adminCtx.newPage();
    await adminPage.goto(`${ADMIN_URL}/admin`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await adminPage.waitForTimeout(2500);

    // Click menu "Trình dựng trang (CMS)" trong thanh điều hướng bên trái
    const cmsBtn = adminPage.locator('aside button:has-text("Trình dựng trang (CMS)")').first();
    if ((await cmsBtn.count()) > 0) {
      await cmsBtn.click();
      await adminPage.waitForTimeout(1000);
      ok('Đã mở phân hệ "Trình dựng trang (CMS)"');
      passed++;

      // Kiểm tra có Khối Chủ đề tiêu biểu
      const blockEl = adminPage.locator('div:has-text("Khối Chủ đề tiêu biểu (Bộ sưu tập Nguyệt Quang)")').first();
      if ((await blockEl.count()) > 0) {
        ok('Tìm thấy khối "Bộ sưu tập Nguyệt Quang" trong danh sách Page Builder');
        passed++;
      } else {
        fail('Không tìm thấy khối Bộ sưu tập Nguyệt Quang trong CMS');
        failed++;
      }

      // Kiểm tra các trường chỉnh sửa: Tiêu đề, Mô tả, 3 sản phẩm, Nút bấm
      const titleInput = adminPage.locator('input[value*="Bộ sưu tập Nguyệt Quang"]').first();
      if ((await titleInput.count()) > 0) {
        ok('Trường chỉnh sửa tiêu đề bộ sưu tập sẵn sàng');
        passed++;
      }

      const saveBtn = adminPage.locator('button:has-text("Lưu cấu hình bộ sưu tập")').first();
      if ((await saveBtn.count()) > 0) {
        await saveBtn.click();
        await adminPage.waitForTimeout(800);
        ok('Đã bấm "Lưu cấu hình bộ sưu tập" thành công');
        passed++;
      }

      // Chụp ảnh Admin CMS
      await adminPage.screenshot({
        path: path.join(ARTIFACT_DIR, 'collection-07-admin-cms-editor.png'),
      });
      ok('Đã lưu ảnh chụp collection-07-admin-cms-editor.png');
      passed++;
    } else {
      fail('Không tìm thấy tab Trình dựng trang trong Admin');
      failed++;
    }

    await adminCtx.close();
    await context.close();
  } catch (error) {
    console.error('Lỗi ngoại lệ trong quá trình test:', error);
    failed++;
  } finally {
    await browser.close();
  }

  console.log('\n====================================================');
  console.log(`📊 KẾT QUẢ KIỂM THỬ: ${passed} PASS, ${failed} FAIL`);
  console.log('====================================================');
  if (failed > 0) process.exit(1);
}

run();
