-- Migration 0006: Enforce D1 batch rollback on negative stock & concurrent cancellations
PRAGMA foreign_keys = ON;

-- 1. Abort any D1 batch that would drive stock_quantity below 0
CREATE TRIGGER IF NOT EXISTS trg_prevent_negative_stock
BEFORE UPDATE OF stock_quantity ON products
WHEN NEW.stock_quantity < 0
BEGIN
  SELECT RAISE(ABORT, 'INSUFFICIENT_STOCK');
END;

-- 2. Prevent concurrent double-cancellation stock restoration
CREATE UNIQUE INDEX IF NOT EXISTS idx_stock_movements_unique_cancel
ON stock_movements(business_id, reference_id, product_id)
WHERE type = 'cancellation';
