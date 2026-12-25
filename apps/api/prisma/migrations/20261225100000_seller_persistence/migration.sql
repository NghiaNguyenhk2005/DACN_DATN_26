-- Bổ sung cột cho khu nhà cung cấp trên PostgreSQL: lý do từ chối, thu hồi, ngày tạo, đơn vị giá sỉ. Chỉ thêm cột và nới NOT NULL.
ALTER TABLE "catalog"."products"
  ADD COLUMN "reject_reason" TEXT,
  ADD COLUMN "certification_types" "supplier"."cert_type"[] NOT NULL DEFAULT '{}',
  ADD COLUMN "in_season" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "catalog"."batches"
  ADD COLUMN "reject_reason" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "supplier"."certifications"
  ADD COLUMN "reject_reason" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "evidence_file_id" DROP NOT NULL;

ALTER TABLE "procurement"."purchase_orders"
  ADD COLUMN "warehouse_name" VARCHAR,
  ADD COLUMN "note" TEXT,
  ADD COLUMN "reject_reason" TEXT;

ALTER TABLE "wholesale"."price_tiers"
  ADD COLUMN "sale_unit" VARCHAR;
