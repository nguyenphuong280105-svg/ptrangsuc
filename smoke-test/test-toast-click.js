const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://localhost:3088', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);

  const footer = page.locator('footer');
  await footer.scrollIntoViewIfNeeded();

  const emailInput = footer.locator('input[placeholder="Email của bạn..."]');
  const submitBtn = footer.locator('button[type="submit"]');

  const testEmail = `ui.direct.${Date.now()}@ptrangsuc.vn`;
  await emailInput.fill(testEmail);
  console.log('Filled email:', testEmail);

  await submitBtn.click();
  console.log('Clicked submit');

  const toast = page.locator('div[role="status"]');
  await toast.waitFor({ state: 'visible', timeout: 10000 });
  console.log('Toast visible! Text:', await toast.innerText());

  await browser.close();
})();
