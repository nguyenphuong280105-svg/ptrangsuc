const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const serverDir = __dirname;
const dataDir = path.resolve(serverDir, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const resolvedDbPath = path.resolve(process.cwd(), process.env.DB_PATH || path.join(dataDir, 'zenora.sqlite'));
console.log('[DB] Using SQLite file at:', resolvedDbPath);
const db = new DatabaseSync(resolvedDbPath);
db.exec('PRAGMA foreign_keys = ON;');

function initializeDatabase() {
  const schemaSql = fs.readFileSync(path.join(serverDir, 'schema.sql'), 'utf8');
  db.exec(schemaSql);
  ensureColumn('products', 'stock_quantity', 'INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0)');
  ensureColumn('products', 'version', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('product_variants', 'version', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn('stock_reservations', 'variant_id', 'TEXT');
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_collection ON products(collection);
    CREATE INDEX IF NOT EXISTS idx_products_element ON products(element);
    CREATE INDEX IF NOT EXISTS idx_products_featured_price ON products(is_featured, base_price);
    CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    CREATE TABLE IF NOT EXISTS idempotency_keys (
      key TEXT PRIMARY KEY,
      method TEXT NOT NULL,
      path TEXT NOT NULL,
      status_code INTEGER NOT NULL,
      response_body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_idempotency_created ON idempotency_keys(created_at);
    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      sku TEXT UNIQUE,
      wrist_size_mm INTEGER,
      bead_size_mm REAL,
      stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
      is_active INTEGER NOT NULL DEFAULT 1,
      payload TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_stock_reservations_item ON stock_reservations(product_id, variant_id, status);
    CREATE TABLE IF NOT EXISTS inventory_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      variant_id TEXT,
      order_id TEXT,
      type TEXT NOT NULL CHECK (type IN ('RESTOCK', 'RESERVE', 'RELEASE', 'ORDER_DEDUCT', 'CANCEL_RESTORE', 'ADJUSTMENT')),
      quantity INTEGER NOT NULL CHECK (quantity <> 0),
      stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
      reason TEXT NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_created
      ON inventory_movements(product_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_inventory_movements_order ON inventory_movements(order_id);
  `);
  backfillProductVariants();
}

function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((entry) => entry.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function backfillProductVariants() {
  const insertVariant = db.prepare(`
    INSERT OR IGNORE INTO product_variants
      (id, product_id, sku, wrist_size_mm, bead_size_mm, stock_quantity, is_active, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const products = db.prepare('SELECT id, payload FROM products').all();
  for (const product of products) {
    let payload;
    try {
      payload = JSON.parse(product.payload);
    } catch (error) {
      console.warn(`[DB] Bỏ qua biến thể không đọc được của sản phẩm ${product.id}:`, error.message);
      continue;
    }
    if (!Array.isArray(payload.variants)) continue;
    for (const variant of payload.variants) {
      if (!variant?.id) continue;
      const defaultVariantStock = Number(variant.stockQuantity) > 0 ? Number(variant.stockQuantity) : 15;
      insertVariant.run(
        String(variant.id),
        product.id,
        variant.sku ? String(variant.sku) : null,
        Number.isSafeInteger(Number(variant.wristSizeMm)) ? Number(variant.wristSizeMm) : null,
        Number.isFinite(Number(variant.beadSizeMm)) ? Number(variant.beadSizeMm) : null,
        defaultVariantStock,
        variant.isActive === false ? 0 : 1,
        JSON.stringify(variant),
      );
    }
  }
}

initializeDatabase();

module.exports = {
  db,
  initializeDatabase,
};
