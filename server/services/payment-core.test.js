const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createOrderAccessToken,
  verifyOrderAccessToken,
  hashAccessToken,
  verifyWebhookSecret,
  calculateOrderTotals,
  calculateCustomBraceletPrice,
  evaluateIncomingTransfer,
} = require('./payment-core');

test('tính tổng đơn từ giá đã xác minh và phí giao hàng phía máy chủ', () => {
  assert.deepEqual(calculateOrderTotals([
    { unitPrice: 100_000, quantity: 2 },
  ], { discountAmount: 20_000, shippingMethod: 'express' }), {
    subtotal: 200_000,
    discountAmount: 20_000,
    shippingFee: 50_000,
    baseShippingFee: 50_000,
    shippingDiscount: 0,
    totalAmount: 230_000,
  });
  assert.throws(() => calculateOrderTotals([{ unitPrice: -1, quantity: 1 }]), /không hợp lệ/);
});

test('tính giá vòng 3D bằng bảng giá dùng chung, không nhận giá do trình duyệt gửi', () => {
  const stones = Array.from({ length: 22 }, (_, index) => ({
    position: index + 1,
    stoneId: 'gem-001',
    isCharmPosition: index === 0,
  }));
  const snapshot = {
    wristSizeMm: 160,
    beadSizeMm: 8,
    totalBeads: 22,
    primaryStoneId: 'gem-001',
    charmId: 'charm-001',
    stones,
    unitPrice: 1,
  };
  assert.equal(calculateCustomBraceletPrice(snapshot), 918_000);
  assert.throws(() => calculateCustomBraceletPrice({ ...snapshot, stones: stones.slice(1) }), /Số hạt/);
  assert.throws(() => calculateCustomBraceletPrice({ ...snapshot, charmId: 'charm-unknown' }), /charm/i);
});

test('xác thực khóa webhook và token riêng của từng đơn', () => {
  const secret = 'sepay-test-key';
  assert.equal(verifyWebhookSecret(secret, secret), true);
  assert.equal(verifyWebhookSecret('wrong-key', secret), false);
  assert.equal(verifyWebhookSecret(secret, ''), false);

  const token = createOrderAccessToken();
  const tokenHash = hashAccessToken(token);
  assert.equal(verifyOrderAccessToken(token, tokenHash), true);
  assert.equal(verifyOrderAccessToken('another-customer-token', tokenHash), false);
});

test('chỉ chấp nhận giao dịch đúng tiền, đúng trạng thái và chưa hết hạn', () => {
  const valid = {
    amount: 130_000,
    expectedAmount: 130_000,
    status: 'pending',
    paymentStatus: 'pending',
    paymentMethod: 'BANK_TRANSFER',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  };
  assert.equal(evaluateIncomingTransfer(valid).accepted, true);
  assert.equal(evaluateIncomingTransfer({ ...valid, amount: 129_999 }).reason, 'UNDERPAID');
  assert.equal(evaluateIncomingTransfer({ ...valid, amount: 130_001 }).reason, 'OVERPAID');
  assert.equal(evaluateIncomingTransfer({ ...valid, expiresAt: new Date(Date.now() - 1).toISOString() }).reason, 'EXPIRED');
  assert.equal(evaluateIncomingTransfer({ ...valid, paymentStatus: 'paid' }).reason, 'ALREADY_PAID');
});
