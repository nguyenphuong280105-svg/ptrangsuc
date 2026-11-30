const path = require('path');
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');

console.log('[DB] Seeding FREESHIP voucher for orders from 0d...');

const vouchersToSeed = [
  {
    id: 'voucher-freeship-0d',
    code: 'FREESHIP',
    email: 'freeship@ptrangsuc.vn',
    discount_type: 'FIXED',
    discount_value: 30000,
    min_order_value: 0,
    status: 'ACTIVE',
    issued_at: new Date().toISOString(),
    expires_at: '2030-12-31 23:59:59'
  },
  {
    id: 'voucher-freeship-0',
    code: 'FREESHIP0',
    email: 'freeship0@ptrangsuc.vn',
    discount_type: 'FIXED',
    discount_value: 30000,
    min_order_value: 0,
    status: 'ACTIVE',
    issued_at: new Date().toISOString(),
    expires_at: '2030-12-31 23:59:59'
  },
  {
    id: 'voucher-freeship-0vnd',
    code: 'FREESHIP0D',
    email: 'freeship0d@ptrangsuc.vn',
    discount_type: 'FIXED',
    discount_value: 30000,
    min_order_value: 0,
    status: 'ACTIVE',
    issued_at: new Date().toISOString(),
    expires_at: '2030-12-31 23:59:59'
  }
];

for (const v of vouchersToSeed) {
  const existing = db.prepare('SELECT * FROM vouchers WHERE code = ?').get(v.code);
  if (existing) {
    db.prepare(`
      UPDATE vouchers
      SET min_order_value = 0,
          discount_type = 'FIXED',
          discount_value = 30000,
          status = 'ACTIVE',
          expires_at = '2030-12-31 23:59:59'
      WHERE code = ?
    `).run(v.code);
    console.log(`✓ Updated voucher [${v.code}] min_order_value to 0d.`);
  } else {
    db.prepare(`
      INSERT INTO vouchers (id, code, email, discount_type, discount_value, min_order_value, status, issued_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(v.id, v.code, v.email, v.discount_type, v.discount_value, v.min_order_value, v.status, v.issued_at, v.expires_at);
    console.log(`✓ Inserted new voucher [${v.code}] for orders from 0d.`);
  }
}

// Verify
const verified = db.prepare("SELECT code, email, discount_type, discount_value, min_order_value, status, expires_at FROM vouchers WHERE code IN ('FREESHIP', 'FREESHIP0', 'FREESHIP0D')").all();
console.log('Verified vouchers:', verified);
