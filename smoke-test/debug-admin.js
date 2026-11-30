const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:3089', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  console.log('Page title:', await page.title());
  console.log('Current URL:', page.url());

  const buttons = await page.locator('aside button').all();
  console.log('Sidebar buttons count:', buttons.length);
  for (const b of buttons) {
    console.log('  Sidebar button:', (await b.innerText()).trim());
  }

  await page.screenshot({ path: 'admin-debug.png' });
  await browser.close();
})();
