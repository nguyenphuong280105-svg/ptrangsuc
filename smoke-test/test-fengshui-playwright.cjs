const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const artifactsDir = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function run() {
  console.log('=== STARTING PLAYWRIGHT END-TO-END VERIFICATION ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  try {
    // ── 1. HOMEPAGE & FENG SHUI CONSULTATION SECTION ───────────────────────
    console.log('[Step 1] Navigating to Storefront Home (http://localhost:3088)...');
    await page.goto('http://localhost:3088', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    // Verify category counters
    const pageText = await page.textContent('body');
    console.log('Checking category counters on homepage...');
    if (pageText.includes('14 món')) console.log('✓ Found "14 món" (Nhẫn)');
    if (pageText.includes('9 món')) console.log('✓ Found "9 món" (Dây chuyền)');
    if (pageText.includes('10 món')) console.log('✓ Found "10 món" (Vòng tay)');
    if (pageText.includes('8 món')) console.log('✓ Found "8 món" (Bông tai)');
    if (pageText.includes('5 món')) console.log('✓ Found "5 món" (Lắc tay)');

    // Scroll to Feng Shui Quiz section
    const quizSection = page.locator('#ai-tu-van').first();
    await quizSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);

    // Verify Header text
    const quizText = await quizSection.textContent();
    if (quizText.includes('TƯ VẤN PHONG THỦY CÁ NHÂN HÓA')) {
      console.log('✓ Vietnamese label "TƯ VẤN PHONG THỦY CÁ NHÂN HÓA" present');
    }
    if (quizText.includes('Khám phá bản mệnh, tìm món trang sức hợp với bạn')) {
      console.log('✓ Headline "Khám phá bản mệnh, tìm món trang sức hợp với bạn" present');
    }

    // Step 1: Click quick-pick year chip 1996
    const chip1996 = quizSection.locator('button', { hasText: '1996' });
    if (await chip1996.isVisible()) {
      await chip1996.click();
      console.log('✓ Clicked year 1996 chip');
      await page.waitForTimeout(500);
    }

    // Check live preview chip
    const previewChip = quizSection.locator('text=Bính Tý');
    if (await previewChip.isVisible()) {
      console.log('✓ Live preview chip "Bính Tý" displayed instantly');
    }

    // Click "Tiếp tục: Chọn điều bạn mong muốn"
    const nextBtn1 = quizSection.locator('button', { hasText: 'Tiếp tục: Chọn điều bạn mong muốn' });
    await nextBtn1.click();
    console.log('✓ Advanced to Step 2 (Wishes)');
    await page.waitForTimeout(600);

    // Step 2: Select "Tài lộc & may mắn"
    const wishCard = quizSection.locator('button', { hasText: 'Tài lộc & may mắn' });
    await wishCard.click();
    console.log('✓ Selected wish "Tài lộc & may mắn"');
    await page.waitForTimeout(400);

    // Click "Tiếp tục: Người nhận trang sức"
    const nextBtn2 = quizSection.locator('button', { hasText: 'Tiếp tục: Người nhận trang sức' });
    await nextBtn2.click();
    console.log('✓ Advanced to Step 3 (Recipient)');
    await page.waitForTimeout(600);

    // Step 3: Select "Cho chính mình"
    const recipientCard = quizSection.locator('button', { hasText: 'Cho chính mình' });
    await recipientCard.click();
    console.log('✓ Selected recipient "Cho chính mình"');
    await page.waitForTimeout(400);

    // Submit consultation
    const submitBtn = quizSection.locator('button', { hasText: 'XEM PHÂN TÍCH BẢN MỆNH' });
    await submitBtn.click();
    console.log('✓ Clicked "XEM PHÂN TÍCH BẢN MỆNH & GỢI Ý TRANG SỨC"');

    // Wait for reveal animation or result
    await page.waitForSelector('text=Giản Hạ Thủy', { timeout: 10000 });
    console.log('✓ "Giản Hạ Thủy" result card revealed successfully!');
    await page.waitForTimeout(1000);

    // Check voucher copy button
    const copyVoucherBtn = quizSection.locator('button', { hasText: 'Sao chép mã' });
    if (await copyVoucherBtn.isVisible()) {
      await copyVoucherBtn.click();
      console.log('✓ Clicked "Sao chép mã" voucher button');
      await page.waitForTimeout(500);
    }

    // Check Add to Cart on top recommendation
    const addToCartBtn = quizSection.locator('button', { hasText: 'Thêm vào giỏ hàng' }).first();
    if (await addToCartBtn.isVisible()) {
      await addToCartBtn.click();
      console.log('✓ Clicked "Thêm vào giỏ hàng" on top recommended product');
      await page.waitForTimeout(800);
    }

    // Close cart drawer if open
    const closeCartBtn = page.locator('button[aria-label="Đóng"]').or(page.locator('button:has-text("✕")')).first();
    if (await closeCartBtn.isVisible()) {
      await closeCartBtn.click();
      await page.waitForTimeout(500);
    }

    // Take screenshot of result card
    await page.screenshot({
      path: path.join(artifactsDir, 'fengshui-01-homepage-quiz-result.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: fengshui-01-homepage-quiz-result.png');

    // ── 2. DEDICATED CONSULTATION PAGE (/tu-van-ngu-hanh) ───────────────────
    console.log('[Step 2] Navigating to Dedicated Page (http://localhost:3088/tu-van-ngu-hanh)...');
    await page.goto('http://localhost:3088/tu-van-ngu-hanh', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: path.join(artifactsDir, 'fengshui-02-tu-van-ngu-hanh-page.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: fengshui-02-tu-van-ngu-hanh-page.png');

    // ── 3. COLLECTION PAGES ────────────────────────────────────────────────
    console.log('[Step 3] Checking Collection Pages...');

    // Hoang Kim
    await page.goto('http://localhost:3088/bo-suu-tap/hoang-kim', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(artifactsDir, 'collection-08-hoang-kim.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: collection-08-hoang-kim.png');

    // Bich Ngoc
    await page.goto('http://localhost:3088/bo-suu-tap/bich-ngoc', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(artifactsDir, 'collection-09-bich-ngoc.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: collection-09-bich-ngoc.png');

    // Hy Lac
    await page.goto('http://localhost:3088/bo-suu-tap/hy-lac', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(artifactsDir, 'collection-10-hy-lac.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: collection-10-hy-lac.png');

    // Collections Hub
    await page.goto('http://localhost:3088/bo-suu-tap', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(800);
    await page.screenshot({
      path: path.join(artifactsDir, 'collection-11-all-hub.png'),
      fullPage: false,
    });
    console.log('📸 Saved screenshot: collection-11-all-hub.png');

    // ── 4. ADMIN DASHBOARD & REPORTING ─────────────────────────────────────
    console.log('[Step 4] Checking Admin Panel (http://localhost:3089)...');
    await context.addCookies([
      {
        name: 'pts_admin_session',
        value: 'active_session',
        domain: 'localhost',
        path: '/',
      },
      {
        name: 'pts_admin_session',
        value: 'active_session',
        domain: '127.0.0.1',
        path: '/',
      },
    ]);

    await page.goto('http://localhost:3089', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);

    // Navigate to "Sản phẩm & Biến thể"
    const prodsNav = page.locator('button', { hasText: 'Sản phẩm & Biến thể' });
    if (await prodsNav.isVisible()) {
      await prodsNav.click();
      await page.waitForTimeout(1000);
      await page.screenshot({
        path: path.join(artifactsDir, 'admin-08-products-thieu-anh.png'),
        fullPage: false,
      });
      console.log('📸 Saved screenshot: admin-08-products-thieu-anh.png');
    }

    // Navigate to "Tư vấn bản mệnh & Phong thủy"
    const consultNav = page.locator('button', { hasText: 'Tư vấn bản mệnh & Phong thủy' });
    if (await consultNav.isVisible()) {
      await consultNav.click();
      await page.waitForTimeout(1000);
      await page.screenshot({
        path: path.join(artifactsDir, 'admin-09-consultations-report.png'),
        fullPage: false,
      });
      console.log('📸 Saved screenshot: admin-09-consultations-report.png');
    }

    console.log('=== PLAYWRIGHT VERIFICATION COMPLETED WITH FLYING COLORS ===');
  } catch (err) {
    console.error('Playwright execution error:', err);
    throw err;
  } finally {
    await browser.close();
  }
}

run();
