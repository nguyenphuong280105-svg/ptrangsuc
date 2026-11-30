const crypto = require('crypto');

// ── BẢNG CẤU HÌNH MỨC GIẢM GIÁ (DỄ DÀNG ĐIỀU CHỈNH TRỌNG SỐ VÀ GIÁ TRỊ) ──────
// weight càng cao thì tỷ lệ xuất hiện càng lớn, giảm giá cao (15%) sẽ hiếm hơn.
const DISCOUNT_CONFIG = [
  { value: 5, type: 'PERCENT', weight: 40, description: 'Giảm 5% cho đơn hàng từ 500.000 ₫' },
  { value: 8, type: 'PERCENT', weight: 30, description: 'Giảm 8% cho đơn hàng từ 500.000 ₫' },
  { value: 10, type: 'PERCENT', weight: 15, description: 'Giảm 10% cho đơn hàng từ 500.000 ₫' },
  { value: 12, type: 'PERCENT', weight: 10, description: 'Giảm 12% cho đơn hàng từ 500.000 ₫' },
  { value: 15, type: 'PERCENT', weight: 5, description: 'Giảm 15% cho đơn hàng từ 500.000 ₫' },
];

// Tập ký tự rõ ràng, không gây nhầm lẫn (loại trừ 0, O, 1, I)
const SAFE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Sinh mã voucher ngẫu nhiên bảo mật chuẩn cryptographically secure: PTS-XXXX-XXXX
 */
function generateVoucherCode() {
  const bytes = crypto.randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += SAFE_CHARS[bytes[i] % SAFE_CHARS.length];
    part2 += SAFE_CHARS[bytes[i + 4] % SAFE_CHARS.length];
  }
  return `PTS-${part1}-${part2}`;
}

/**
 * Chọn ngẫu nhiên mức giảm giá theo trọng số cấu hình
 */
function pickRandomDiscount() {
  const totalWeight = DISCOUNT_CONFIG.reduce((acc, curr) => acc + curr.weight, 0);
  const randomVal = crypto.randomInt(0, totalWeight);
  let cumulative = 0;
  for (const tier of DISCOUNT_CONFIG) {
    cumulative += tier.weight;
    if (randomVal < cumulative) {
      return tier;
    }
  }
  return DISCOUNT_CONFIG[0];
}

/**
 * Tính ngày hết hạn (mặc định 30 ngày)
 */
function calculateExpiryDate(days = 30) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

/**
 * Định dạng tiền VND
 */
function formatVND(amount) {
  return amount.toLocaleString('vi-VN') + ' ₫';
}

module.exports = {
  DISCOUNT_CONFIG,
  SAFE_CHARS,
  generateVoucherCode,
  pickRandomDiscount,
  calculateExpiryDate,
  formatVND,
};
