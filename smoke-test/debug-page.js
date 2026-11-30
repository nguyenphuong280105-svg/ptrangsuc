const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  page.on('console', m => console.log('[PAGE CONSOLE]', m.type(), m.text()));
  page.on('pageerror', err => console.error('[PAGE ERROR]', err));
  page.on('request', req => console.log('[REQ]', req.method(), req.url()));
  page.on('response', res => console.log('[RES]', res.status(), res.url()));

  await page.goto('http://localhost:3088', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const footer = page.locator('footer');
  await footer.scrollIntoViewIfNeeded();

  const col4 = footer.locator('div:has(> h4:has-text("Nhận ưu đãi sớm"))').first();
  await col4.screenshot({ path: 'test-screenshot.png' });

  const emailInput = footer.locator('input[placeholder="Email của bạn..."]');
  const submitBtn = footer.locator('button[type="submit"]');

  const email = `khachhang.debug.${Date.now()}@ptrangsuc.vn`;
  await emailInput.fill(email);
  console.log('Filled email:', email);

  await submitBtn.click();
  console.log('Clicked submit');

  await page.waitForTimeout(3000);

  const toast = page.locator('div[role="status"]');
  console.log('Toast visible:', await toast.isVisible());
  if (await toast.isVisible()) {
    console.log('Toast text:', await toast.innerText());
  }

  await browser.close();
})();
