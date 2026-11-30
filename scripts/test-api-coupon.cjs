const path = require('path');
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');

// Simulate the coupon validation logic directly as implemented in server.js
function validateCoupon(code, subtotal) {
  const normCode = String(code || '').trim().toUpperCase();
  const staticRules = {
    PTS10: { code: 'PTS10', discountAmount: Math.round(subtotal * 0.1), discountType: 'PERCENT', discountValue: 10, description: 'Giảm 10% cho đơn hàng', valid: true },
    ZEN50K: { code: 'ZEN50K', discountAmount: Math.min(50000, subtotal), discountType: 'FIXED', discountValue: 50000, description: 'Giảm 50.000đ cho đơn hàng', valid: true },
    ZENORA10: { code: 'ZENORA10', discountAmount: Math.round(subtotal * 0.1), discountType: 'PERCENT', discountValue: 10, description: 'Giảm 10% cho đơn hàng', valid: true },
    FREESHIP: {
      code: 'FREESHIP',
      discountAmount: 30000,
      discountType: 'SHIPPING',
      discountValue: 30000,
      minOrderValue: 0,
      description: 'Miễn phí vận chuyển cho đơn từ 0đ (giảm 30.000đ)',
      valid: true
    },
    FREESHIP0: {
      code: 'FREESHIP0',
      discountAmount: 30000,
      discountType: 'SHIPPING',
      discountValue: 30000,
      minOrderValue: 0,
      description: 'Miễn phí vận chuyển cho đơn từ 0đ (giảm 30.000đ)',
      valid: true
    },
  };

  if (staticRules[normCode]) {
    return { success: true, data: staticRules[normCode] };
  }

  const voucher = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(normCode);
  if (!voucher) {
    return { success: false, message: 'Mã ưu đãi không tồn tại hoặc không hợp lệ' };
  }
  return { success: true, data: voucher };
}

console.log('Testing FREESHIP for subtotal 0đ:');
console.log(validateCoupon('FREESHIP', 0));

console.log('\nTesting FREESHIP0 for subtotal 0đ:');
console.log(validateCoupon('FREESHIP0', 0));

console.log('\nTesting FREESHIP for subtotal 2.500.000đ:');
console.log(validateCoupon('FREESHIP', 2500000));
