import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const res = await db
    .prepare(
      `SELECT sm.id, sm.product_id, sm.type, sm.quantity, sm.reference_id, sm.notes, sm.created_at,
              p.name AS product_name, p.sku AS product_sku,
              u.name AS user_name
       FROM stock_movements sm
       INNER JOIN products p ON p.id = sm.product_id AND p.business_id = sm.business_id
       LEFT JOIN user u ON u.id = sm.user_id
       WHERE sm.business_id = ?
       ORDER BY sm.created_at DESC
       LIMIT 200`
    )
    .bind(ctx.businessId)
    .all();

  return NextResponse.json({ data: res.results ?? [] });
}
