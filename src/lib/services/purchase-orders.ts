import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { requirePermission } from "../rbac";
import type { TenantContext } from "../tenant-context";
import { TransactionError } from "./inventory-transactions";

export const MAX_PO_ITEM_QUANTITY = 100_000;

export interface ScanOrderItemInput {
  productId: string;
  barcode?: string | null;
  quantity: number;
}

export interface CreatePurchaseOrderInput {
  sourceSessionId: string;
  supplierId?: string | null;
  notes?: string | null;
  items: ScanOrderItemInput[];
}

export interface CreatedPurchaseOrderResult {
  id: string;
  orderNumber: string;
  sourceSessionId: string;
  status: "draft";
  totalCostMinor: number;
  itemCount: number;
  deduplicated?: boolean;
}

async function fetchExistingOrderResult(
  db: D1Database,
  businessId: string,
  sessionId: string
): Promise<CreatedPurchaseOrderResult | null> {
  const existing = await db
    .prepare(
      `SELECT id, order_number AS orderNumber, source_session_id AS sourceSessionId,
              status, total_cost_minor AS totalCostMinor
       FROM purchase_orders
       WHERE business_id = ? AND source_session_id = ?
       LIMIT 1`
    )
    .bind(businessId, sessionId)
    .first<{
      id: string;
      orderNumber: string;
      sourceSessionId: string;
      status: "draft";
      totalCostMinor: number;
    }>();

  if (!existing) return null;

  const countRow = await db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM purchase_order_items
       WHERE business_id = ? AND purchase_order_id = ?`
    )
    .bind(businessId, existing.id)
    .first<{ cnt: number }>();

  return {
    ...existing,
    itemCount: Number(countRow?.cnt ?? 0),
    deduplicated: true,
  };
}

/**
 * Generates a draft Purchase Order from a barcode scanning session.
 * - Tenant-scoped via ctx.businessId
 * - Requires suppliers.write permission
 * - Merges duplicate productId lines server-side
 * - Validates max quantity & safe integer minor-unit arithmetic
 * - Verifies supplied barcode ownership against product_barcodes (preserves leading zeros)
 * - Idempotent per (business_id, source_session_id) with accurate persisted itemCount
 * - Does NOT mutate inventory stock (stock increases only when received)
 */
export async function createPurchaseOrderFromScanSession(
  db: D1Database,
  ctx: TenantContext,
  input: CreatePurchaseOrderInput
): Promise<CreatedPurchaseOrderResult> {
  requirePermission(ctx, "suppliers.write");

  const sessionId = input.sourceSessionId?.trim();
  if (!sessionId) {
    throw new TransactionError("sourceSessionId is required", 400);
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new TransactionError("At least one scanned item is required", 400);
  }

  // Idempotency check: same business + same scan session returns original order & persisted count
  const existing = await fetchExistingOrderResult(db, ctx.businessId, sessionId);
  if (existing) {
    return existing;
  }

  // Validate supplier belongs to tenant if specified
  if (input.supplierId) {
    const sup = await db
      .prepare(`SELECT id FROM suppliers WHERE id = ? AND business_id = ? LIMIT 1`)
      .bind(input.supplierId, ctx.businessId)
      .first<{ id: string }>();
    if (!sup) {
      throw new TransactionError("Supplier not found for this business", 404);
    }
  }

  // Merge duplicate product lines server-side with quantity & overflow validation
  const merged = new Map<string, { quantity: number; barcode: string | null }>();
  for (const item of input.items) {
    if (
      !item.productId ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > MAX_PO_ITEM_QUANTITY
    ) {
      throw new TransactionError(
        `Invalid product or quantity (must be 1..${MAX_PO_ITEM_QUANTITY})`,
        400
      );
    }
    const normalizedBarcode =
      typeof item.barcode === "string" && item.barcode.trim().length > 0
        ? item.barcode.trim()
        : null;
    const prev = merged.get(item.productId);
    if (prev) {
      const nextQty = prev.quantity + item.quantity;
      if (!Number.isSafeInteger(nextQty) || nextQty > MAX_PO_ITEM_QUANTITY) {
        throw new TransactionError(
          `Merged quantity for product exceeds limit (${MAX_PO_ITEM_QUANTITY})`,
          400
        );
      }
      prev.quantity = nextQty;
      if (!prev.barcode && normalizedBarcode) prev.barcode = normalizedBarcode;
    } else {
      merged.set(item.productId, {
        quantity: item.quantity,
        barcode: normalizedBarcode,
      });
    }
  }

  // Fetch authoritative product records, costs & barcodes from D1
  const resolvedLines: Array<{
    productId: string;
    productName: string;
    barcode: string | null;
    quantity: number;
    unitCostMinor: number;
    lineTotalMinor: number;
  }> = [];

  let totalCostMinor = 0;

  for (const [productId, line] of merged.entries()) {
    const prod = await db
      .prepare(
        `SELECT id, name, cost_price_minor
         FROM products
         WHERE id = ? AND business_id = ? AND deleted_at IS NULL
         LIMIT 1`
      )
      .bind(productId, ctx.businessId)
      .first<{ id: string; name: string; cost_price_minor: number }>();

    if (!prod) {
      throw new TransactionError(`Product ${productId} not found`, 404);
    }

    // Verify barcode ownership against product_barcodes (never trust spoofed barcode strings)
    let verifiedBarcode: string | null = null;
    if (line.barcode) {
      const owned = await db
        .prepare(
          `SELECT barcode
           FROM product_barcodes
           WHERE business_id = ? AND product_id = ? AND barcode = ?
           LIMIT 1`
        )
        .bind(ctx.businessId, prod.id, line.barcode)
        .first<{ barcode: string }>();
      if (!owned) {
        throw new TransactionError(
          `Barcode "${line.barcode}" does not belong to product "${prod.name}"`,
          400
        );
      }
      verifiedBarcode = owned.barcode;
    } else {
      const primary = await db
        .prepare(
          `SELECT barcode
           FROM product_barcodes
           WHERE business_id = ? AND product_id = ?
           ORDER BY is_primary DESC, created_at ASC
           LIMIT 1`
        )
        .bind(ctx.businessId, prod.id)
        .first<{ barcode: string }>();
      verifiedBarcode = primary?.barcode ?? null;
    }

    const unitCostMinor = Math.max(0, Number(prod.cost_price_minor ?? 0));
    const lineTotalMinor = unitCostMinor * line.quantity;
    if (
      !Number.isSafeInteger(unitCostMinor) ||
      !Number.isSafeInteger(lineTotalMinor) ||
      !Number.isSafeInteger(totalCostMinor + lineTotalMinor)
    ) {
      throw new TransactionError("Order total exceeds safe integer limits", 400);
    }
    totalCostMinor += lineTotalMinor;

    resolvedLines.push({
      productId: prod.id,
      productName: prod.name,
      barcode: verifiedBarcode,
      quantity: line.quantity,
      unitCostMinor,
      lineTotalMinor,
    });
  }

  const orderId = crypto.randomUUID();
  const shortSuffix = orderId.slice(0, 8).toUpperCase();
  const orderNumber = `PO-${shortSuffix}`;

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO purchase_orders (
           id, business_id, order_number, supplier_id, source_session_id,
           status, total_cost_minor, notes, created_by_user_id
         ) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
      )
      .bind(
        orderId,
        ctx.businessId,
        orderNumber,
        input.supplierId ?? null,
        sessionId,
        totalCostMinor,
        input.notes ?? null,
        ctx.userId
      ),
  ];

  for (const line of resolvedLines) {
    statements.push(
      db
        .prepare(
          `INSERT INTO purchase_order_items (
             id, business_id, purchase_order_id, product_id, barcode,
             product_name, quantity, unit_cost_minor, line_total_minor
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          crypto.randomUUID(),
          ctx.businessId,
          orderId,
          line.productId,
          line.barcode,
          line.productName,
          line.quantity,
          line.unitCostMinor,
          line.lineTotalMinor
        )
    );
  }

  try {
    await db.batch(statements);
  } catch (err) {
    // Handle concurrent duplicate race cleanly on UNIQUE(business_id, source_session_id)
    const retry = await fetchExistingOrderResult(db, ctx.businessId, sessionId);
    if (retry) return retry;
    throw err;
  }

  return {
    id: orderId,
    orderNumber,
    sourceSessionId: sessionId,
    status: "draft",
    totalCostMinor,
    itemCount: resolvedLines.length,
  };
}
