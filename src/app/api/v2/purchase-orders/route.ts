import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { TransactionError } from "@/lib/services/inventory-transactions";
import {
  MAX_PO_ITEM_QUANTITY,
  createPurchaseOrderFromScanSession,
} from "@/lib/services/purchase-orders";

const CreatePOSchema = z.object({
  sourceSessionId: z.string().trim().min(4).max(128),
  supplierId: z.string().trim().min(1).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        barcode: z.string().trim().max(64).nullable().optional(),
        quantity: z.number().int().positive().max(MAX_PO_ITEM_QUANTITY),
      })
    )
    .min(1)
    .max(200),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "suppliers.read");
  if (errorResponse) return errorResponse;

  const res = await db
    .prepare(
      `SELECT id, order_number, supplier_id, source_session_id, status,
              total_cost_minor, notes, created_by_user_id, created_at
       FROM purchase_orders
       WHERE business_id = ?
       ORDER BY created_at DESC
       LIMIT 50`
    )
    .bind(ctx.businessId)
    .all();

  return Response.json({ data: res.results ?? [] });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "suppliers.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = CreatePOSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid purchase order payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await createPurchaseOrderFromScanSession(db, ctx, parsed.data);
    return Response.json(
      { data: result },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof TransactionError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    console.error("[purchase-orders] POST error:", err);
    return Response.json({ error: "Failed to create purchase order" }, { status: 500 });
  }
}
