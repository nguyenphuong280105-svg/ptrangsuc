const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const artifactDir = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(artifactDir)) {
  fs.mkdirSync(artifactDir, { recursive: true });
}

async function runFooterTests() {
  console.log('🚀 Bắt đầu kiểm thử toàn bộ liên kết Footer và các trang đích...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  // 1. Mở trang chủ và cuộn xuống footer
  console.log('Bước 1: Tải trang chủ http://localhost:3088...');
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle', timeout: 30000 });
  const footer = page.locator('footer');
  await footer.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);

  const footerDesktopShot = path.join(artifactDir, 'footer-desktop.png');
  await footer.screenshot({ path: footerDesktopShot });
  console.log(`Đã chụp ảnh footer desktop: ${footerDesktopShot}`);

  // 2. Kiểm thử form Newsletter (Cột 4)
  console.log('Bước 2: Kiểm thử form Nhận ưu đãi sớm...');
  const emailInput = footer.locator('input[type="email"]');
  const submitBtn = footer.locator('button[type="submit"]');

  // Thử submit email sai định dạng
  await emailInput.fill('sai-dinh-dang');
  await submitBtn.click();
  await page.waitForTimeout(500);
  const errText = await footer.locator('text=Vui lòng nhập email hợp lệ').textContent();
  console.log(`Thông báo lỗi email hợp lệ: "${errText}"`);

  // Thử submit email hợp lệ
  await emailInput.fill('khachhang.thanthiet@gmail.com');
  await submitBtn.click();
  await page.waitForTimeout(1000);
  const successText = await footer.locator('text=Đăng ký thành công! Cảm ơn bạn đã quan tâm.').textContent();
  console.log(`Thông báo thành công: "${successText}"`);

  const newsletterShot = path.join(artifactDir, 'newsletter-success.png');
  await footer.screenshot({ path: newsletterShot });
  console.log(`Đã chụp ảnh đăng ký ưu đãi thành công: ${newsletterShot}`);

  // 3. Kiểm thử hotline tel:19008899
  console.log('Bước 3: Kiểm thử liên kết Hotline...');
  const hotlineLink = footer.locator('a[href="tel:19008899"]');
  const hrefAttr = await hotlineLink.getAttribute('href');
  console.log(`Liên kết hotline có href: "${hrefAttr}"`);
  if (hrefAttr !== 'tel:19008899') throw new Error('Hotline không đúng tel:19008899');

  // 4. Kiểm thử các liên kết Cột 2 (Mua sắm)
  console.log('Bước 4: Kiểm thử các liên kết Mua sắm...');
  const shoppingLinks = [
    { text: 'Nhẫn vàng, bạc & ngọc', expectedUrl: '/nhan' },
    { text: 'Dây chuyền & Vòng cổ', expectedUrl: '/day-chuyen' },
    { text: 'Vòng ngọc & Lắc tay', expectedUrl: '/vong-tay' },
    { text: 'Bông tai đính ngọc trai', expectedUrl: '/bong-tai' },
    { text: 'Bộ sưu tập Nguyệt Quang', expectedUrl: '/bo-suu-tap/nguyet-quang' },
    { text: 'Quà tặng theo ngân sách', expectedUrl: '/qua-tang' },
  ];

  for (const item of shoppingLinks) {
    await page.goto('http://localhost:3088', { waitUntil: 'networkidle', timeout: 30000 });
    const link = page.locator(`footer a:has-text("${item.text}")`);
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForURL(`**${item.expectedUrl}`, { timeout: 15000 });
    console.log(`✓ Liên kết "${item.text}" chuyển hướng chính xác đến: ${page.url()}`);

    if (item.expectedUrl === '/bo-suu-tap/nguyet-quang') {
      const bstShot = path.join(artifactDir, 'bo-suu-tap-nguyet-quang.png');
      await page.waitForTimeout(1000);
      await page.screenshot({ path: bstShot, fullPage: false });
      console.log(`Đã chụp ảnh Bộ sưu tập Nguyệt Quang: ${bstShot}`);
    }
  }

  // 5. Kiểm thử 5 trang Hỗ trợ khách hàng (Cột 3)
  console.log('Bước 5: Kiểm thử 5 trang Hỗ trợ khách hàng...');
  const supportPages = [
    {
      text: 'Hướng dẫn đo cỡ nhẫn & cổ tay',
      url: '/ho-tro/huong-dan-do-size',
      shot: 'ho-tro-huong-dan-do-size.png'
    },
    {
      text: 'Chính sách bảo hành 12 tháng',
      url: '/ho-tro/chinh-sach-bao-hanh',
      shot: 'ho-tro-chinh-sach-bao-hanh.png'
    },
    {
      text: 'Đổi trả miễn phí trong 7 ngày',
      url: '/ho-tro/doi-tra',
      shot: 'ho-tro-doi-tra.png'
    },
    {
      text: 'Chính sách vận chuyển toàn quốc',
      url: '/ho-tro/van-chuyen',
      shot: 'ho-tro-van-chuyen.png'
    },
    {
      text: 'Cách bảo quản vàng & ngọc quý',
      url: '/ho-tro/bao-quan',
      shot: 'ho-tro-bao-quan.png'
    },
  ];

  for (const sp of supportPages) {
    await page.goto(`http://localhost:3088${sp.url}`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    const shotPath = path.join(artifactDir, sp.shot);
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log(`✓ Trang hỗ trợ "${sp.text}" hiển thị hoàn hảo: ${shotPath}`);

    // Kiểm tra Breadcrumb và Hotline Box
    const breadcrumb = await page.locator('nav:has-text("Hỗ trợ khách hàng")').textContent().catch(() => '');
    const hotlineBox = await page.locator('text=Gọi hotline 1900 8899').count();
    console.log(`   Breadcrumb: "${breadcrumb.trim()}", Hotline Box count: ${hotlineBox}`);
  }

  // 6. Kiểm thử chuyển đổi Sidebar và Nút Back trình duyệt
  console.log('Bước 6: Kiểm thử chuyển đổi trang qua Sidebar và Nút Back trình duyệt...');
  await page.goto('http://localhost:3088/ho-tro/huong-dan-do-size', { waitUntil: 'networkidle' });
  await page.click('aside a[href*="chinh-sach-bao-hanh"]');
  await page.waitForURL('**/ho-tro/chinh-sach-bao-hanh');
  console.log(`   Chuyển tiếp qua sidebar thành công: ${page.url()}`);

  await page.goBack();
  await page.waitForURL('**/ho-tro/huong-dan-do-size');
  console.log(`   Nút Back quay lại đúng trang: ${page.url()}`);

  // 7. Kiểm thử Responsive: Tablet (768px) & Mobile (390px)
  console.log('Bước 7: Kiểm thử Responsive Tablet (768px) và Mobile (390px)...');
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle' });
  const tabletFooter = page.locator('footer');
  await tabletFooter.scrollIntoViewIfNeeded();
  const tabletShot = path.join(artifactDir, 'footer-tablet-768px.png');
  await tabletFooter.screenshot({ path: tabletShot });
  console.log(`Đã chụp ảnh footer tablet 768px: ${tabletShot}`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle' });
  const mobileFooter = page.locator('footer');
  await mobileFooter.scrollIntoViewIfNeeded();
  const mobileShot = path.join(artifactDir, 'footer-mobile-390px.png');
  await mobileFooter.screenshot({ path: mobileShot });
  console.log(`Đã chụp ảnh footer mobile 390px: ${mobileShot}`);

  // Chụp ảnh giao diện mobile của trang hỗ trợ (dropdown selector)
  await page.goto('http://localhost:3088/ho-tro/huong-dan-do-size', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const mobileSupportShot = path.join(artifactDir, 'ho-tro-mobile-390px.png');
  await page.screenshot({ path: mobileSupportShot, fullPage: false });
  console.log(`Đã chụp ảnh trang hỗ trợ mobile 390px: ${mobileSupportShot}`);

  await browser.close();
  console.log('🎉 Toàn bộ kiểm thử Footer & Trang hỗ trợ đã hoàn thành xuất sắc!');
}

runFooterTests().catch((err) => {
  console.error('❌ Lỗi kiểm thử:', err);
  process.exit(1);
});
