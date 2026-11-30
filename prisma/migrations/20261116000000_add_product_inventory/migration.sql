ALTER TYPE "InventoryTxType" ADD VALUE IF NOT EXISTS 'RESERVE';
ALTER TYPE "InventoryTxType" ADD VALUE IF NOT EXISTS 'RELEASE';

ALTER TABLE "products"
  ADD COLUMN "stock_quantity" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "reserved_quantity" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "product_variants"
  ADD COLUMN "reserved_quantity" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "products"
  ADD CONSTRAINT "products_stock_quantity_nonnegative" CHECK ("stock_quantity" >= 0),
  ADD CONSTRAINT "products_reserved_quantity_nonnegative" CHECK ("reserved_quantity" >= 0);

ALTER TABLE "product_variants"
  ADD CONSTRAINT "product_variants_stock_quantity_nonnegative" CHECK ("stock_quantity" >= 0),
  ADD CONSTRAINT "product_variants_reserved_quantity_nonnegative" CHECK ("reserved_quantity" >= 0);

CREATE TABLE "inventory_movements" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "variant_id" UUID,
  "order_id" UUID,
  "type" "InventoryTxType" NOT NULL,
  "quantity" INTEGER NOT NULL,
  "stock_after" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "created_by" VARCHAR(128),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "inventory_movements_quantity_nonzero" CHECK ("quantity" <> 0),
  CONSTRAINT "inventory_movements_stock_after_nonnegative" CHECK ("stock_after" >= 0),
  CONSTRAINT "inventory_movements_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "inventory_movements_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "inventory_movements_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "inventory_movements_product_id_created_at_idx"
  ON "inventory_movements"("product_id", "created_at");
CREATE INDEX "inventory_movements_variant_id_created_at_idx"
  ON "inventory_movements"("variant_id", "created_at");
CREATE INDEX "inventory_movements_order_id_idx"
  ON "inventory_movements"("order_id");
