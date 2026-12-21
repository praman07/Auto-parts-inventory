-- Migration 0009: Indexes for cursor-based pagination and dashboard query performance
PRAGMA foreign_keys = ON;

-- Composite index for cursor pagination on products: ORDER BY updated_at DESC, id DESC
-- Filtered by business_id + deleted_at (soft delete)
CREATE INDEX IF NOT EXISTS idx_products_biz_deleted_updated_id
ON products(business_id, deleted_at, updated_at DESC, id DESC);

-- Covering index for product list projection (avoids table lookups)
CREATE INDEX IF NOT EXISTS idx_products_biz_list_cover
ON products(business_id, deleted_at, updated_at DESC, id DESC, name, sku, stock_quantity, selling_price_minor, cost_price_minor, low_stock_threshold, is_universal, image_r2_key, version, category_id, subcategory_id, supplier_id);

-- Index for fast version-based cache invalidation
CREATE INDEX IF NOT EXISTS idx_products_biz_version ON products(business_id, version DESC);

-- Index for dashboard fast-movers query (sale_items join products)
CREATE INDEX IF NOT EXISTS idx_sale_items_biz_product ON sale_items(business_id, product_id);
CREATE INDEX IF NOT EXISTS idx_sales_biz_status_created ON sales(business_id, status, created_at DESC);

-- Index for dead stock query (products with no sale_items)
CREATE INDEX IF NOT EXISTS idx_products_biz_deleted_stock ON products(business_id, deleted_at, stock_quantity);

-- Index for category breakdown query
CREATE INDEX IF NOT EXISTS idx_categories_biz ON categories(business_id, id);
