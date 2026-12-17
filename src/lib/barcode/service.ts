import type { D1Database } from "@cloudflare/workers-types";
import { requirePermission } from "../rbac";
import type { TenantContext } from "../tenant-context";
import { validateBarcode, type BarcodeSymbology } from "./validator";

export class BarcodeError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "BarcodeError";
    this.status = status;
  }
}

export interface ProductBarcodeRecord {
  id: string;
  business_id: string;
  product_id: string;
  barcode: string;
  symbology: BarcodeSymbology;
  is_primary: number;
  created_at: string;
}

/**
 * Generates an unpredictable internal Code 128 value (prefix INT- + 10 base32 chars).
 * Never uses sequential DB IDs and never masquerades as a GS1 GTIN.
 */
export function generateInternalCode128Value(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `INT-${hex}`;
}

export class BarcodeService {
  constructor(
    private readonly db: D1Database,
    private readonly ctx: TenantContext
  ) {}

  private async assertProductOwned(productId: string): Promise<void> {
    const prod = await this.db
      .prepare(`SELECT id FROM products WHERE id = ? AND business_id = ? LIMIT 1`)
      .bind(productId, this.ctx.businessId)
      .first<{ id: string }>();
    if (!prod) throw new BarcodeError("Product not found", 404);
  }

  async listForProduct(productId: string): Promise<ProductBarcodeRecord[]> {
    requirePermission(this.ctx, "inventory.read");
    await this.assertProductOwned(productId);
    const res = await this.db
      .prepare(
        `SELECT id, business_id, product_id, barcode, symbology, is_primary, created_at
         FROM product_barcodes
         WHERE business_id = ? AND product_id = ?
         ORDER BY is_primary DESC, created_at ASC`
      )
      .bind(this.ctx.businessId, productId)
      .all<ProductBarcodeRecord>();
    return res.results ?? [];
  }

  async generateForProduct(productId: string, setPrimary = false): Promise<ProductBarcodeRecord> {
    requirePermission(this.ctx, "inventory.create");
    await this.assertProductOwned(productId);

    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateInternalCode128Value();
      try {
        return await this.assignBarcode(productId, candidate, "CODE-128", setPrimary);
      } catch (err) {
        if (err instanceof BarcodeError && err.status === 409) {
          continue;
        }
        throw err;
      }
    }
    throw new BarcodeError("Failed to generate unique barcode after retries", 500);
  }

  async assignBarcode(
    productId: string,
    rawBarcode: string,
    symbology: BarcodeSymbology,
    setPrimary = false
  ): Promise<ProductBarcodeRecord> {
    requirePermission(this.ctx, "inventory.create");
    await this.assertProductOwned(productId);

    const check = validateBarcode(rawBarcode, symbology);
    if (!check.valid) {
      throw new BarcodeError(check.error ?? "Invalid barcode", 400);
    }

    const existing = await this.db
      .prepare(`SELECT product_id FROM product_barcodes WHERE business_id = ? AND barcode = ? LIMIT 1`)
      .bind(this.ctx.businessId, check.normalized)
      .first<{ product_id: string }>();

    if (existing) {
      throw new BarcodeError("Barcode already assigned to a product in this business", 409);
    }

    const id = crypto.randomUUID();
    const statements = [];
    if (setPrimary) {
      statements.push(
        this.db
          .prepare(`UPDATE product_barcodes SET is_primary = 0 WHERE business_id = ? AND product_id = ?`)
          .bind(this.ctx.businessId, productId)
      );
    }
    statements.push(
      this.db
        .prepare(
          `INSERT INTO product_barcodes (id, business_id, product_id, barcode, symbology, is_primary)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(id, this.ctx.businessId, productId, check.normalized, symbology, setPrimary ? 1 : 0)
    );

    await this.db.batch(statements);
    return {
      id,
      business_id: this.ctx.businessId,
      product_id: productId,
      barcode: check.normalized,
      symbology,
      is_primary: setPrimary ? 1 : 0,
      created_at: new Date().toISOString(),
    };
  }

  async updateBarcode(
    productId: string,
    barcodeId: string,
    rawBarcode: string,
    symbology: BarcodeSymbology
  ): Promise<void> {
    requirePermission(this.ctx, "inventory.update");
    await this.assertProductOwned(productId);

    const check = validateBarcode(rawBarcode, symbology);
    if (!check.valid) {
      throw new BarcodeError(check.error ?? "Invalid barcode", 400);
    }

    const res = await this.db
      .prepare(
        `UPDATE product_barcodes
         SET barcode = ?, symbology = ?
         WHERE id = ? AND business_id = ? AND product_id = ?`
      )
      .bind(check.normalized, symbology, barcodeId, this.ctx.businessId, productId)
      .run();

    if ((res.meta?.changes ?? 0) === 0) {
      throw new BarcodeError("Barcode not found", 404);
    }
  }

  async setPrimary(productId: string, barcodeId: string): Promise<void> {
    requirePermission(this.ctx, "inventory.update");
    await this.assertProductOwned(productId);

    const target = await this.db
      .prepare(`SELECT id FROM product_barcodes WHERE id = ? AND business_id = ? AND product_id = ? LIMIT 1`)
      .bind(barcodeId, this.ctx.businessId, productId)
      .first<{ id: string }>();
    if (!target) throw new BarcodeError("Barcode not found", 404);

    await this.db.batch([
      this.db
        .prepare(`UPDATE product_barcodes SET is_primary = 0 WHERE business_id = ? AND product_id = ?`)
        .bind(this.ctx.businessId, productId),
      this.db
        .prepare(`UPDATE product_barcodes SET is_primary = 1 WHERE id = ? AND business_id = ?`)
        .bind(barcodeId, this.ctx.businessId),
    ]);
  }

  async deleteBarcode(productId: string, barcodeId: string): Promise<void> {
    requirePermission(this.ctx, "inventory.delete");
    const res = await this.db
      .prepare(`DELETE FROM product_barcodes WHERE id = ? AND business_id = ? AND product_id = ?`)
      .bind(barcodeId, this.ctx.businessId, productId)
      .run();
    if ((res.meta?.changes ?? 0) === 0) {
      throw new BarcodeError("Barcode not found", 404);
    }
  }
}
