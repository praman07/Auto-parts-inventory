import { TenantScopedRepository } from "./base";

export interface CustomerRecord {
  id: string;
  business_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupplierRecord {
  id: string;
  business_id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  gst_number: string | null;
  created_at: string;
  updated_at: string;
}

export class CustomerRepository extends TenantScopedRepository {
  async list(limit = 50, offset = 0): Promise<CustomerRecord[]> {
    const res = await this.db
      .prepare(
        `SELECT id, business_id, name, phone, email, address, notes, created_at, updated_at
         FROM customers WHERE business_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .bind(this.businessId, Math.min(Math.max(1, limit), 100), Math.max(0, offset))
      .all<CustomerRecord>();
    return res.results ?? [];
  }

  async getById(id: string): Promise<CustomerRecord | null> {
    return this.db
      .prepare(
        `SELECT id, business_id, name, phone, email, address, notes, created_at, updated_at
         FROM customers WHERE id = ? AND business_id = ? LIMIT 1`
      )
      .bind(id, this.businessId)
      .first<CustomerRecord>();
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db
      .prepare(`DELETE FROM customers WHERE id = ? AND business_id = ?`)
      .bind(id, this.businessId)
      .run();
    return (res.meta?.changes ?? 0) > 0;
  }
}

export class SupplierRepository extends TenantScopedRepository {
  async list(limit = 50, offset = 0): Promise<SupplierRecord[]> {
    const res = await this.db
      .prepare(
        `SELECT id, business_id, name, contact_person, phone, email, gst_number, created_at, updated_at
         FROM suppliers WHERE business_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .bind(this.businessId, Math.min(Math.max(1, limit), 100), Math.max(0, offset))
      .all<SupplierRecord>();
    return res.results ?? [];
  }

  async getById(id: string): Promise<SupplierRecord | null> {
    return this.db
      .prepare(
        `SELECT id, business_id, name, contact_person, phone, email, gst_number, created_at, updated_at
         FROM suppliers WHERE id = ? AND business_id = ? LIMIT 1`
      )
      .bind(id, this.businessId)
      .first<SupplierRecord>();
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db
      .prepare(`DELETE FROM suppliers WHERE id = ? AND business_id = ?`)
      .bind(id, this.businessId)
      .run();
    return (res.meta?.changes ?? 0) > 0;
  }
}
