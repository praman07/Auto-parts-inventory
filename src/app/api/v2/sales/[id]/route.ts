import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "sales.read");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const sale = await db
    .prepare(
      `SELECT s.id, s.total_amount_minor, s.status, s.created_at, s.user_id, s.customer_id,
              c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
              u.name AS staff_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id AND c.business_id = s.business_id
       LEFT JOIN user u ON u.id = s.user_id
       WHERE s.id = ? AND s.business_id = ?
       LIMIT 1`
    )
    .bind(id, ctx.businessId)
    .first();

  if (!sale) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const itemsRes = await db
    .prepare(
      `SELECT si.id, si.product_id, si.quantity, si.unit_price_minor, si.subtotal_minor,
              p.name AS product_name, p.sku AS product_sku
       FROM sale_items si
       LEFT JOIN products p ON p.id = si.product_id AND p.business_id = si.business_id
       WHERE si.sale_id = ? AND si.business_id = ?`
    )
    .bind(id, ctx.businessId)
    .all();

  return NextResponse.json({
    data: {
      ...sale,
      items: itemsRes.results ?? [],
    },
  });
}
