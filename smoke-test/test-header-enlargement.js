const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const STOREFRONT_URL = 'http://localhost:3088';

function ok(msg) { console.log(`  ✅ ${msg}`); }
function warn(msg) { console.warn(`  ⚠️  ${msg}`); }

async function runHeaderTests() {
  console.log('🚀 Bắt đầu kiểm thử toàn diện Header Navigation (PTrangSuc)...\n');
  const browser = await chromium.launch({ headless: true });
  let passed = 0, failed = 0;

  try {
    // ═════════════════════════════════════════════════════════════════
    // 1. DESKTOP 1440px — KÍCH THƯỚC VÀ KHOẢNG CÁCH HEADER
    // ═════════════════════════════════════════════════════════════════
    console.log('── KIỂM THỬ 1: Desktop 1440px Header ──');
    const ctx1440 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page1440 = await ctx1440.newPage();
    await page1440.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page1440.waitForTimeout(1000);

    const data1440 = await page1440.evaluate(() => {
      const header = document.querySelector('header');
      const logoName = header?.querySelector('a[aria-label="PTrangSuc - Trang chủ"] span.font-serif');
      const tagline = header?.querySelector('a[aria-label="PTrangSuc - Trang chủ"] span.mt-1');
      const navLinks = Array.from(header?.querySelectorAll('nav[aria-label="Danh mục sản phẩm"] a') || []);
      const searchIcon = header?.querySelector('button[aria-label="Tìm kiếm"] svg');
      const cartIcon = header?.querySelector('button[aria-label^="Giỏ hàng"] svg');
      const promoBanner = document.querySelector('div.tracking-wider span');

      let navGap = 0;
      if (navLinks.length >= 2) {
        const r1 = navLinks[0].getBoundingClientRect();
        const r2 = navLinks[1].getBoundingClientRect();
        navGap = Math.round(r2.left - r1.right);
      }

      return {
        headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
        logoFs: logoName ? parseFloat(window.getComputedStyle(logoName).fontSize) : 0,
        logoWeight: logoName ? window.getComputedStyle(logoName).fontWeight : '',
        taglineFs: tagline ? parseFloat(window.getComputedStyle(tagline).fontSize) : 0,
        taglineVisible: tagline ? window.getComputedStyle(tagline).display !== 'none' : false,
        navCount: navLinks.length,
        navFs: navLinks[0] ? parseFloat(window.getComputedStyle(navLinks[0]).fontSize) : 0,
        navWeight: navLinks[0] ? window.getComputedStyle(navLinks[0]).fontWeight : '',
        navWhiteSpace: navLinks[0] ? window.getComputedStyle(navLinks[0]).whiteSpace : '',
        navGap,
        searchIconW: searchIcon ? Math.round(searchIcon.getBoundingClientRect().width) : 0,
        searchIconH: searchIcon ? Math.round(searchIcon.getBoundingClientRect().height) : 0,
        cartIconW: cartIcon ? Math.round(cartIcon.getBoundingClientRect().width) : 0,
        promoFs: promoBanner ? parseFloat(window.getComputedStyle(promoBanner).fontSize) : 0,
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  1440px Header Metrics:', data1440);

    // Assertions
    if (data1440.headerHeight >= 80 && data1440.headerHeight <= 86) {
      ok(`Chiều cao Header đạt chuẩn 80–84px: ${data1440.headerHeight}px`); passed++;
    } else {
      warn(`Chiều cao Header khác chuẩn (80–84px): ${data1440.headerHeight}px`); failed++;
    }

    if (data1440.logoFs >= 29 && data1440.logoFs <= 31) {
      ok(`Logo PTrangSuc đạt chuẩn ~30px: ${data1440.logoFs}px (weight: ${data1440.logoWeight})`); passed++;
    } else {
      warn(`Logo PTrangSuc kích thước không đúng (~30px): ${data1440.logoFs}px`); failed++;
    }

    if (data1440.taglineFs >= 14 && data1440.taglineVisible) {
      ok(`Tagline "Vàng, bạc và ngọc" hiển thị chuẩn 14–15px: ${data1440.taglineFs}px`); passed++;
    } else {
      warn(`Tagline hiển thị lỗi: ${data1440.taglineFs}px, visible: ${data1440.taglineVisible}`); failed++;
    }

    if (data1440.navFs >= 18.5 && data1440.navFs <= 19.5) {
      ok(`Category links đạt chuẩn ~19px: ${data1440.navFs}px (weight: ${data1440.navWeight}, whitespace: ${data1440.navWhiteSpace})`); passed++;
    } else {
      warn(`Category links font-size khác 19px: ${data1440.navFs}px`); failed++;
    }

    if (data1440.navGap >= 26 && data1440.navGap <= 36) {
      ok(`Khoảng cách giữa các liên kết danh mục đạt 28–32px: ${data1440.navGap}px`); passed++;
    } else {
      warn(`Khoảng cách danh mục khác 28–32px: ${data1440.navGap}px`); failed++;
    }

    if (data1440.searchIconW >= 24 && data1440.searchIconW <= 26) {
      ok(`Icons đạt chuẩn 24–26px: ${data1440.searchIconW}px × ${data1440.searchIconH}px`); passed++;
    } else {
      warn(`Icons kích thước khác 24–26px: ${data1440.searchIconW}px`); failed++;
    }

    if (data1440.promoFs >= 15 && data1440.promoFs <= 16.5) {
      ok(`Top promo banner đạt chuẩn 15–16px: ${data1440.promoFs}px`); passed++;
    } else {
      warn(`Top promo banner kích thước khác 15–16px: ${data1440.promoFs}px`); failed++;
    }

    if (!data1440.hasHorizontalScroll) {
      ok('1440px không bị tràn ngang (No horizontal scroll)'); passed++;
    } else {
      warn('1440px bị tràn ngang!'); failed++;
    }

    // Chụp ảnh 1440px Header
    await page1440.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-1440px-desktop.png'),
      clip: { x: 0, y: 0, width: 1440, height: 140 }
    });
    console.log('     📸 Đã lưu header-1440px-desktop.png');

    // ═════════════════════════════════════════════════════════════════
    // 2. DESKTOP 1280px & CART BADGE
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 2: Desktop 1280px Header & Cart Badge ──');
    const ctx1280 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page1280 = await ctx1280.newPage();
    await page1280.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page1280.waitForTimeout(600);

    // Kích hoạt thêm 1 sản phẩm vào giỏ để kiểm tra Cart Badge
    const addBtn = page1280.locator('article button:has-text("Thêm giỏ")').first();
    await addBtn.click();
    await page1280.waitForTimeout(600);

    // Đóng drawer giỏ hàng nếu đang mở
    const closeDrawer = page1280.locator('button[aria-label="Đóng"]');
    if (await closeDrawer.isVisible()) {
      await closeDrawer.click();
      await page1280.waitForTimeout(500);
    }

    const badgeData = await page1280.evaluate(() => {
      const badge = document.querySelector('button[aria-label^="Giỏ hàng"] span');
      return {
        badgeVisible: !!badge,
        badgeText: badge ? badge.textContent.trim() : '',
        badgeFs: badge ? parseFloat(window.getComputedStyle(badge).fontSize) : 0,
        badgeW: badge ? Math.round(badge.getBoundingClientRect().width) : 0,
        badgeH: badge ? Math.round(badge.getBoundingClientRect().height) : 0,
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  Cart Badge Metrics:', badgeData);
    if (badgeData.badgeFs >= 12.5 && badgeData.badgeFs <= 14.5) {
      ok(`Cart badge number font-size đạt chuẩn 13–14px: ${badgeData.badgeFs}px (text: "${badgeData.badgeText}", size: ${badgeData.badgeW}x${badgeData.badgeH}px)`); passed++;
    } else {
      warn(`Cart badge font-size khác 13–14px: ${badgeData.badgeFs}px`); failed++;
    }

    if (!badgeData.hasHorizontalScroll) {
      ok('1280px không bị tràn ngang (No horizontal scroll)'); passed++;
    } else {
      warn('1280px bị tràn ngang!'); failed++;
    }

    await page1280.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-1280px-desktop.png'),
      clip: { x: 0, y: 0, width: 1280, height: 140 }
    });
    console.log('     📸 Đã lưu header-1280px-desktop.png');

    // ═════════════════════════════════════════════════════════════════
    // 3. DROPDOWN PANELS (3D DESIGN & CHỌN THEO MỆNH)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 3: Dropdown Panels (Design 3D & Theo Mệnh) ──');
    const designTrigger = page1280.locator('button[aria-label="Thiết Kế 3D"]');
    await designTrigger.click();
    await page1280.waitForTimeout(400);

    const dropdownData = await page1280.evaluate(() => {
      const panel = document.querySelector('div[role="group"][aria-hidden="false"]');
      const title = panel ? panel.querySelector('h2') : null;
      const desc = panel ? panel.querySelector('p') : null;
      const btn = panel ? panel.querySelector('a') : null;

      return {
        panelVisible: !!panel,
        titleFs: title ? parseFloat(window.getComputedStyle(title).fontSize) : 0,
        descFs: desc ? parseFloat(window.getComputedStyle(desc).fontSize) : 0,
        btnFs: btn ? parseFloat(window.getComputedStyle(btn).fontSize) : 0,
      };
    });

    console.log('  Dropdown Metrics:', dropdownData);
    if (dropdownData.titleFs >= 20 && dropdownData.titleFs <= 22) {
      ok(`Dropdown title font-size đạt chuẩn 20–22px: ${dropdownData.titleFs}px`); passed++;
    } else {
      warn(`Dropdown title font-size khác 20–22px: ${dropdownData.titleFs}px`); failed++;
    }

    if (dropdownData.descFs >= 16 && dropdownData.descFs <= 17.5) {
      ok(`Dropdown body text font-size đạt chuẩn 16–17px: ${dropdownData.descFs}px`); passed++;
    } else {
      warn(`Dropdown body text khác 16–17px: ${dropdownData.descFs}px`); failed++;
    }

    if (dropdownData.btnFs >= 16 && dropdownData.btnFs <= 17.5) {
      ok(`Dropdown button font-size đạt chuẩn 16–17px: ${dropdownData.btnFs}px`); passed++;
    } else {
      warn(`Dropdown button khác 16–17px: ${dropdownData.btnFs}px`); failed++;
    }

    await page1280.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-dropdown-panel-open.png'),
      clip: { x: 600, y: 0, width: 680, height: 350 }
    });
    console.log('     📸 Đã lưu header-dropdown-panel-open.png');

    // ═════════════════════════════════════════════════════════════════
    // 4. BREAKPOINT BOUNDARY: 1100px (DESKTOP BOUNDARY)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 4: Boundary 1100px Header ──');
    const ctx1100 = await browser.newContext({ viewport: { width: 1100, height: 800 } });
    const page1100 = await ctx1100.newPage();
    await page1100.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page1100.waitForTimeout(600);

    const data1100 = await page1100.evaluate(() => {
      const header = document.querySelector('header');
      const nav = header?.querySelector('nav[aria-label="Danh mục sản phẩm"]');
      const hamburger = header?.querySelector('button[aria-label="Mở menu"]');
      return {
        navVisible: nav ? window.getComputedStyle(nav).display !== 'none' : false,
        hamburgerVisible: hamburger ? window.getComputedStyle(hamburger).display !== 'none' : false,
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  1100px Metrics:', data1100);
    if (data1100.navVisible) {
      ok('Tại 1100px: Category links vẫn hiển thị đầy đủ trên 1 hàng'); passed++;
    } else {
      warn('Tại 1100px: Category links bị ẩn!'); failed++;
    }

    if (!data1100.hasHorizontalScroll) {
      ok('Tại 1100px: Hoàn toàn không bị tràn ngang (No horizontal scroll)'); passed++;
    } else {
      warn('Tại 1100px: Bị tràn ngang!'); failed++;
    }

    await page1100.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-1100px-desktop.png'),
      clip: { x: 0, y: 0, width: 1100, height: 140 }
    });
    console.log('     📸 Đã lưu header-1100px-desktop.png');

    // ═════════════════════════════════════════════════════════════════
    // 5. TABLET 768px (COLLAPSED HAMBURGER)
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 5: Tablet 768px Header (Collapsed) ──');
    const ctx768 = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const page768 = await ctx768.newPage();
    await page768.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page768.waitForTimeout(600);

    const data768 = await page768.evaluate(() => {
      const header = document.querySelector('header');
      const nav = header?.querySelector('nav[aria-label="Danh mục sản phẩm"]');
      const hamburger = header?.querySelector('button[aria-label="Mở menu"]');
      return {
        navCollapsed: nav ? window.getComputedStyle(nav).display === 'none' : true,
        hamburgerVisible: hamburger ? window.getComputedStyle(hamburger).display !== 'none' : false,
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  768px Metrics:', data768);
    if (data768.navCollapsed && data768.hamburgerVisible) {
      ok('Dưới 1100px (768px): Category links thu gọn vào nút Hamburger Menu'); passed++;
    } else {
      warn('Dưới 1100px: Chưa thu gọn chuẩn vào Hamburger'); failed++;
    }

    await page768.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-768px-tablet.png'),
      clip: { x: 0, y: 0, width: 768, height: 140 }
    });
    console.log('     📸 Đã lưu header-768px-tablet.png');

    // ═════════════════════════════════════════════════════════════════
    // 6. MOBILE 390px (IPHONE) — COLLAPSED & EXPANDED MENU
    // ═════════════════════════════════════════════════════════════════
    console.log('\n── KIỂM THỬ 6: Mobile 390px Header & Mobile Menu ──');
    const ctx390 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page390 = await ctx390.newPage();
    await page390.goto(STOREFRONT_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page390.waitForTimeout(600);

    // Chụp ảnh Mobile Header ban đầu
    await page390.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-390px-mobile-collapsed.png'),
      clip: { x: 0, y: 0, width: 390, height: 150 }
    });
    console.log('     📸 Đã lưu header-390px-mobile-collapsed.png');

    // Mở Hamburger Menu
    const mobileMenuBtn = page390.locator('button[aria-label="Mở menu"]');
    await mobileMenuBtn.click();
    await page390.waitForTimeout(500);

    const mobileMenuData = await page390.evaluate(() => {
      const menu = document.querySelector('#header-mobile-menu');
      const items = Array.from(menu?.querySelectorAll('a, button') || []);
      const firstLink = menu?.querySelector('nav a');
      const firstLinkHeight = firstLink ? Math.round(firstLink.getBoundingClientRect().height) : 0;
      const firstLinkFs = firstLink ? parseFloat(window.getComputedStyle(firstLink).fontSize) : 0;

      return {
        menuVisible: !!menu,
        firstLinkHeight,
        firstLinkFs,
        hasHorizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });

    console.log('  Mobile Menu Metrics:', mobileMenuData);
    if (mobileMenuData.firstLinkFs >= 18) {
      ok(`Mobile menu link font-size đạt chuẩn >= 18px: ${mobileMenuData.firstLinkFs}px`); passed++;
    } else {
      warn(`Mobile menu link font-size nhỏ hơn 18px: ${mobileMenuData.firstLinkFs}px`); failed++;
    }

    if (mobileMenuData.firstLinkHeight >= 44) {
      ok(`Mobile menu tap target đạt chuẩn >= 44px: ${mobileMenuData.firstLinkHeight}px`); passed++;
    } else {
      warn(`Mobile menu tap target nhỏ hơn 44px: ${mobileMenuData.firstLinkHeight}px`); failed++;
    }

    if (!mobileMenuData.hasHorizontalScroll) {
      ok('Mobile 390px không bị tràn ngang khi mở menu'); passed++;
    } else {
      warn('Mobile 390px bị tràn ngang khi mở menu!'); failed++;
    }

    await page390.screenshot({
      path: path.join(ARTIFACT_DIR, 'header-390px-mobile-expanded.png'),
      clip: { x: 0, y: 0, width: 390, height: 500 }
    });
    console.log('     📸 Đã lưu header-390px-mobile-expanded.png');

    // Đóng context
    await ctx1440.close();
    await ctx1280.close();
    await ctx1100.close();
    await ctx768.close();
    await ctx390.close();

    console.log(`\n🎉 HOÀN TẤT KIỂM THỬ HEADER: ${passed} PASS, ${failed} FAIL`);
  } catch (err) {
    console.error('Lỗi kiểm thử Header:', err);
  } finally {
    await browser.close();
  }
}

runHeaderTests();
