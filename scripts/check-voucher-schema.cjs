const path = require('path');
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');

const tableInfo = db.prepare("PRAGMA table_info(vouchers)").all();
console.log('Columns in vouchers table:', tableInfo);

const allTables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log('All tables:', allTables.map(t => t.name));

const sample = db.prepare("SELECT * FROM vouchers WHERE code = 'PTS10' OR code = 'FREESHIP' OR code = 'FREESHIP500'").all();
console.log('Sample vouchers:', sample);
