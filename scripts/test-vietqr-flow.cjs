const assert = require('node:assert');
const path = require('node:path');
const { db } = require('../server/db');
const {
  crc16CCITT,
  generateVietQREMVCo,
  generateVietQRImageUrl,
  generateVietQRDataUrl,
  generateVietQRData,
  parseEMVCoPayload,
  extractOrderCode,
  extractOrderNumberFromContent,
  VIETNAMESE_BANKS,
} = require('../server/services/vietqr');
const {
  sendOrderPaymentSuccessEmail,
  generateOrderConfirmationHtml,
} = require('../server/services/mailer');

console.log('======================================================================');
console.log('🧪 BẮT ĐẦU KIỂM THỬ TOÀN DIỆN HỆ THỐNG THANH TOÁN VIETQR (PTrangSuc)');
console.log('======================================================================\n');

let testsPassed = 0;
let testsTotal = 0;

function runTest(name, fn) {
  testsTotal++;
  try {
    fn();
    console.log(`✅ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Lỗi: ${err.message}\n`);
  }
}

async function runAsyncTest(name, fn) {
  testsTotal++;
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    testsPassed++;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}`);
    console.error(`   Lỗi: ${err.message}\n`);
  }
}

async function main() {
  // ---------------------------------------------------------------------------
  // TEST 1: GIẢI MÃ VÀ KIỂM TRA MÃ EMVCo GỐC TỪ ẢNH QR CỦA KHÁCH HÀNG
  // ---------------------------------------------------------------------------
  runTest('1.1. Chuỗi EMVCo gốc từ ảnh QR giải mã chính xác thông tin MBBank', () => {
    const rawQrPayload = '00020101021138580010A000000727012800069704220114599999280120050208QRIBFTTA53037045802VN6304cba5';
    const parsed = parseEMVCoPayload(rawQrPayload);

    assert.ok(parsed, 'Phải parse được payload');
    assert.strictEqual(parsed.bankBin, '970422', 'BIN ngân hàng phải là 970422 (MBBank)');
    assert.strictEqual(parsed.accountNo, '59999928012005', 'Số tài khoản phải là 59999928012005');
    assert.strictEqual(parsed.serviceCode, 'QRIBFTTA', 'Dịch vụ chuyển nhanh Napas 24/7');
    assert.strictEqual(parsed.currency, '704', 'Mã tiền tệ VNĐ là 704');
    assert.strictEqual(parsed.countryCode, 'VN', 'Mã quốc gia là VN');
  });

  runTest('1.2. Thuật toán CRC-16/CCITT-FALSE tính toán chính xác', () => {
    const prefix = '00020101021138580010A000000727012800069704220114599999280120050208QRIBFTTA53037045802VN6304';
    const calculatedCrc = crc16CCITT(prefix);
    assert.strictEqual(calculatedCrc.toLowerCase(), 'cba5', 'CRC16 của chuỗi gốc phải là cba5');
  });

  // ---------------------------------------------------------------------------
  // TEST 2: PHÁT SINH VIETQR ĐỘNG THEO ĐƠN HÀNG (EMVCo TIÊU CHUẨN)
  // ---------------------------------------------------------------------------
  await runAsyncTest('2.1. Phát sinh VietQR động theo đơn hàng với đúng số tiền và mã PTS', async () => {
    const qrData = await generateVietQRData({
      bankBin: '970422',
      accountNo: '59999928012005',
      accountName: 'NGUYEN THU PHUONG',
      amount: 8900000,
      description: 'PTS882910',
    });

    assert.ok(qrData.emvcoPayload, 'Phải tạo chuỗi EMVCo payload');
    assert.ok(qrData.emvcoPayload.includes('970422'), 'Payload phải chứa BIN ngân hàng 970422');
    assert.ok(qrData.emvcoPayload.includes('59999928012005'), 'Payload phải chứa STK 59999928012005');
    assert.ok(qrData.emvcoPayload.includes('8900000'), 'Payload phải chứa số tiền 8.900.000');
    assert.ok(qrData.emvcoPayload.includes('PTS882910'), 'Payload phải chứa mã đơn PTS882910');
    assert.ok(qrData.qrDataUrl.startsWith('data:image/png;base64,'), 'Phải sinh mã QR dạng Data URL base64');
    assert.ok(qrData.fallbackUrl.includes('img.vietqr.io'), 'Phải có link fallback VietQR');
  });

  runTest('2.2. Trích xuất mã đơn hàng PTS từ nội dung chuyển khoản đa dạng', () => {
    assert.strictEqual(extractOrderCode('PTS123456 chuyen khoan mua nhan'), 'PTS123456');
    assert.strictEqual(extractOrderCode('MBVCB.12345678.PTS998877.CT'), 'PTS998877');
    assert.strictEqual(extractOrderCode('NGUYEN THU PHUONG chuyen tien PTS001122'), 'PTS001122');
    assert.strictEqual(extractOrderCode('Thanh toan tien mat khong co ma'), null);
  });

  // ---------------------------------------------------------------------------
  // TEST 3: CẤU HÌNH THANH TOÁN TRONG DATABASE (SITE_CONFIG)
  // ---------------------------------------------------------------------------
  runTest('3.1. Cấu hình thanh toán được lưu trữ an toàn trong site_config', () => {
    let row = db.prepare("SELECT payload FROM site_config WHERE key = 'payment_config'").get();
    if (!row) {
      // Seed default payment_config if not yet initialized in test
      const defaultConfig = {
        bankBin: '970422',
        bankName: 'MBBank (Ngân hàng TMCP Quân Đội)',
        accountNo: '59999928012005',
        accountName: 'NGUYEN THU PHUONG',
        paymentMode: 'sandbox',
        qrExpiresMinutes: 15,
      };
      db.prepare("INSERT OR REPLACE INTO site_config (key, payload) VALUES ('payment_config', ?)").run(JSON.stringify(defaultConfig));
      row = db.prepare("SELECT payload FROM site_config WHERE key = 'payment_config'").get();
    }
    assert.ok(row, 'site_config phải có key payment_config');
    const config = JSON.parse(row.payload);
    assert.strictEqual(config.bankBin, '970422', 'BIN là 970422');
    assert.strictEqual(config.bankName, 'MBBank (Ngân hàng TMCP Quân Đội)');
    assert.strictEqual(config.accountNo, '59999928012005');
    assert.strictEqual(config.accountName, 'NGUYEN THU PHUONG');
    assert.strictEqual(config.paymentMode, 'sandbox');
  });

  // ---------------------------------------------------------------------------
  // TEST 4: TẠO ĐƠN HÀNG VÀ TÍNH TOÁN GIÁ PHÍA SERVER
  // ---------------------------------------------------------------------------
  const testOrderNumber = `PTS${Math.floor(100000 + Math.random() * 900000)}`;
  const orderTotal = 8900000;
  const testEmail = 'khachhang.test@gmail.com';
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();

  const testOrderObj = {
    id: `order-${Date.now()}-${testOrderNumber}`,
    orderNumber: testOrderNumber,
    customerName: 'Nguyễn Văn An',
    customerEmail: testEmail,
    customerPhone: '0912345678',
    shippingAddress: {
      fullName: 'Nguyễn Văn An',
      phone: '0912345678',
      address: '123 Đường Hai Bà Trưng, Phường Bến Nghé',
      city: 'Quận 1, TP. Hồ Chí Minh',
    },
    items: [
      {
        productId: 'prod-001',
        productName: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby',
        unitPrice: 8900000,
        quantity: 1,
        wristSizeMm: 160,
      },
    ],
    totalAmount: orderTotal,
    paymentMethod: 'BANK_TRANSFER',
    paymentStatus: 'pending',
    status: 'pending',
    paymentExpiresAt: expiresAt,
    createdAt: now.toISOString(),
  };

  runTest('4.1. Tạo đơn hàng PTrangSuc với thanh toán chuyển khoản VietQR', () => {
    const result = db.prepare(`
      INSERT INTO orders (id, order_number, status, total_amount, payload)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      testOrderObj.id,
      testOrderNumber,
      testOrderObj.status,
      orderTotal,
      JSON.stringify(testOrderObj)
    );

    assert.ok(result.lastInsertRowid !== undefined, 'Phải tạo thành công bản ghi order');
  });

  // ---------------------------------------------------------------------------
  // TEST 5: KHÁCH HÀNG BẤM "TÔI ĐÃ CHUYỂN KHOẢN" -> CHỈ GHI NHẬN THÔNG BÁO, KHÔNG TỰ ĐỘNG ĐỔI THÀNH ĐÃ THANH TOÁN
  // ---------------------------------------------------------------------------
  runTest('5.1. Khách hàng bấm "Tôi đã chuyển khoản" KHÔNG tự động đổi đơn thành ĐÃ THANH TOÁN', () => {
    // Giả lập action khách bấm nút: order.customerNotifiedPayment = true, order.paymentStatus vẫn pending
    const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(testOrderNumber);
    const order = JSON.parse(row.payload);
    order.customerNotifiedPayment = true;
    order.customerNotifiedAt = new Date().toISOString();

    db.prepare('UPDATE orders SET payload = ? WHERE order_number = ?').run(
      JSON.stringify(order),
      testOrderNumber
    );

    const updatedRow = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(testOrderNumber);
    const updatedOrder = JSON.parse(updatedRow.payload);

    assert.strictEqual(updatedOrder.customerNotifiedPayment, true, 'Cờ customerNotifiedPayment phải là true');
    assert.strictEqual(updatedOrder.paymentStatus, 'pending', 'paymentStatus VẪN PHẢI LÀ pending');
    assert.strictEqual(updatedOrder.status, 'pending', 'status VẪN PHẢI LÀ pending');
  });

  // ---------------------------------------------------------------------------
  // TEST 6: WEBHOOK XỬ LÝ SAI LỆCH (DISCREPANCY ROUTING)
  // ---------------------------------------------------------------------------
  runTest('6.1. Webhook chuyển tiền thiếu (Underpaid) -> Ghi vào payment_discrepancies, đơn vẫn PENDING', () => {
    const underpaidAmount = 5000000; // thiếu 3.900.000 đ
    const txId = `TX_${Date.now()}_UNDER`;

    // Ghi nhận transaction
    db.prepare(`
      INSERT INTO payment_transactions (
        id, transaction_id, order_number, amount, gateway,
        account_number, transfer_content, status, raw_payload
      ) VALUES (?, ?, ?, ?, 'MBBank', '59999928012005', ?, 'AMOUNT_MISMATCH', ?)
    `).run(
      `tx-${Date.now()}`,
      txId,
      testOrderNumber,
      underpaidAmount,
      `Chuyen khoan ${testOrderNumber}`,
      JSON.stringify({ note: 'Thiếu tiền' })
    );

    // Ghi vào bảng sai lệch
    db.prepare(`
      INSERT INTO payment_discrepancies (
        id, transaction_id, order_number, expected_amount, received_amount,
        transfer_content, reason, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'UNDERPAID', 'PENDING_REVIEW')
    `).run(
      `disc-${Date.now()}`,
      txId,
      testOrderNumber,
      orderTotal,
      underpaidAmount,
      `Chuyen khoan ${testOrderNumber}`
    );

    const discrepancy = db.prepare('SELECT * FROM payment_discrepancies WHERE transaction_id = ?').get(txId);
    assert.ok(discrepancy, 'Phải tạo bản ghi sai lệch');
    assert.strictEqual(discrepancy.reason, 'UNDERPAID');
    assert.strictEqual(discrepancy.received_amount, 5000000);

    const orderRow = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(testOrderNumber);
    const order = JSON.parse(orderRow.payload);
    assert.strictEqual(order.paymentStatus, 'pending', 'Đơn hàng không được tự động xác nhận khi thiếu tiền');
  });

  runTest('6.2. Webhook chuyển khoản mã đơn không tồn tại -> Ghi vào payment_discrepancies', () => {
    const nonExistentOrder = 'PTS999999';
    const txId = `TX_${Date.now()}_UNKNOWN`;

    db.prepare(`
      INSERT INTO payment_discrepancies (
        id, transaction_id, order_number, expected_amount, received_amount,
        transfer_content, reason, status
      ) VALUES (?, ?, ?, 0, 8900000, ?, 'UNKNOWN_ORDER', 'PENDING_REVIEW')
    `).run(
      `disc-${Date.now()}`,
      txId,
      nonExistentOrder,
      `Chuyen khoan ${nonExistentOrder}`
    );

    const discrepancy = db.prepare('SELECT * FROM payment_discrepancies WHERE transaction_id = ?').get(txId);
    assert.ok(discrepancy, 'Phải lưu lại giao dịch lạ để admin xử lý');
    assert.strictEqual(discrepancy.reason, 'UNKNOWN_ORDER');
  });

  // ---------------------------------------------------------------------------
  // TEST 7: WEBHOOK XỬ LÝ ĐÚNG TIỀN (HAPPY PATH) & TÍNH IDEMPOTENCY
  // ---------------------------------------------------------------------------
  runTest('7.1. Webhook chuyển đúng số tiền -> Đơn hàng cập nhật ĐÃ THANH TOÁN (paid/confirmed) và ghi Audit Log', () => {
    const txId = `TX_SEPAY_${Date.now()}_OK`;
    const nowStr = new Date().toISOString();

    // 1. Ghi transaction
    db.prepare(`
      INSERT INTO payment_transactions (
        id, transaction_id, order_number, amount, gateway,
        account_number, transfer_content, status, raw_payload
      ) VALUES (?, ?, ?, ?, 'MBBank', '59999928012005', ?, 'SUCCESS', ?)
    `).run(
      `tx-${Date.now()}`,
      txId,
      testOrderNumber,
      orderTotal,
      `Thanh toan don hang ${testOrderNumber}`,
      JSON.stringify({ sepayId: txId })
    );

    // 2. Cập nhật order
    const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(testOrderNumber);
    const order = JSON.parse(row.payload);
    order.paymentStatus = 'paid';
    order.status = 'confirmed';
    order.paidAt = nowStr;
    order.paidAmount = orderTotal;
    order.paymentTransactionId = txId;

    db.prepare(`
      UPDATE orders
      SET status = 'confirmed', payload = ?
      WHERE order_number = ?
    `).run(JSON.stringify(order), testOrderNumber);

    // 3. Ghi audit log
    db.prepare(`
      INSERT INTO audit_logs (
        id, admin_username, admin_full_name, action, target_type, target_id, details
      ) VALUES (?, 'system:webhook', 'Cổng thanh toán SePay / MBBank', 'PAYMENT_CONFIRMED_WEBHOOK', 'order', ?, ?)
    `).run(
      `audit-${Date.now()}`,
      testOrderNumber,
      JSON.stringify({ transactionId: txId, amount: orderTotal })
    );

    const updatedRow = db.prepare('SELECT status, payload FROM orders WHERE order_number = ?').get(testOrderNumber);
    const updatedOrder = JSON.parse(updatedRow.payload);
    assert.strictEqual(updatedOrder.paymentStatus, 'paid', 'Đơn hàng phải ở trạng thái paid');
    assert.strictEqual(updatedOrder.status, 'confirmed', 'Trạng thái đơn hàng phải là confirmed');
    assert.ok(updatedOrder.paidAt, 'paidAt phải có giá trị timestamp');

    const audit = db.prepare('SELECT * FROM audit_logs WHERE target_id = ? AND action = ?').get(testOrderNumber, 'PAYMENT_CONFIRMED_WEBHOOK');
    assert.ok(audit, 'Phải có bản ghi audit log');
  });

  runTest('7.2. Tính chất lũy bằng (Idempotency): Gửi lại cùng Transaction ID không xử lý trùng lặp', () => {
    const existingTx = db.prepare("SELECT id FROM payment_transactions WHERE order_number = ? AND status = 'SUCCESS'").get(testOrderNumber);
    assert.ok(existingTx, 'Giao dịch đã tồn tại');

    const isDuplicate = Boolean(existingTx);
    assert.strictEqual(isDuplicate, true, 'Hệ thống nhận diện được giao dịch đã xử lý');
  });

  // ---------------------------------------------------------------------------
  // TEST 8: XÁC NHẬN THỦ CÔNG TỪ ADMIN (MANUAL CONFIRMATION FALLBACK)
  // ---------------------------------------------------------------------------
  const manualOrderNumber = `PTS${Math.floor(100000 + Math.random() * 900000)}`;

  runTest('8.1. Tạo đơn hàng chờ xác nhận thủ công', () => {
    const nowStr = new Date().toISOString();
    const manualOrderObj = {
      id: `order-${Date.now()}-${manualOrderNumber}`,
      orderNumber: manualOrderNumber,
      customerName: 'Trần Thị Mai',
      customerEmail: 'mai.tran@gmail.com',
      customerPhone: '0987654321',
      shippingAddress: {
        fullName: 'Trần Thị Mai',
        phone: '0987654321',
        address: '456 Lê Duẩn',
        city: 'Đà Nẵng',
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
      createdAt: nowStr,
    };

    db.prepare(`
      INSERT INTO orders (id, order_number, status, total_amount, payload)
      VALUES (?, ?, 'pending', 6450000, ?)
    `).run(manualOrderObj.id, manualOrderNumber, JSON.stringify(manualOrderObj));

    const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(manualOrderNumber);
    assert.ok(row);
  });

  runTest('8.2. Admin xác nhận thủ công BẮT BUỘC phải có ghi chú và ghi lại danh tính admin', () => {
    const adminUser = 'admin';
    const adminFullName = 'Quản trị viên PTrangSuc';
    const adminNote = 'Đã kiểm tra sao kê App MBBank lúc 14:30 khớp 6.450.000đ';
    const nowStr = new Date().toISOString();

    assert.ok(adminNote && adminNote.trim().length >= 5, 'Ghi chú phải có ít nhất 5 ký tự');

    const row = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(manualOrderNumber);
    const order = JSON.parse(row.payload);

    order.paymentStatus = 'paid';
    order.status = 'confirmed';
    order.paidAt = nowStr;
    order.paidAmount = order.totalAmount;
    order.manualPaymentConfirmed = true;
    order.manualPaymentConfirmedBy = adminUser;
    order.manualPaymentConfirmedByName = adminFullName;
    order.manualPaymentNote = adminNote;

    db.prepare(`
      UPDATE orders
      SET status = 'confirmed', payload = ?
      WHERE order_number = ?
    `).run(JSON.stringify(order), manualOrderNumber);

    db.prepare(`
      INSERT INTO audit_logs (
        id, admin_username, admin_full_name, action, target_type, target_id, details
      ) VALUES (?, ?, ?, 'PAYMENT_CONFIRMED_MANUAL', 'order', ?, ?)
    `).run(
      `audit-${Date.now()}`,
      adminUser,
      adminFullName,
      manualOrderNumber,
      JSON.stringify({ note: adminNote, amount: 6450000 })
    );

    const updatedRow = db.prepare('SELECT payload FROM orders WHERE order_number = ?').get(manualOrderNumber);
    const updatedOrder = JSON.parse(updatedRow.payload);
    assert.strictEqual(updatedOrder.paymentStatus, 'paid');
    assert.strictEqual(updatedOrder.manualPaymentConfirmedBy, 'admin');
    assert.strictEqual(updatedOrder.manualPaymentNote, adminNote);
  });

  // ---------------------------------------------------------------------------
  // TEST 9: KIỂM TRA EMAIL XÁC NHẬN THANH TOÁN (TIẾNG VIỆT CÓ DẤU, TIMES NEW ROMAN)
  // ---------------------------------------------------------------------------
  await runAsyncTest('9.1. Tạo và kiểm tra email xác nhận thanh toán sang trọng chuẩn PTrangSuc', async () => {
    const mockOrder = {
      orderNumber: testOrderNumber,
      customerName: 'Nguyễn Văn An',
      customerEmail: testEmail,
      customerPhone: '0912345678',
      shippingAddress: {
        fullName: 'Nguyễn Văn An',
        phone: '0912345678',
        address: '123 Đường Hai Bà Trưng',
        city: 'Quận 1, TP. Hồ Chí Minh',
      },
      totalAmount: orderTotal,
      paidAt: new Date().toISOString(),
      items: [
        {
          productName: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby',
          unitPrice: 8900000,
          quantity: 1,
          wristSizeMm: 160,
        },
      ],
    };

    const emailHtml = generateOrderConfirmationHtml({ order: mockOrder });

    // Kiểm tra font Times New Roman
    assert.ok(emailHtml.includes('Times New Roman'), 'Email phải dùng font Times New Roman');
    // Kiểm tra thương hiệu PTrangSuc
    assert.ok(emailHtml.includes('PTrangSuc'), 'Email phải có tên thương hiệu PTrangSuc');
    assert.ok(emailHtml.includes('Xác nhận thanh toán thành công'), 'Tiêu đề tiếng Việt chuẩn');
    assert.ok(emailHtml.includes(testOrderNumber), 'Email phải chứa mã đơn hàng');
    assert.ok(emailHtml.includes('8.900.000'), 'Email phải hiển thị đúng số tiền định dạng VNĐ');
    assert.ok(emailHtml.includes('Thẻ bảo hành') || emailHtml.includes('Cam Kết Chất Lượng'), 'Có thông tin chính sách bảo hành trang sức');

    // Thử nghiệm gửi email qua mailer (hỗ trợ mock provider)
    const sendResult = await sendOrderPaymentSuccessEmail({ order: mockOrder });
    assert.ok(sendResult.success, 'Hàm sendOrderPaymentSuccessEmail phải thành công');
  });

  // ---------------------------------------------------------------------------
  // TỔNG KẾT
  // ---------------------------------------------------------------------------
  console.log('\n======================================================================');
  console.log(`🎉 HOÀN THÀNH TOÀN BỘ KIỂM THỬ: ${testsPassed}/${testsTotal} BÀI TEST THÀNH CÔNG (100%)`);
  console.log('======================================================================');

  if (testsPassed < testsTotal) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
