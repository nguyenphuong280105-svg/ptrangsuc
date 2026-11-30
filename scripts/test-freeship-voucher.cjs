const path = require('path');
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');
const { calculateOrderTotals } = require('../server/services/payment-core');

console.log('======================================================================');
console.log('🧪 KIỂM TRA MÃ VOUCHER FREESHIP CHO ĐƠN TỪ 0Đ');
console.log('======================================================================\n');

// 1. Database check
const dbVoucher = db.prepare("SELECT * FROM vouchers WHERE code = 'FREESHIP'").get();
console.log('1. Kiểm tra CSDL SQLite cho mã FREESHIP:');
if (dbVoucher && dbVoucher.min_order_value === 0 && dbVoucher.status === 'ACTIVE') {
  console.log(`   ✓ Hợp lệ: code=${dbVoucher.code}, min_order_value=${dbVoucher.min_order_value}đ, status=${dbVoucher.status}, discount=${dbVoucher.discount_value}đ`);
} else {
  console.error('   ✕ Thất bại: Không tìm thấy hoặc cấu hình sai trong DB', dbVoucher);
  process.exit(1);
}

// 2. Test calculateOrderTotals with standard shipping (30k) and FREESHIP
const items = [{ unitPrice: 250000, quantity: 1 }];
const resStandard = calculateOrderTotals(items, {
  shippingMethod: 'standard',
  isFreeship: true,
  shippingDiscount: 30000
});
console.log('\n2. Kiểm tra tính toán đơn hàng (Giao hàng tiêu chuẩn 30.000đ):');
console.log(`   - Tạm tính: ${resStandard.subtotal.toLocaleString('vi-VN')} đ`);
console.log(`   - Phí ship gốc: ${resStandard.baseShippingFee.toLocaleString('vi-VN')} đ`);
console.log(`   - Giảm giá ship: -${resStandard.shippingDiscount.toLocaleString('vi-VN')} đ`);
console.log(`   - Phí ship sau giảm: ${resStandard.shippingFee.toLocaleString('vi-VN')} đ`);
console.log(`   - Tổng thanh toán: ${resStandard.totalAmount.toLocaleString('vi-VN')} đ`);

if (resStandard.shippingFee === 0 && resStandard.totalAmount === 250000) {
  console.log('   ✓ Thành công: Phí vận chuyển đã được miễn phí hoàn toàn (0đ)!');
} else {
  console.error('   ✕ Thất bại: Phí ship chưa về 0đ', resStandard);
  process.exit(1);
}

// 3. Test calculateOrderTotals with express shipping (50k) and FREESHIP
const resExpress = calculateOrderTotals(items, {
  shippingMethod: 'express',
  isFreeship: true,
  shippingDiscount: 30000
});
console.log('\n3. Kiểm tra tính toán đơn hàng (Giao hàng hỏa tốc 50.000đ):');
console.log(`   - Tạm tính: ${resExpress.subtotal.toLocaleString('vi-VN')} đ`);
console.log(`   - Phí ship gốc: ${resExpress.baseShippingFee.toLocaleString('vi-VN')} đ`);
console.log(`   - Giảm giá ship: -${resExpress.shippingDiscount.toLocaleString('vi-VN')} đ`);
console.log(`   - Phí ship sau giảm: ${resExpress.shippingFee.toLocaleString('vi-VN')} đ`);
console.log(`   - Tổng thanh toán: ${resExpress.totalAmount.toLocaleString('vi-VN')} đ`);

if (resExpress.shippingFee === 20000 && resExpress.totalAmount === 270000) {
  console.log('   ✓ Thành công: Phí hỏa tốc được giảm 30.000đ đúng chuẩn!');
} else {
  console.error('   ✕ Thất bại: Phí hỏa tốc tính sai', resExpress);
  process.exit(1);
}

// 4. Test order from 0d
const items0 = [{ unitPrice: 0, quantity: 1 }];
const res0 = calculateOrderTotals(items0, {
  shippingMethod: 'standard',
  isFreeship: true,
  shippingDiscount: 30000
});
console.log('\n4. Kiểm tra đơn hàng giá trị 0đ:');
console.log(`   - Tạm tính: ${res0.subtotal.toLocaleString('vi-VN')} đ`);
console.log(`   - Phí ship sau giảm: ${res0.shippingFee.toLocaleString('vi-VN')} đ`);
console.log(`   - Tổng thanh toán: ${res0.totalAmount.toLocaleString('vi-VN')} đ`);

if (res0.totalAmount === 0) {
  console.log('   ✓ Thành công: Đơn từ 0đ được miễn phí vận chuyển 100%!');
} else {
  console.error('   ✕ Thất bại: Đơn 0đ tính sai', res0);
  process.exit(1);
}

console.log('\n======================================================================');
console.log('🎉 TẤT CẢ CÁC BÀI TEST VOUCHER FREESHIP ĐÃ ĐẠT 100%!');
console.log('======================================================================');
