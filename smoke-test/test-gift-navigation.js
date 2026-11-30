const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const artifactDir = path.resolve('C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253');
if (!fs.existsSync(artifactDir)) {
  fs.mkdirSync(artifactDir, { recursive: true });
}

async function runTests() {
  console.log('🚀 Starting Playwright tests for Quà tặng theo ngân sách...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 }
  });
  const page = await context.newPage();

  // 1. Visit homepage
  console.log('Step 1: Navigating to homepage...');
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle', timeout: 30000 });

  // 2. Locate and screenshot the Budget Gifts section
  console.log('Step 2: Locating "Quà tặng theo ngân sách" section...');
  const section = page.locator('#qua-tang');
  await section.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);

  const sectionShotPath = path.join(artifactDir, 'budget-section.png');
  await section.screenshot({ path: sectionShotPath });
  console.log(`Saved screenshot: ${sectionShotPath}`);

  // 3. Test Link 1: Dưới 2 triệu
  console.log('Step 3: Testing Link 1 (Dưới 2 triệu)...');
  const link1 = section.locator('a[href*="duoi-2-trieu"]');
  await link1.click();
  await page.waitForURL('**/qua-tang?ngan-sach=duoi-2-trieu', { timeout: 15000 });
  await page.waitForTimeout(1000);
  console.log(`Current URL: ${page.url()}`);

  const pageShot1 = path.join(artifactDir, 'qua-tang-duoi-2-trieu.png');
  await page.screenshot({ path: pageShot1, fullPage: false });
  console.log(`Saved screenshot: ${pageShot1}`);

  // 4. Test Browser Back Button
  console.log('Step 4: Testing Browser Back button...');
  await page.goBack();
  await page.waitForTimeout(1000);
  console.log(`Returned to URL: ${page.url()}`);
  if (!page.url().includes('localhost:3088')) {
    throw new Error(`Back button failed, current URL: ${page.url()}`);
  }

  // 5. Test Link 2: 2 đến 5 triệu
  console.log('Step 5: Testing Link 2 (2 đến 5 triệu)...');
  const link2 = section.locator('a[href*="2-5-trieu"]');
  await link2.click();
  await page.waitForURL('**/qua-tang?ngan-sach=2-5-trieu', { timeout: 15000 });
  await page.waitForTimeout(1000);
  const pageShot2 = path.join(artifactDir, 'qua-tang-2-5-trieu.png');
  await page.screenshot({ path: pageShot2, fullPage: false });
  console.log(`Saved screenshot: ${pageShot2}`);

  // 6. Test Link 3: 5 đến 10 triệu
  console.log('Step 6: Testing Link 3 (5 đến 10 triệu via in-page tab)...');
  const tab3 = page.locator('button[role="tab"]:has-text("5 – 10 triệu")');
  await tab3.click();
  await page.waitForURL('**/qua-tang?ngan-sach=5-10-trieu', { timeout: 15000 });
  await page.waitForTimeout(1000);
  const pageShot3 = path.join(artifactDir, 'qua-tang-5-10-trieu.png');
  await page.screenshot({ path: pageShot3, fullPage: false });
  console.log(`Saved screenshot: ${pageShot3}`);

  // 7. Test Link 4: Trên 10 triệu
  console.log('Step 7: Testing Link 4 (Trên 10 triệu via in-page tab)...');
  const tab4 = page.locator('button[role="tab"]:has-text("> 10 triệu")');
  await tab4.click();
  await page.waitForURL('**/qua-tang?ngan-sach=tren-10-trieu', { timeout: 15000 });
  await page.waitForTimeout(1000);
  const pageShot4 = path.join(artifactDir, 'qua-tang-tren-10-trieu.png');
  await page.screenshot({ path: pageShot4, fullPage: false });
  console.log(`Saved screenshot: ${pageShot4}`);

  // 8. Test Direct URL Access
  console.log('Step 8: Testing direct URL access (http://localhost:3088/qua-tang?ngan-sach=duoi-2-trieu)...');
  await page.goto('http://localhost:3088/qua-tang?ngan-sach=duoi-2-trieu', { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1000);
  const directShot = path.join(artifactDir, 'qua-tang-direct-access.png');
  await page.screenshot({ path: directShot, fullPage: false });
  console.log(`Saved screenshot: ${directShot}`);

  // 9. Test responsive layout at 390px (mobile)
  console.log('Step 9: Testing responsive mobile view (390px)...');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1000);
  const mobileShot = path.join(artifactDir, 'qua-tang-mobile-390px.png');
  await page.screenshot({ path: mobileShot, fullPage: false });
  console.log(`Saved screenshot: ${mobileShot}`);

  // 10. Also screenshot mobile view of homepage budget section
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle', timeout: 30000 });
  const mobileSection = page.locator('#qua-tang');
  await mobileSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  const mobileSectionShot = path.join(artifactDir, 'budget-section-mobile-390px.png');
  await mobileSection.screenshot({ path: mobileSectionShot });
  console.log(`Saved screenshot: ${mobileSectionShot}`);

  await browser.close();
  console.log('🎉 All test steps completed successfully!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
