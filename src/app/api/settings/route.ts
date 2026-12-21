import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const UpdateSettingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120).optional(),
  gstEnabled: z.boolean().optional(),
  defaultTaxRateBps: z.number().int().min(0).max(5000).optional(),
  lowStockDefaultThreshold: z.number().int().min(0).max(1000).optional(),
  oversellPolicy: z.enum(["strict_reject", "allow_and_flag"]).optional(),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "settings.read");
  if (errorResponse) return errorResponse;

  const data = await db
    .prepare(
      `SELECT bs.business_id, b.name AS business_name, b.currency_symbol, b.timezone,
              bs.oversell_policy, bs.gst_enabled, bs.default_tax_rate_bps,
              bs.low_stock_default_threshold, bs.updated_at
       FROM business_settings bs
       INNER JOIN businesses b ON b.id = bs.business_id
       WHERE bs.business_id = ?
       LIMIT 1`
    )
    .bind(ctx.businessId)
    .first();

  return NextResponse.json({ data: data ?? null });
}

export async function PUT(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "settings.update");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const statements = [
    db
      .prepare(
        `UPDATE business_settings
         SET gst_enabled = COALESCE(?, gst_enabled),
             default_tax_rate_bps = COALESCE(?, default_tax_rate_bps),
             low_stock_default_threshold = COALESCE(?, low_stock_default_threshold),
             oversell_policy = COALESCE(?, oversell_policy),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE business_id = ?`
      )
      .bind(
        d.gstEnabled === undefined ? null : d.gstEnabled ? 1 : 0,
        d.defaultTaxRateBps ?? null,
        d.lowStockDefaultThreshold ?? null,
        d.oversellPolicy ?? null,
        ctx.businessId
      ),
  ];

  if (d.businessName) {
    statements.push(
      db
        .prepare(`UPDATE businesses SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
        .bind(d.businessName, ctx.businessId)
    );
  }

  await db.batch(statements);
  return NextResponse.json({ success: true });
}
