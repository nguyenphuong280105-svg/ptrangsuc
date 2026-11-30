const path = require('path');
const fs = require('fs');
const { chromium } = require('../smoke-test/node_modules/playwright');

const ARTIFACTS_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const CONTACT_SHEET_FILE = path.resolve(__dirname, '../reports/product-images-contact-sheet.html');

async function capture() {
  console.log('Khởi chạy Playwright Chromium để chụp ảnh kiểm định...');
  const browser = await chromium.launch({ headless: true });

  const viewports = [
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'tablet-1024', width: 1024, height: 768 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'mobile-390', width: 390, height: 844 }
  ];

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1
    });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(60000);

    // 1. Screenshot Contact Sheet (Desktop 1440)
    if (vp.name === 'desktop-1440') {
      console.log('Chụp ảnh bảng đối chiếu Contact Sheet...');
      await page.goto(`file://${CONTACT_SHEET_FILE.replace(/\\/g, '/')}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, 'contact-sheet-overview.png'),
        clip: { x: 0, y: 0, width: 1440, height: 1200 }
      });
      console.log('✓ Đã lưu contact-sheet-overview.png');
    }

    // 2. Storefront Homepage Product Grid
    console.log(`Chụp ảnh Storefront Homepage (${vp.name})...`);
    await page.goto('http://localhost:3088', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    // Scroll to products
    await page.evaluate(() => {
      const el = document.querySelector('article') || document.querySelector('#san-pham-noi-bat') || document.body;
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForTimeout(1000);

    await page.screenshot({
      path: path.join(ARTIFACTS_DIR, `storefront-products-${vp.name}.png`)
    });
    console.log(`✓ Đã lưu storefront-products-${vp.name}.png`);

    // 3. Category Page (e.g. /nhan or /day-chuyen)
    if (vp.name === 'desktop-1440' || vp.name === 'mobile-390') {
      console.log(`Chụp ảnh Category /nhan (${vp.name})...`);
      await page.goto('http://localhost:3088/nhan', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, `storefront-nhan-${vp.name}.png`)
      });
      console.log(`✓ Đã lưu storefront-nhan-${vp.name}.png`);

      // 4. Product Detail Page
      console.log(`Chụp ảnh Product Detail /san-pham/nhan-nguyet-quang-vang-18k-ruby (${vp.name})...`);
      await page.goto('http://localhost:3088/san-pham/nhan-nguyet-quang-vang-18k-ruby', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      await page.screenshot({
        path: path.join(ARTIFACTS_DIR, `product-detail-ruby-${vp.name}.png`)
      });
      console.log(`✓ Đã lưu product-detail-ruby-${vp.name}.png`);
    }

    await context.close();
  }

  // 5. Admin Panel Products Module
  const adminContext = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });
  const adminPage = await adminContext.newPage();
  console.log('Chụp ảnh Admin Control Panel Quản lý sản phẩm & Bộ lọc ảnh...');
  await adminPage.goto('http://localhost:3089', { waitUntil: 'domcontentloaded' });
  await adminPage.waitForTimeout(1500);

  // Click on Products nav if present
  try {
    const productsNav = await adminPage.$('text=Sản phẩm');
    if (productsNav) await productsNav.click();
    await adminPage.waitForTimeout(1000);
  } catch (e) {}

  await adminPage.screenshot({
    path: path.join(ARTIFACTS_DIR, 'admin-products-image-manager.png')
  });
  console.log('✓ Đã lưu admin-products-image-manager.png');

  await adminContext.close();
  await browser.close();
  console.log('🎉 Hoàn tất chụp ảnh màn hình kiểm định!');
}

capture().catch(err => {
  console.error('Lỗi khi chụp màn hình Playwright:', err);
  process.exit(1);
});
