import { TenantScopedRepository } from "./base";

export interface ProductRecord {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  supplier_id: string | null;
  sku: string | null;
  part_number: string | null;
  cost_price_minor: number;
  selling_price_minor: number;
  stock_quantity: number;
  low_stock_threshold: number;
  is_universal: number;
  image_r2_key: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export class ProductRepository extends TenantScopedRepository {
  async list(limit = 50, offset = 0): Promise<ProductRecord[]> {
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const safeOffset = Math.max(0, offset);
    const res = await this.db
      .prepare(
        `SELECT id, business_id, name, description, category_id, subcategory_id, supplier_id,
                sku, part_number, cost_price_minor, selling_price_minor, stock_quantity,
                low_stock_threshold, is_universal, image_r2_key, version, created_at, updated_at
         FROM products
         WHERE business_id = ? AND deleted_at IS NULL
         ORDER BY updated_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(this.businessId, safeLimit, safeOffset)
      .all<ProductRecord>();
    return res.results ?? [];
  }

  async getById(id: string): Promise<ProductRecord | null> {
    return this.db
      .prepare(
        `SELECT id, business_id, name, description, category_id, subcategory_id, supplier_id,
                sku, part_number, cost_price_minor, selling_price_minor, stock_quantity,
                low_stock_threshold, is_universal, image_r2_key, version, created_at, updated_at
         FROM products
         WHERE id = ? AND business_id = ? AND deleted_at IS NULL
         LIMIT 1`
      )
      .bind(id, this.businessId)
      .first<ProductRecord>();
  }

  async getByBarcode(barcode: string): Promise<ProductRecord | null> {
    return this.db
      .prepare(
        `SELECT p.id, p.business_id, p.name, p.description, p.category_id, p.subcategory_id,
                p.supplier_id, p.sku, p.part_number, p.cost_price_minor, p.selling_price_minor,
                p.stock_quantity, p.low_stock_threshold, p.is_universal, p.image_r2_key,
                p.version, p.created_at, p.updated_at
         FROM product_barcodes pb
         INNER JOIN products p ON p.id = pb.product_id AND p.business_id = pb.business_id
         WHERE pb.business_id = ? AND pb.barcode = ? AND p.deleted_at IS NULL
         LIMIT 1`
      )
      .bind(this.businessId, barcode)
      .first<ProductRecord>();
  }

  async create(input: {
    id: string;
    name: string;
    sku?: string | null;
    costPriceMinor: number;
    sellingPriceMinor: number;
    stockQuantity?: number;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO products (id, business_id, name, sku, cost_price_minor, selling_price_minor, stock_quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        input.id,
        this.businessId,
        input.name,
        input.sku ?? null,
        input.costPriceMinor,
        input.sellingPriceMinor,
        input.stockQuantity ?? 0
      )
      .run();
  }

  async update(
    id: string,
    fields: { name?: string; sellingPriceMinor?: number; lowStockThreshold?: number }
  ): Promise<boolean> {
    const res = await this.db
      .prepare(
        `UPDATE products
         SET name = COALESCE(?, name),
             selling_price_minor = COALESCE(?, selling_price_minor),
             low_stock_threshold = COALESCE(?, low_stock_threshold),
             version = version + 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND business_id = ?`
      )
      .bind(
        fields.name ?? null,
        fields.sellingPriceMinor ?? null,
        fields.lowStockThreshold ?? null,
        id,
        this.businessId
      )
      .run();
    return (res.meta?.changes ?? 0) > 0;
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db
      .prepare(
        `UPDATE products
         SET deleted_at = COALESCE(deleted_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
             updated_at = CASE WHEN deleted_at IS NULL THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ELSE updated_at END,
             version = CASE WHEN deleted_at IS NULL THEN version + 1 ELSE version END
         WHERE id = ? AND business_id = ?`
      )
      .bind(id, this.businessId)
      .run();
    return (res.meta?.changes ?? 0) > 0;
  }
}
