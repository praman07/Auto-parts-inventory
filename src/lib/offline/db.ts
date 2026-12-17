"use client";

import Dexie, { type Table } from "dexie";

export interface LocalProduct {
  id: string;
  businessId: string;
  name: string;
  sku: string | null;
  sellingPriceMinor: number;
  stockQuantity: number;
  isStaleCache?: boolean;
  version: number;
  updatedAt: string;
}

export interface LocalBarcode {
  id: string;
  businessId: string;
  productId: string;
  barcode: string;
  symbology: string;
  isPrimary: number;
}

export interface LocalCategory {
  id: string;
  businessId: string;
  name: string;
}

export interface LocalCustomer {
  id: string;
  businessId: string;
  name: string;
  phone: string | null;
}

export interface LocalSupplier {
  id: string;
  businessId: string;
  name: string;
  phone: string | null;
}

export interface LocalSale {
  id: string;
  businessId: string;
  totalAmountMinor: number;
  status: "pending_sync" | "completed" | "conflict";
  createdAt: string;
}

export type OutboxStatus = "pending" | "syncing" | "synced" | "failed" | "conflict";

export interface OutboxOperation {
  seq?: number;
  operationId: string;
  idempotencyKey: string;
  businessId: string;
  userId: string;
  entityType: "sale" | "stock_movement" | "customer";
  entityId: string;
  operationType: "sale.create" | "stock.adjust" | "customer.create";
  payload: Record<string, unknown>;
  clientTimestamp: string;
  schemaVersion: number;
  status: OutboxStatus;
  retryCount: number;
  nextRetryAt?: string;
  lastAttemptAt?: string;
  lastError?: string;
}

export interface SyncMeta {
  key: string;
  value: string;
}

export class WorkshopOfflineDB extends Dexie {
  products!: Table<LocalProduct, string>;
  barcodes!: Table<LocalBarcode, string>;
  categories!: Table<LocalCategory, string>;
  customers!: Table<LocalCustomer, string>;
  suppliers!: Table<LocalSupplier, string>;
  sales!: Table<LocalSale, string>;
  outbox!: Table<OutboxOperation, number>;
  syncMeta!: Table<SyncMeta, string>;

  constructor() {
    super("bhogal_workshop_offline_v1");
    this.version(1).stores({
      products: "&id, businessId, sku, updatedAt",
      barcodes: "&id, [businessId+barcode], productId",
      categories: "&id, businessId",
      customers: "&id, businessId, phone",
      suppliers: "&id, businessId",
      sales: "&id, businessId, createdAt",
      outbox: "++seq, &operationId, idempotencyKey, businessId, status, createdAt",
      syncMeta: "&key",
    });
  }

  async clearBusinessData(businessId: string): Promise<void> {
    await this.transaction(
      "rw",
      [this.products, this.barcodes, this.categories, this.customers, this.suppliers, this.sales, this.outbox, this.syncMeta],
      async () => {
        await this.products.where("businessId").equals(businessId).delete();
        await this.barcodes.where("businessId").equals(businessId).delete();
        await this.categories.where("businessId").equals(businessId).delete();
        await this.customers.where("businessId").equals(businessId).delete();
        await this.suppliers.where("businessId").equals(businessId).delete();
        await this.sales.where("businessId").equals(businessId).delete();
        await this.outbox.where("businessId").equals(businessId).delete();
        await this.syncMeta.delete(`lastSyncedAt:${businessId}`);
      }
    );
  }

  async clearAllLocalData(): Promise<void> {
    await this.delete();
  }
}

export const offlineDb = new WorkshopOfflineDB();
