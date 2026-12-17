-- Migration 0005: Add is_primary flag to product_barcodes
PRAGMA foreign_keys = ON;

ALTER TABLE product_barcodes ADD COLUMN is_primary INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_barcodes_biz_prod ON product_barcodes(business_id, product_id, is_primary);
