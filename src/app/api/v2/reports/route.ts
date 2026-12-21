import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "reports.read");
  if (errorResponse) return errorResponse;

  const range = new URL(request.url).searchParams.get("range") || "month";
  const now = new Date();
  let since = "1970-01-01T00:00:00.000Z";
  if (range === "today") {
    since = `${now.toISOString().slice(0, 10)}T00:00:00.000Z`;
  } else if (range === "week") {
    const d = new Date(now.getTime() - 7 * 86400_000);
    since = d.toISOString();
  } else if (range === "month") {
    since = `${now.toISOString().slice(0, 7)}-01T00:00:00.000Z`;
  }

  const [salesAgg, prodAgg, topProds, recentSales] = await db.batch([
    db
      .prepare(
        `SELECT COUNT(*) AS orderCount, COALESCE(SUM(total_amount_minor), 0) AS revenueMinor
         FROM sales
         WHERE business_id = ? AND status = 'completed' AND created_at >= ?`
      )
      .bind(ctx.businessId, since),
    db
      .prepare(
        `SELECT COUNT(*) AS totalProducts,
                COALESCE(SUM(cost_price_minor * stock_quantity), 0) AS stockValueMinor,
                SUM(CASE WHEN stock_quantity <= low_stock_threshold THEN 1 ELSE 0 END) AS alertsCount
         FROM products
         WHERE business_id = ? AND deleted_at IS NULL`
      )
      .bind(ctx.businessId),
    db
      .prepare(
        `SELECT p.id, p.name, p.sku, SUM(si.quantity) AS unitsSold, SUM(si.subtotal_minor) AS revenueMinor
         FROM sale_items si
         INNER JOIN sales s ON s.id = si.sale_id AND s.business_id = si.business_id
         INNER JOIN products p ON p.id = si.product_id AND p.business_id = si.business_id
         WHERE si.business_id = ? AND s.status = 'completed' AND s.created_at >= ?
         GROUP BY p.id, p.name, p.sku
         ORDER BY unitsSold DESC
         LIMIT 10`
      )
      .bind(ctx.businessId, since),
    db
      .prepare(
        `SELECT id, total_amount_minor, status, created_at
         FROM sales
         WHERE business_id = ? AND created_at >= ?
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .bind(ctx.businessId, since),
  ]);

  const sRow = (salesAgg.results?.[0] as { orderCount?: number; revenueMinor?: number } | undefined) ?? {};
  const pRow = (prodAgg.results?.[0] as { totalProducts?: number; stockValueMinor?: number; alertsCount?: number } | undefined) ?? {};

  return NextResponse.json({
    data: {
      totalRevenue: Number(sRow.revenueMinor ?? 0) / 100,
      orderCount: Number(sRow.orderCount ?? 0),
      stockValue: Number(pRow.stockValueMinor ?? 0) / 100,
      totalProducts: Number(pRow.totalProducts ?? 0),
      alertsCount: Number(pRow.alertsCount ?? 0),
      topProducts: (topProds.results ?? []).map((r: any) => ({
        id: r.id,
        name: r.name,
        sku: r.sku,
        unitsSold: Number(r.unitsSold ?? 0),
        revenue: Number(r.revenueMinor ?? 0) / 100,
      })),
      recentSales: (recentSales.results ?? []).map((s: any) => ({
        id: s.id,
        total: Number(s.total_amount_minor ?? 0) / 100,
        status: s.status,
        created_at: s.created_at,
      })),
    },
  });
}
