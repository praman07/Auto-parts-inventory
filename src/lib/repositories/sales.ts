import { TenantScopedRepository } from "./base";

export interface SaleRecord {
  id: string;
  business_id: string;
  user_id: string | null;
  customer_id: string | null;
  total_amount_minor: number;
  status: string;
  idempotency_key: string | null;
  created_at: string;
}

export class SalesRepository extends TenantScopedRepository {
  async list(limit = 50, offset = 0): Promise<SaleRecord[]> {
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const safeOffset = Math.max(0, offset);
    const res = await this.db
      .prepare(
        `SELECT id, business_id, user_id, customer_id, total_amount_minor, status, idempotency_key, created_at
         FROM sales
         WHERE business_id = ?
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(this.businessId, safeLimit, safeOffset)
      .all<SaleRecord>();
    return res.results ?? [];
  }

  async getById(id: string): Promise<SaleRecord | null> {
    return this.db
      .prepare(
        `SELECT id, business_id, user_id, customer_id, total_amount_minor, status, idempotency_key, created_at
         FROM sales
         WHERE id = ? AND business_id = ?
         LIMIT 1`
      )
      .bind(id, this.businessId)
      .first<SaleRecord>();
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<SaleRecord | null> {
    return this.db
      .prepare(
        `SELECT id, business_id, user_id, customer_id, total_amount_minor, status, idempotency_key, created_at
         FROM sales
         WHERE business_id = ? AND idempotency_key = ?
         LIMIT 1`
      )
      .bind(this.businessId, idempotencyKey)
      .first<SaleRecord>();
  }
}
