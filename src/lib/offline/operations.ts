"use client";

import { offlineDb, type LocalProduct, type OutboxOperation } from "./db";

export async function getLocalProducts(businessId: string): Promise<LocalProduct[]> {
  return offlineDb.products.where("businessId").equals(businessId).toArray();
}

export async function lookupLocalBarcode(
  businessId: string,
  barcode: string
): Promise<LocalProduct | null> {
  const mapping = await offlineDb.barcodes
    .where("[businessId+barcode]")
    .equals([businessId, barcode.trim()])
    .first();
  if (!mapping) return null;
  const product = await offlineDb.products.get(mapping.productId);
  return product && product.businessId === businessId ? product : null;
}

export async function queueOfflineSale(params: {
  businessId: string;
  userId: string;
  items: Array<{ productId: string; quantity: number; unitPriceMinor: number }>;
  customerId?: string | null;
}): Promise<OutboxOperation> {
  const saleId = crypto.randomUUID();
  const operationId = crypto.randomUUID();
  const idempotencyKey = crypto.randomUUID();
  const now = new Date().toISOString();
  const totalAmountMinor = params.items.reduce(
    (sum, item) => sum + item.unitPriceMinor * item.quantity,
    0
  );

  const op: OutboxOperation = {
    operationId,
    idempotencyKey,
    businessId: params.businessId,
    userId: params.userId,
    entityType: "sale",
    entityId: saleId,
    operationType: "sale.create",
    payload: {
      customerId: params.customerId ?? null,
      items: params.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    },
    clientTimestamp: now,
    schemaVersion: 1,
    status: "pending",
    retryCount: 0,
  };

  await offlineDb.transaction("rw", offlineDb.sales, offlineDb.outbox, async () => {
    await offlineDb.sales.put({
      id: saleId,
      businessId: params.businessId,
      totalAmountMinor,
      status: "pending_sync",
      createdAt: now,
    });
    await offlineDb.outbox.add(op);
  });

  return op;
}

export async function queueOfflineStockAdjustment(params: {
  businessId: string;
  userId: string;
  productId: string;
  quantityDelta: number;
  type: "purchase" | "adjustment" | "return";
  notes?: string;
}): Promise<OutboxOperation> {
  const op: OutboxOperation = {
    operationId: crypto.randomUUID(),
    idempotencyKey: crypto.randomUUID(),
    businessId: params.businessId,
    userId: params.userId,
    entityType: "stock_movement",
    entityId: params.productId,
    operationType: "stock.adjust",
    payload: {
      productId: params.productId,
      quantityDelta: params.quantityDelta,
      type: params.type,
      notes: params.notes,
    },
    clientTimestamp: new Date().toISOString(),
    schemaVersion: 1,
    status: "pending",
    retryCount: 0,
  };

  await offlineDb.outbox.add(op);
  return op;
}
