const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('request', req => console.log('REQ:', req.method(), req.url()));
  page.on('response', res => console.log('RES:', res.status(), res.url()));

  console.log('Loading page...');
  await page.goto('http://localhost:3088');
  await page.waitForTimeout(2000);

  const footer = page.locator('footer');
  await footer.scrollIntoViewIfNeeded();

  const emailInput = footer.locator('input[type="email"]');
  const submitBtn = footer.locator('button[type="submit"]');

  console.log('Button count:', await submitBtn.count());
  console.log('Button text:', await submitBtn.textContent());

  console.log('Filling email...');
  await emailInput.fill('nguyenan.phuong2026@gmail.com');

  console.log('Clicking button with force: true...');
  try {
    await submitBtn.click({ force: true, timeout: 5000 });
    console.log('Click succeeded with force: true!');
  } catch (err) {
    console.log('Click with force failed:', err.message);
  }

  await page.waitForTimeout(4000);

  console.log('Form HTML after click:');
  const formHtml = await footer.locator('form').innerHTML();
  console.log(formHtml);

  await browser.close();
})();
