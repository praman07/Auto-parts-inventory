import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { requirePermission } from "../rbac";
import type { TenantContext } from "../tenant-context";

export class TransactionError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "TransactionError";
    this.status = status;
  }
}

export interface StockAdjustmentInput {
  productId: string;
  quantityDelta: number;
  type: "purchase" | "adjustment" | "return";
  notes?: string;
  idempotencyKey: string;
}

export interface SaleItemInput {
  productId: string;
  quantity: number;
}

export interface CreateSaleInput {
  items: SaleItemInput[];
  customerId?: string | null;
  idempotencyKey: string;
}

export interface CancelSaleInput {
  saleId: string;
  reason?: string;
  idempotencyKey: string;
}

async function findExistingSyncResult<T>(
  db: D1Database,
  businessId: string,
  idempotencyKey: string
): Promise<T | null> {
  const row = await db
    .prepare(
      `SELECT result_json FROM sync_operations WHERE business_id = ? AND idempotency_key = ? LIMIT 1`
    )
    .bind(businessId, idempotencyKey)
    .first<{ result_json: string | null }>();

  if (!row) return null;
  return row.result_json ? (JSON.parse(row.result_json) as T) : ({} as T);
}

export async function adjustStockAtomic(
  db: D1Database,
  ctx: TenantContext,
  input: StockAdjustmentInput
) {
  requirePermission(ctx, "inventory.update");

  if (!input.idempotencyKey || input.quantityDelta === 0 || !Number.isInteger(input.quantityDelta)) {
    throw new TransactionError("Invalid quantityDelta or idempotencyKey", 400);
  }

  const cached = await findExistingSyncResult<{ productId: string; newStock: number }>(
    db,
    ctx.businessId,
    input.idempotencyKey
  );
  if (cached) return { ...cached, deduplicated: true };

  const product = await db
    .prepare(`SELECT id, stock_quantity FROM products WHERE id = ? AND business_id = ? LIMIT 1`)
    .bind(input.productId, ctx.businessId)
    .first<{ id: string; stock_quantity: number }>();

  if (!product) {
    throw new TransactionError("Product not found", 404);
  }

  if (product.stock_quantity + input.quantityDelta < 0) {
    throw new TransactionError("Insufficient stock for adjustment", 409);
  }

  const movementId = crypto.randomUUID();
  const syncId = crypto.randomUUID();
  const newStock = product.stock_quantity + input.quantityDelta;
  const resultPayload = { productId: input.productId, newStock };

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `UPDATE products
         SET stock_quantity = stock_quantity + ?,
             version = version + 1,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND business_id = ? AND (stock_quantity + ?) >= 0`
      )
      .bind(input.quantityDelta, input.productId, ctx.businessId, input.quantityDelta),
    db
      .prepare(
        `INSERT INTO stock_movements (id, business_id, product_id, type, quantity, notes, user_id, idempotency_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        movementId,
        ctx.businessId,
        input.productId,
        input.type,
        input.quantityDelta,
        input.notes ?? null,
        ctx.userId,
        input.idempotencyKey
      ),
    db
      .prepare(
        `INSERT INTO sync_operations (id, business_id, idempotency_key, entity_type, entity_id, operation_type, status, result_json, client_timestamp)
         VALUES (?, ?, ?, 'product', ?, ?, 'applied', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
      )
      .bind(
        syncId,
        ctx.businessId,
        input.idempotencyKey,
        input.productId,
        input.type,
        JSON.stringify(resultPayload)
      ),
  ];

  const batchResults = await db.batch(statements);
  if ((batchResults[0]?.meta?.changes ?? 0) === 0) {
    throw new TransactionError("Concurrent stock conflict or insufficient stock", 409);
  }

  // Bump cache version to invalidate product list caches for this business
  await db
    .prepare(
      `INSERT INTO sync_meta (key, value) VALUES ('products_cache_version:${ctx.businessId}', '1')
       ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
    )
    .run();

  return { ...resultPayload, deduplicated: false };
}

export async function createSaleAtomic(
  db: D1Database,
  ctx: TenantContext,
  input: CreateSaleInput
) {
  requirePermission(ctx, "sales.create");

  if (!input.idempotencyKey || !input.items?.length) {
    throw new TransactionError("Items and idempotencyKey are required", 400);
  }

  const cached = await findExistingSyncResult<{ saleId: string; totalAmountMinor: number }>(
    db,
    ctx.businessId,
    input.idempotencyKey
  );
  if (cached) return { ...cached, deduplicated: true };

  // Fetch authoritative prices & stock for all requested products within this business
  const saleId = crypto.randomUUID();
  const syncId = crypto.randomUUID();
  let totalAmountMinor = 0;

  const statements: D1PreparedStatement[] = [];
  const itemRows: Array<{
    productId: string;
    quantity: number;
    unitPriceMinor: number;
    subtotalMinor: number;
  }> = [];

  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new TransactionError("Item quantity must be a positive integer", 400);
    }

    const product = await db
      .prepare(
        `SELECT id, selling_price_minor, stock_quantity FROM products WHERE id = ? AND business_id = ? LIMIT 1`
      )
      .bind(item.productId, ctx.businessId)
      .first<{ id: string; selling_price_minor: number; stock_quantity: number }>();

    if (!product) {
      throw new TransactionError(`Product ${item.productId} not found`, 404);
    }
    if (product.stock_quantity < item.quantity) {
      throw new TransactionError(`Insufficient stock for product ${item.productId}`, 409);
    }

    const subtotalMinor = product.selling_price_minor * item.quantity;
    totalAmountMinor += subtotalMinor;
    itemRows.push({
      productId: product.id,
      quantity: item.quantity,
      unitPriceMinor: product.selling_price_minor,
      subtotalMinor,
    });
  }

  statements.push(
    db
      .prepare(
        `INSERT INTO sales (id, business_id, user_id, customer_id, total_amount_minor, status, idempotency_key)
         VALUES (?, ?, ?, ?, ?, 'completed', ?)`
      )
      .bind(saleId, ctx.businessId, ctx.userId, input.customerId ?? null, totalAmountMinor, input.idempotencyKey)
  );

  for (const row of itemRows) {
    statements.push(
      db
        .prepare(
          `INSERT INTO sale_items (id, business_id, sale_id, product_id, quantity, unit_price_minor, subtotal_minor)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(crypto.randomUUID(), ctx.businessId, saleId, row.productId, row.quantity, row.unitPriceMinor, row.subtotalMinor),
      db
        .prepare(
          `INSERT INTO stock_movements (id, business_id, product_id, type, quantity, reference_id, notes, user_id)
           VALUES (?, ?, ?, 'sale', ?, ?, ?, ?)`
        )
        .bind(crypto.randomUUID(), ctx.businessId, row.productId, -row.quantity, saleId, `Sale ${saleId}`, ctx.userId),
      db
        .prepare(
          `UPDATE products
           SET stock_quantity = stock_quantity - ?,
               version = version + 1,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND business_id = ? AND stock_quantity >= ?`
        )
        .bind(row.quantity, row.productId, ctx.businessId, row.quantity)
    );
  }

  const resultPayload = { saleId, totalAmountMinor };
  statements.push(
    db
      .prepare(
        `INSERT INTO sync_operations (id, business_id, idempotency_key, entity_type, entity_id, operation_type, status, result_json, client_timestamp)
         VALUES (?, ?, ?, 'sale', ?, 'sale.create', 'applied', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
      )
      .bind(syncId, ctx.businessId, input.idempotencyKey, saleId, JSON.stringify(resultPayload))
  );

  await db.batch(statements);
  // Bump cache version to invalidate product list caches for this business
  await db
    .prepare(
      `INSERT INTO sync_meta (key, value) VALUES ('products_cache_version:${ctx.businessId}', '1')
       ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
    )
    .run();
  return { ...resultPayload, deduplicated: false };
}

export async function cancelSaleAtomic(
  db: D1Database,
  ctx: TenantContext,
  input: CancelSaleInput
) {
  requirePermission(ctx, "sales.refund");

  if (!input.idempotencyKey || !input.saleId) {
    throw new TransactionError("saleId and idempotencyKey are required", 400);
  }

  const cached = await findExistingSyncResult<{ saleId: string; status: string }>(
    db,
    ctx.businessId,
    input.idempotencyKey
  );
  if (cached) return { ...cached, deduplicated: true };

  const sale = await db
    .prepare(`SELECT id, status FROM sales WHERE id = ? AND business_id = ? LIMIT 1`)
    .bind(input.saleId, ctx.businessId)
    .first<{ id: string; status: string }>();

  if (!sale) throw new TransactionError("Sale not found", 404);
  if (sale.status !== "completed") {
    throw new TransactionError(`Sale already ${sale.status}`, 409);
  }

  const itemsRes = await db
    .prepare(`SELECT product_id, quantity FROM sale_items WHERE sale_id = ? AND business_id = ?`)
    .bind(input.saleId, ctx.businessId)
    .all<{ product_id: string; quantity: number }>();

  const statements: D1PreparedStatement[] = [
    db
      .prepare(`UPDATE sales SET status = 'cancelled' WHERE id = ? AND business_id = ? AND status = 'completed'`)
      .bind(input.saleId, ctx.businessId),
  ];

  for (const item of itemsRes.results ?? []) {
    statements.push(
      db
        .prepare(
          `INSERT INTO stock_movements (id, business_id, product_id, type, quantity, reference_id, notes, user_id)
           VALUES (?, ?, ?, 'cancellation', ?, ?, ?, ?)`
        )
        .bind(
          crypto.randomUUID(),
          ctx.businessId,
          item.product_id,
          item.quantity,
          input.saleId,
          input.reason ?? `Cancelled sale ${input.saleId}`,
          ctx.userId
        ),
      db
        .prepare(
          `UPDATE products
           SET stock_quantity = stock_quantity + ?,
               version = version + 1,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND business_id = ?`
        )
        .bind(item.quantity, item.product_id, ctx.businessId)
    );
  }

  const resultPayload = { saleId: input.saleId, status: "cancelled" };
  statements.push(
    db
      .prepare(
        `INSERT INTO sync_operations (id, business_id, idempotency_key, entity_type, entity_id, operation_type, status, result_json, client_timestamp)
         VALUES (?, ?, ?, 'sale', ?, 'sale.cancel', 'applied', ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
      )
      .bind(crypto.randomUUID(), ctx.businessId, input.idempotencyKey, input.saleId, JSON.stringify(resultPayload))
  );

  await db.batch(statements);
  // Bump cache version to invalidate product list caches for this business
  await db
    .prepare(
      `INSERT INTO sync_meta (key, value) VALUES ('products_cache_version:${ctx.businessId}', '1')
       ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
    )
    .run();
  return { ...resultPayload, deduplicated: false };
}
