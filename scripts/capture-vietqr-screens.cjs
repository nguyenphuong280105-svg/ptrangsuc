const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { chromium } = require('../smoke-test/node_modules/playwright');
const { db } = require('../server/db');
const { generateVietQRData } = require('../server/services/vietqr');

const ARTIFACTS_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const ROOT_DIR = path.resolve(__dirname, '..');

function waitForPort(port, timeout = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const endpoint = port === 4088 ? '/api/v1/health' : '/';
      const req = http.get(`http://127.0.0.1:${port}${endpoint}`, (res) => {
        resolve();
      });
      req.on('error', () => {
        const reqRoot = http.get(`http://localhost:${port}${endpoint}`, (res) => {
          resolve();
        });
        reqRoot.on('error', () => {
          if (Date.now() - start > timeout) {
            reject(new Error(`Timed out waiting for port ${port}`));
          } else {
            setTimeout(check, 600);
          }
        });
      });
    };
    check();
  });
}

async function seedData() {
  console.log('[SEED] Chuẩn bị dữ liệu mẫu cho kiểm thử giao diện...');
  const orderNumber = 'PTS882910';
  const accessToken = 'demo_token_secret_123';
  const tokenHash = crypto.createHash('sha256').update(accessToken).digest('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

  // Đăng ký token truy cập
  db.prepare('INSERT OR REPLACE INTO order_access_tokens (order_number, token_hash) VALUES (?, ?)')
    .run(orderNumber, tokenHash);

  const qrData = await generateVietQRData({
    bankBin: '970422',
    accountNo: '59999928012005',
    accountName: 'NGUYEN THU PHUONG',
    amount: 8900000,
    description: orderNumber,
  });

  const testOrder = {
    id: `order-demo-${orderNumber}`,
    orderNumber,
    customerName: 'Nguyễn Thu Phương',
    customerEmail: 'thuphuong280105@gmail.com',
    customerPhone: '0988882801',
    shippingAddress: {
      fullName: 'Nguyễn Thu Phương',
      phone: '0988882801',
      address: '88 Đường Hai Bà Trưng, Phường Bến Nghé',
      city: 'Quận 1, TP. Hồ Chí Minh',
    },
    items: [
      {
        productId: 'prod-001',
        productName: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby',
        unitPrice: 8900000,
        quantity: 1,
        wristSizeMm: 160,
        imageUrl: '/images/products/nhan-nguyet-quang-vang-18k-ruby/main.webp',
      },
    ],
    totalAmount: 8900000,
    paymentMethod: 'BANK_TRANSFER',
    paymentStatus: 'pending',
    status: 'pending',
    paymentExpiresAt: expiresAt,
    qrPayload: qrData.emvcoPayload,
    qrDataUrl: qrData.qrDataUrl,
    qrImageUrl: qrData.fallbackUrl,
    bankInfo: {
      bankBin: '970422',
      bankName: 'MBBank (Ngân hàng TMCP Quân Đội)',
      accountNo: '59999928012005',
      accountName: 'NGUYEN THU PHUONG',
    },
    createdAt: now.toISOString(),
  };

  db.prepare('INSERT OR REPLACE INTO orders (id, order_number, status, total_amount, payload) VALUES (?, ?, ?, ?, ?)')
    .run(testOrder.id, orderNumber, testOrder.status, testOrder.totalAmount, JSON.stringify(testOrder));

  // Đơn hàng mẫu chờ xác nhận có tín hiệu khách đã chuyển khoản
  const pendingOrderNum = 'PTS771234';
  const pendingOrder = {
    id: `order-pending-${pendingOrderNum}`,
    orderNumber: pendingOrderNum,
    customerName: 'Trần Văn Bảo',
    customerEmail: 'baotran@gmail.com',
    customerPhone: '0912345678',
    shippingAddress: {
      fullName: 'Trần Văn Bảo',
      phone: '0912345678',
      address: '45 Lê Duẩn',
      city: 'Hà Nội',
    },
    items: [
      {
        productId: 'prod-002',
        productName: 'Vòng Ngọc Phỉ Thúy Bản Tròn Cổ Điển',
        unitPrice: 6450000,
        quantity: 1,
      },
    ],
    totalAmount: 6450000,
    paymentMethod: 'BANK_TRANSFER',
    paymentStatus: 'pending',
    status: 'pending',
    customerNotifiedPayment: true,
    customerNotifiedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    paymentExpiresAt: expiresAt,
    bankInfo: testOrder.bankInfo,
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  };

  db.prepare('INSERT OR REPLACE INTO orders (id, order_number, status, total_amount, payload) VALUES (?, ?, ?, ?, ?)')
    .run(pendingOrder.id, pendingOrderNum, pendingOrder.status, pendingOrder.totalAmount, JSON.stringify(pendingOrder));

  // Đăng ký token cho pendingOrder
  db.prepare('INSERT OR REPLACE INTO order_access_tokens (order_number, token_hash) VALUES (?, ?)')
    .run(pendingOrderNum, tokenHash);

  // Sai lệch mẫu cho tab "Cần xử lý sai lệch"
  db.prepare("DELETE FROM payment_discrepancies WHERE transaction_id = 'TX_DISC_DEMO_01'").run();
  db.prepare(`
    INSERT INTO payment_discrepancies (
      id, transaction_id, order_number, expected_amount, received_amount,
      transfer_content, reason, status, created_at
    ) VALUES (
      'disc-demo-01', 'TX_DISC_DEMO_01', 'PTS882910', 8900000, 5000000,
      'PTS882910 Thieu 3.9tr', 'UNDERPAID', 'PENDING_REVIEW', ?
    )
  `).run(new Date().toISOString());

  console.log('[SEED] Dữ liệu mẫu đã sẵn sàng.');
  return { orderNumber, accessToken };
}

async function main() {
  const { orderNumber, accessToken } = await seedData();

  console.log('[1/3] Khởi động Server Backend API (Port 4088)...');
  const backendProc = spawn('node', ['server/server.js'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: { ...process.env, PORT: '4088' },
  });

  console.log('[2/3] Khởi động Storefront App (Port 3088)...');
  const storefrontProc = spawn('npm', ['run', 'dev', '--', '-p', '3088'], {
    cwd: path.join(ROOT_DIR, 'apps/storefront'),
    stdio: 'inherit',
    shell: true,
  });

  console.log('[3/3] Khởi động Admin App (Port 3089)...');
  const adminProc = spawn('npm', ['run', 'dev', '--', '-p', '3089'], {
    cwd: path.join(ROOT_DIR, 'apps/admin'),
    stdio: 'inherit',
    shell: true,
  });

  function cleanup() {
    console.log('[CLEANUP] Dừng các process server...');
    [backendProc, storefrontProc, adminProc].forEach((proc) => {
      if (proc && proc.pid) {
        try {
          spawn('taskkill', ['/pid', String(proc.pid), '/f', '/t'], { stdio: 'ignore' });
        } catch (e) {}
      }
    });
  }

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  try {
    console.log('Chờ các cổng 4088, 3088, 3089 sẵn sàng...');
    await Promise.all([
      waitForPort(4088, 35000),
      waitForPort(3088, 45000),
      waitForPort(3089, 45000),
    ]);
    console.log('✅ Toàn bộ hệ thống Backend, Storefront và Admin đã sẵn sàng!');

    const browser = await chromium.launch({ headless: true });

    // 1. CHỤP MÀN HÌNH THANH TOÁN VIETQR TRÊN CÁC VIEWPORT (1440, 1024, 768, 390)
    const viewports = [
      { name: 'desktop-1440', width: 1440, height: 900 },
      { name: 'tablet-1024', width: 1024, height: 768 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'mobile-390', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      const filePath = path.join(ARTIFACTS_DIR, `vietqr-payment-${vp.name}.png`);
      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 50000) {
        console.log(`✓ Đã có ảnh hợp lệ: ${filePath}`);
        continue;
      }
      console.log(`[CAPTURE] Màn hình VietQR trên ${vp.name}...`);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });

      // Inject order access token
      await context.addInitScript(
        ({ orderNum, token }) => {
          window.localStorage.setItem(`pts_order_access:${orderNum}`, token);
        },
        { orderNum: orderNumber, token: accessToken }
      );

      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:3088/thanh-toan/qr/${orderNumber}`, {
        waitUntil: 'networkidle',
        timeout: 35000,
      });
      await page.waitForTimeout(2000);

      await page.screenshot({ path: filePath, fullPage: true });
      console.log(`✓ Đã lưu: ${filePath}`);
      await context.close();
    }

    // 2. CHỤP MÀN HÌNH THANH TOÁN THÀNH CÔNG (SUCCESS SCREEN)
    console.log('[CAPTURE] Màn hình thanh toán thành công...');
    const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(orderNumber);
    const paidOrder = JSON.parse(row.payload);
    paidOrder.paymentStatus = 'paid';
    paidOrder.status = 'confirmed';
    paidOrder.paidAt = new Date().toISOString();
    paidOrder.paidAmount = paidOrder.totalAmount;
    paidOrder.paymentTransactionId = 'TX_SEPAY_VERIFIED_882910';
    db.prepare("UPDATE orders SET status = 'confirmed', payload = ? WHERE order_number = ?")
      .run(JSON.stringify(paidOrder), orderNumber);

    const successContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await successContext.addInitScript(
      ({ orderNum, token }) => {
        window.localStorage.setItem(`pts_order_access:${orderNum}`, token);
      },
      { orderNum: orderNumber, token: accessToken }
    );
    const successPage = await successContext.newPage();
    await successPage.goto(`http://127.0.0.1:3088/thanh-toan/qr/${orderNumber}`, {
      waitUntil: 'networkidle',
      timeout: 35000,
    });
    await successPage.waitForTimeout(2000);
    const successPath = path.join(ARTIFACTS_DIR, 'vietqr-payment-success-desktop-1440.png');
    await successPage.screenshot({ path: successPath, fullPage: true });
    console.log(`✓ Đã lưu: ${successPath}`);

    // Chụp trang theo dõi đơn hàng
    console.log('[CAPTURE] Màn hình tra cứu đơn hàng /don-hang/[orderNumber]...');
    await successPage.goto(`http://127.0.0.1:3088/don-hang/${orderNumber}`, {
      waitUntil: 'networkidle',
      timeout: 35000,
    });
    await successPage.waitForTimeout(1500);
    const trackingPath = path.join(ARTIFACTS_DIR, 'vietqr-order-tracking-desktop-1440.png');
    await successPage.screenshot({ path: trackingPath, fullPage: true });
    console.log(`✓ Đã lưu: ${trackingPath}`);
    await successContext.close();

    // 3. CHỤP ADMIN CONTROL PANEL (PORT 3089)
    console.log('[CAPTURE] Màn hình Admin: Đơn chờ thanh toán VietQR & Cấu hình hệ thống...');
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await adminContext.addCookies([
      {
        name: 'pts_admin_session',
        value: 'active_session',
        domain: '127.0.0.1',
        path: '/',
      },
      {
        name: 'pts_admin_csrf',
        value: 'active_csrf',
        domain: '127.0.0.1',
        path: '/',
      },
    ]);
    const adminPage = await adminContext.newPage();

    await adminPage.goto('http://127.0.0.1:3089', {
      waitUntil: 'networkidle',
      timeout: 35000,
    });
    await adminPage.waitForTimeout(2500);

    // Chuyển sang module Đơn hàng & Thanh toán
    const ordersSidebarBtn = await adminPage.$('button:has-text("Đơn hàng")');
    if (ordersSidebarBtn) {
      await ordersSidebarBtn.click();
      await adminPage.waitForTimeout(1500);

      // Bấm tab "Đơn chờ thanh toán VietQR"
      const pendingBankTab = await adminPage.$('button:has-text("Đơn chờ thanh toán VietQR")');
      if (pendingBankTab) {
        await pendingBankTab.click();
        await adminPage.waitForTimeout(1200);
      }
    }

    const adminOrdersPath = path.join(ARTIFACTS_DIR, 'vietqr-admin-orders-pending.png');
    await adminPage.screenshot({ path: adminOrdersPath, fullPage: true });
    console.log(`✓ Đã lưu: ${adminOrdersPath}`);

    // Bấm tab "Cần xử lý sai lệch"
    try {
      const discTab = await adminPage.$('button:has-text("Cần xử lý sai lệch")');
      if (discTab) {
        await discTab.click();
        await adminPage.waitForTimeout(1200);
        const adminDiscPath = path.join(ARTIFACTS_DIR, 'vietqr-admin-discrepancies.png');
        await adminPage.screenshot({ path: adminDiscPath, fullPage: true });
        console.log(`✓ Đã lưu: ${adminDiscPath}`);
      }
    } catch (e) {
      console.warn('Could not click discrepancies tab:', e.message);
    }

    // Chuyển sang module Cài đặt hệ thống > Thanh toán
    try {
      const settingsSidebarBtn = await adminPage.$('button:has-text("Cài đặt"), button:has-text("Hệ thống")');
      if (settingsSidebarBtn) {
        await settingsSidebarBtn.click();
        await adminPage.waitForTimeout(1500);
        const paymentSubTab = await adminPage.$('button:has-text("Thanh toán")');
        if (paymentSubTab) {
          await paymentSubTab.click();
          await adminPage.waitForTimeout(1200);
        }
        const adminSettingsPath = path.join(ARTIFACTS_DIR, 'vietqr-admin-payment-settings.png');
        await adminPage.screenshot({ path: adminSettingsPath, fullPage: true });
        console.log(`✓ Đã lưu: ${adminSettingsPath}`);
      }
    } catch (e) {
      console.warn('Could not navigate to settings module:', e.message);
    }

    await adminContext.close();
    await browser.close();

    console.log('\n🎉 HOÀN TẤT CHỤP TOÀN BỘ ẢNH MINH CHỨNG KIỂM ĐỊNH!');
  } catch (err) {
    console.error('Lỗi khi chụp màn hình kiểm định:', err);
  } finally {
    cleanup();
  }
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
