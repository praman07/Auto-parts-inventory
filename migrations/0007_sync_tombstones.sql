-- Migration 0007: Tombstones & composite cursor index for incremental sync
PRAGMA foreign_keys = ON;

ALTER TABLE products ADD COLUMN deleted_at TEXT;
CREATE INDEX IF NOT EXISTS idx_products_biz_cursor ON products(business_id, updated_at, id);
