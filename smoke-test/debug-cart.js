const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://localhost:3088', { waitUntil: 'networkidle' });

  const cartBtn = page.locator('button[aria-label*="Giỏ hàng"]').first();
  console.log('Cart button count:', await cartBtn.count());
  console.log('Cart button aria-label:', await cartBtn.getAttribute('aria-label'));

  await cartBtn.click();
  await page.waitForTimeout(1000);

  const drawer = page.locator('h2:has-text("Giỏ Hàng Của Bạn")');
  console.log('Drawer h2 count:', await drawer.count());
  if (await drawer.count() > 0) {
    console.log('Drawer h2 visible:', await drawer.isVisible());
  }

  const inputs = await page.locator('input').all();
  console.log('All inputs on page count:', inputs.length);
  for (const input of inputs) {
    const ph = await input.getAttribute('placeholder');
    const type = await input.getAttribute('type');
    const vis = await input.isVisible();
    if (ph) console.log(`  input: type=${type}, placeholder="${ph}", visible=${vis}`);
  }

  await browser.close();
})();
