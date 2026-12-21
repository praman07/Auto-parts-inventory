import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "reports.read");
  if (errorResponse) return errorResponse;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const yesterdayPrefix = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
  const monthPrefix = todayPrefix.slice(0, 7);

  const [todayRes, yesterdayRes, monthRes, prodRes, lowStockList, recentSales, fastMoversRes, deadStockRes, catBreakdownRes] =
    await db.batch([
      db
        .prepare(
          `SELECT COALESCE(SUM(total_amount_minor), 0) AS totalMinor
           FROM sales WHERE business_id = ? AND status = 'completed' AND created_at LIKE ?`
        )
        .bind(ctx.businessId, `${todayPrefix}%`),
      db
        .prepare(
          `SELECT COALESCE(SUM(total_amount_minor), 0) AS totalMinor
           FROM sales WHERE business_id = ? AND status = 'completed' AND created_at LIKE ?`
        )
        .bind(ctx.businessId, `${yesterdayPrefix}%`),
      db
        .prepare(
          `SELECT COALESCE(SUM(total_amount_minor), 0) AS totalMinor
           FROM sales WHERE business_id = ? AND status = 'completed' AND created_at LIKE ?`
        )
        .bind(ctx.businessId, `${monthPrefix}%`),
      db
        .prepare(
          `SELECT COUNT(*) AS totalSKUs,
                  COALESCE(SUM(cost_price_minor * stock_quantity), 0) AS inventoryValueMinor,
                  SUM(CASE WHEN stock_quantity <= low_stock_threshold THEN 1 ELSE 0 END) AS lowStockCount
           FROM products WHERE business_id = ? AND deleted_at IS NULL`
        )
        .bind(ctx.businessId),
      db
        .prepare(
          `SELECT name, stock_quantity AS qty
           FROM products
           WHERE business_id = ? AND deleted_at IS NULL AND stock_quantity <= low_stock_threshold
           ORDER BY stock_quantity ASC LIMIT 10`
        )
        .bind(ctx.businessId),
      db
        .prepare(
          `SELECT id, total_amount_minor, created_at AS date
           FROM sales WHERE business_id = ? AND status = 'completed'
           ORDER BY created_at DESC LIMIT 100`
        )
        .bind(ctx.businessId),
      db
        .prepare(
          `SELECT p.name, p.sku, SUM(si.quantity) AS soldQty, SUM(si.subtotal_minor) AS revMinor
           FROM sale_items si
           INNER JOIN sales s ON s.id = si.sale_id AND s.business_id = si.business_id
           INNER JOIN products p ON p.id = si.product_id AND p.business_id = si.business_id
           WHERE si.business_id = ? AND s.status = 'completed'
           GROUP BY p.id, p.name, p.sku
           ORDER BY soldQty DESC LIMIT 5`
        )
        .bind(ctx.businessId),
      db
        .prepare(
          `SELECT p.name, p.sku, p.stock_quantity, p.cost_price_minor
           FROM products p
           WHERE p.business_id = ? AND p.deleted_at IS NULL
             AND NOT EXISTS (
               SELECT 1 FROM sale_items si
               INNER JOIN sales s ON s.id = si.sale_id AND s.business_id = si.business_id
               WHERE si.product_id = p.id AND si.business_id = p.business_id AND s.status = 'completed'
             )
           ORDER BY p.stock_quantity DESC LIMIT 5`
        )
        .bind(ctx.businessId),
      db
        .prepare(
          `SELECT COALESCE(c.name, 'Uncategorized') AS name, COUNT(p.id) AS count,
                  COALESCE(SUM(p.cost_price_minor * p.stock_quantity), 0) AS valueMinor
           FROM products p
           LEFT JOIN categories c ON c.id = p.category_id AND c.business_id = p.business_id
           WHERE p.business_id = ? AND p.deleted_at IS NULL
           GROUP BY c.name`
        )
        .bind(ctx.businessId),
    ]);

  const todaySales = Number((todayRes.results?.[0] as { totalMinor?: number } | undefined)?.totalMinor ?? 0) / 100;
  const yesterdaySales = Number((yesterdayRes.results?.[0] as { totalMinor?: number } | undefined)?.totalMinor ?? 0) / 100;
  const monthRevenue = Number((monthRes.results?.[0] as { totalMinor?: number } | undefined)?.totalMinor ?? 0) / 100;
  const prodRow = (prodRes.results?.[0] as { totalSKUs?: number; inventoryValueMinor?: number; lowStockCount?: number } | undefined) ?? {};
  const allSalesRows = (recentSales.results ?? []) as Array<{ id: string; total_amount_minor: number; date: string }>;

  const dailyCountMap = new Map<string, number>();
  for (const s of allSalesRows) {
    const day = String(s.date).slice(0, 10);
    dailyCountMap.set(day, (dailyCountMap.get(day) ?? 0) + 1);
  }

  return NextResponse.json({
    data: {
      todaySales,
      yesterdaySales,
      monthRevenue,
      inventoryValue: Number(prodRow.inventoryValueMinor ?? 0) / 100,
      totalSKUs: Number(prodRow.totalSKUs ?? 0),
      lowStockCount: Number(prodRow.lowStockCount ?? 0),
      lowStockItems: lowStockList.results ?? [],
      fastMovers: (fastMoversRes.results ?? []).map((r: any) => ({
        name: r.name,
        detail: `${r.soldQty} units sold`,
        value: `₹${(Number(r.revMinor ?? 0) / 100).toLocaleString("en-IN")}`,
      })),
      deadStock: (deadStockRes.results ?? []).map((r: any) => ({
        name: r.name,
        detail: `${r.stock_quantity} in stock · 0 sales`,
        value: `₹${((Number(r.cost_price_minor ?? 0) * Number(r.stock_quantity ?? 0)) / 100).toLocaleString("en-IN")}`,
      })),
      inventoryByCategory: (catBreakdownRes.results ?? []).map((c: any) => ({
        name: c.name,
        count: Number(c.count ?? 0),
        value: Number(c.valueMinor ?? 0) / 100,
      })),
      dailySalesMap: Array.from(dailyCountMap.entries()).map(([date, count]) => ({ date, count })),
      allSales: allSalesRows.map((s) => ({
        id: s.id,
        total: Number(s.total_amount_minor) / 100,
        date: s.date,
      })),
    },
  });
}
