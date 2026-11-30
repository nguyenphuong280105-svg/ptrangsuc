import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBraceletBeads,
  calculateBeadCount,
  calculateBraceletPrice,
  calculateBraceletRadiusMm,
  decodeBraceletDesign,
  encodeBraceletDesign,
} from './bracelet-design.ts';

const stones = [
  { id: 'primary', name: 'Ngọc bích', colorHex: '#236544', pricePerBead: 28000, element: 'WOOD', meaning: '', texture: 'smooth' },
  { id: 'secondary', name: 'Mã não', colorHex: '#7895a2', pricePerBead: 32000, element: 'WATER', meaning: '', texture: 'banded' },
];
const charm = { id: 'coin', name: 'Đồng điếu', price: 180000, metal: 'Vàng 18K', meaning: '', type: 'dong-dieu' };
const design = {
  wristSizeMm: 160,
  beadSizeMm: 8,
  primaryStoneId: 'primary',
  secondaryStoneId: 'secondary',
  useSecondaryStone: true,
  secondaryPattern: 'every-third',
  charmId: 'coin',
  charmPosition: 'bottom',
  spacerMetal: 'none',
  cordType: 'elastic',
  beadOverrides: {},
  showOnWrist: false,
  autoRotate: true,
  colorFilter: 'all',
  elementFilter: 'all',
};

test('giữ đúng số hạt và bán kính theo công thức của bộ thiết kế', () => {
  assert.equal(calculateBeadCount(160, 8), 22);
  assert.ok(Math.abs(calculateBraceletRadiusMm(160) - 172 / (Math.PI * 2)) < 0.0001);
});

test('tính đúng số đá chủ đạo, đá phụ và tổng giá có charm, công chế tác', () => {
  const beads = buildBraceletBeads(design, stones, charm);
  const price = calculateBraceletPrice(beads, charm, 150000, 'primary');

  assert.equal(beads.length, 22);
  assert.equal(price.primaryCount, 14);
  assert.equal(price.secondaryCount, 7);
  assert.equal(price.stoneTotal, 616000);
  assert.equal(price.charmTotal, 180000);
  assert.equal(price.total, 946000);
});

test('đếm hạt đúng khi một hạt được đổi riêng', () => {
  const customDesign = { ...design, beadOverrides: { 1: 'secondary' } };
  const beads = buildBraceletBeads(customDesign, stones, charm);
  const price = calculateBraceletPrice(beads, charm, 150000, 'primary');

  assert.equal(price.primaryCount, 13);
  assert.equal(price.secondaryCount, 8);
});

test('mã hóa và giải mã thiết kế chia sẻ mà không mất dữ liệu', () => {
  assert.deepEqual(decodeBraceletDesign(encodeBraceletDesign(design)), design);
});

test('từ chối liên kết thiết kế bị lỗi hoặc vượt giới hạn', () => {
  assert.throws(() => decodeBraceletDesign('not-base64!'));
  const invalidDesign = encodeBraceletDesign({ ...design, wristSizeMm: 500 });
  assert.throws(() => decodeBraceletDesign(invalidDesign), /không hợp lệ/);
});
