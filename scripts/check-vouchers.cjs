const path = require('path');
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');

const rows = db.prepare('SELECT * FROM vouchers').all();
console.log(`Found ${rows.length} vouchers:`);
rows.forEach(r => {
  console.log(`- [${r.code}] ${r.name || ''} | Type: ${r.type} | Value: ${r.value} | MinOrder: ${r.min_order} | Limit: ${r.usage_limit} | Status: ${r.status} | Public: ${r.is_public ?? r.public}`);
});
