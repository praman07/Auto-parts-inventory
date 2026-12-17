-- Migration 0003: Products, Barcodes, Sales, Purchases, Stock Ledger & Offline Sync
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category_id TEXT,
  subcategory_id TEXT,
  supplier_id TEXT,
  sku TEXT,
  part_number TEXT,
  cost_price_minor INTEGER NOT NULL DEFAULT 0 CHECK (cost_price_minor >= 0),
  selling_price_minor INTEGER NOT NULL DEFAULT 0 CHECK (selling_price_minor >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  is_universal INTEGER NOT NULL DEFAULT 0,
  image_r2_key TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, id),
  FOREIGN KEY (business_id, category_id) REFERENCES categories(business_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (business_id, subcategory_id) REFERENCES subcategories(business_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (business_id, supplier_id) REFERENCES suppliers(business_id, id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_products_biz_sku ON products(business_id, sku);
CREATE INDEX IF NOT EXISTS idx_products_biz_updated ON products(business_id, updated_at);

CREATE TABLE IF NOT EXISTS product_barcodes (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  barcode TEXT NOT NULL,
  symbology TEXT NOT NULL CHECK (symbology IN ('EAN-13', 'UPC-A', 'EAN-8', 'CODE-128', 'QR')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, barcode),
  FOREIGN KEY (business_id, product_id) REFERENCES products(business_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_vehicle_compatibility (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  vehicle_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, product_id, vehicle_id),
  FOREIGN KEY (business_id, product_id) REFERENCES products(business_id, id) ON DELETE CASCADE,
  FOREIGN KEY (business_id, vehicle_id) REFERENCES vehicles(business_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  customer_id TEXT,
  total_amount_minor INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled', 'refunded')),
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, id),
  UNIQUE(business_id, idempotency_key),
  FOREIGN KEY (business_id, customer_id) REFERENCES customers(business_id, id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_sales_biz_created ON sales(business_id, created_at);

CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  sale_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0),
  subtotal_minor INTEGER NOT NULL CHECK (subtotal_minor >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (business_id, sale_id) REFERENCES sales(business_id, id) ON DELETE CASCADE,
  FOREIGN KEY (business_id, product_id) REFERENCES products(business_id, id) ON DELETE RESTRICT
);

-- Immutable Stock Movement Ledger
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('purchase', 'sale', 'adjustment', 'return', 'initial', 'cancellation')),
  quantity INTEGER NOT NULL,
  reference_id TEXT,
  notes TEXT,
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, idempotency_key),
  FOREIGN KEY (business_id, product_id) REFERENCES products(business_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_movements_biz_prod ON stock_movements(business_id, product_id, created_at);

CREATE TABLE IF NOT EXISTS workshop_jobs (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id TEXT,
  vehicle_id TEXT,
  sale_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  notes TEXT,
  scheduled_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (business_id, customer_id) REFERENCES customers(business_id, id) ON DELETE SET NULL,
  FOREIGN KEY (business_id, vehicle_id) REFERENCES vehicles(business_id, id) ON DELETE SET NULL,
  FOREIGN KEY (business_id, sale_id) REFERENCES sales(business_id, id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_biz_status ON workshop_jobs(business_id, status);

CREATE TABLE IF NOT EXISTS daily_records (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  total_sales_minor INTEGER NOT NULL DEFAULT 0,
  total_profit_minor INTEGER NOT NULL DEFAULT 0,
  cash_in_hand_minor INTEGER,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  closed_at TEXT,
  closed_by TEXT REFERENCES user(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, date)
);

CREATE TABLE IF NOT EXISTS sync_operations (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('applied', 'conflict_requires_review', 'rejected')),
  result_json TEXT,
  client_timestamp TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(business_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_biz_created ON audit_logs(business_id, created_at);
