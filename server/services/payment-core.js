const crypto = require('node:crypto');
const braceletPricing = require('../../packages/shared-types/src/bracelet-pricing.json');

function hashAccessToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

function createOrderAccessToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function verifyOrderAccessToken(token, expectedHash) {
  if (!token || !expectedHash) return false;
  const actual = Buffer.from(hashAccessToken(token), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function verifyWebhookSecret(candidate, expected) {
  if (!candidate || !expected) return false;
  const actual = Buffer.from(String(candidate));
  const secret = Buffer.from(String(expected));
  return actual.length === secret.length && crypto.timingSafeEqual(actual, secret);
}

function calculateOrderTotals(items, { discountAmount = 0, shippingMethod = 'standard', isFreeship = false, shippingDiscount = 0 } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Đơn hàng phải có ít nhất một sản phẩm.');
  }
  const subtotal = items.reduce((sum, item) => {
    const price = Number(item.unitPrice);
    const quantity = Number(item.quantity);
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error('Sản phẩm có giá hoặc số lượng không hợp lệ.');
    }
    return sum + price * quantity;
  }, 0);
  if (!Number.isSafeInteger(subtotal)) throw new Error('Tổng giá trị đơn hàng vượt giới hạn cho phép.');

  const safeDiscount = Math.min(subtotal, Math.max(0, Math.round(Number(discountAmount) || 0)));
  const baseShippingFee = subtotal >= 1_000_000 ? 0 : shippingMethod === 'express' ? 50_000 : 30_000;
  const effectiveShippingDiscount = isFreeship ? Math.min(baseShippingFee, 30_000) : Math.min(baseShippingFee, Number(shippingDiscount) || 0);
  const shippingFee = Math.max(0, baseShippingFee - effectiveShippingDiscount);

  return {
    subtotal,
    discountAmount: safeDiscount,
    shippingFee,
    baseShippingFee,
    shippingDiscount: effectiveShippingDiscount,
    totalAmount: subtotal - safeDiscount + shippingFee,
  };
}

function calculateCustomBraceletPrice(snapshot) {
  const wristSizeMm = Number(snapshot?.wristSizeMm);
  const beadSizeMm = Number(snapshot?.beadSizeMm);
  if (!Number.isInteger(wristSizeMm) || wristSizeMm < 140 || wristSizeMm > 200 || (wristSizeMm - 140) % 5 !== 0) {
    throw new Error('Kích thước cổ tay của vòng thiết kế không hợp lệ.');
  }
  if (![6, 8, 10, 12].includes(beadSizeMm)) {
    throw new Error('Đường kính hạt của vòng thiết kế không hợp lệ.');
  }
  const expectedBeadCount = Math.max(12, Math.min(32, Math.round((wristSizeMm + 12) / beadSizeMm)));
  if (!Array.isArray(snapshot?.stones) || snapshot.stones.length !== expectedBeadCount ||
      Number(snapshot.totalBeads) !== expectedBeadCount) {
    throw new Error('Số hạt trong thiết kế không khớp với kích thước vòng.');
  }
  if (!Object.prototype.hasOwnProperty.call(braceletPricing.stones, snapshot.primaryStoneId)) {
    throw new Error('Loại đá chính trong thiết kế không hợp lệ.');
  }
  if (!Object.prototype.hasOwnProperty.call(braceletPricing.charms, snapshot.charmId)) {
    throw new Error('Charm trong thiết kế không hợp lệ.');
  }

  let stoneTotal = 0;
  let charmPositions = 0;
  for (const [index, bead] of snapshot.stones.entries()) {
    if (Number(bead.position) !== index + 1 ||
        !Object.prototype.hasOwnProperty.call(braceletPricing.stones, bead.stoneId) ||
        typeof bead.isCharmPosition !== 'boolean') {
      throw new Error('Danh sách hạt trong thiết kế không hợp lệ.');
    }
    if (bead.isCharmPosition) {
      charmPositions += 1;
    } else {
      stoneTotal += braceletPricing.stones[bead.stoneId];
    }
  }
  const hasCharm = snapshot.charmId !== 'charm-none';
  if (charmPositions !== (hasCharm ? 1 : 0)) {
    throw new Error('Vị trí charm trong thiết kế không hợp lệ.');
  }
  const total = stoneTotal + braceletPricing.charms[snapshot.charmId] + braceletPricing.craftFee;
  if (!Number.isSafeInteger(total)) throw new Error('Giá vòng thiết kế vượt giới hạn cho phép.');
  return total;
}

function evaluateIncomingTransfer({ amount, expectedAmount, status, paymentStatus, paymentMethod, expiresAt, now = Date.now() }) {
  if (paymentMethod !== 'BANK_TRANSFER') return { accepted: false, reason: 'NOT_BANK_TRANSFER' };
  if (paymentStatus === 'paid') return { accepted: false, reason: 'ALREADY_PAID' };
  if (!expiresAt || new Date(expiresAt).getTime() <= now) return { accepted: false, reason: 'EXPIRED' };
  if (status !== 'pending' || paymentStatus !== 'pending') return { accepted: false, reason: 'NOT_PENDING' };
  if (!Number.isSafeInteger(Number(amount)) || Number(amount) !== Number(expectedAmount)) {
    return { accepted: false, reason: Number(amount) < Number(expectedAmount) ? 'UNDERPAID' : 'OVERPAID' };
  }
  return { accepted: true, reason: 'MATCHED' };
}

module.exports = {
  hashAccessToken,
  createOrderAccessToken,
  verifyOrderAccessToken,
  verifyWebhookSecret,
  calculateOrderTotals,
  calculateCustomBraceletPrice,
  evaluateIncomingTransfer,
};
