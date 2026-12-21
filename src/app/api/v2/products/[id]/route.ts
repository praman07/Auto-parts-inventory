import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { ProductRepository } from "@/lib/repositories/products";

export const dynamic = "force-dynamic";

const UpdateProductSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  sku: z.string().max(64).nullable().optional(),
  partNumber: z.string().max(64).nullable().optional(),
  categoryId: z.string().min(1).nullable().optional(),
  subcategoryId: z.string().min(1).nullable().optional(),
  supplierId: z.string().min(1).nullable().optional(),
  costPriceMinor: z.number().int().nonnegative().optional(),
  sellingPriceMinor: z.number().int().nonnegative().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
  description: z.string().max(1000).nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.update");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = UpdateProductSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const res = await db
    .prepare(
      `UPDATE products
       SET name = COALESCE(?, name),
           sku = COALESCE(?, sku),
           part_number = COALESCE(?, part_number),
           category_id = COALESCE(?, category_id),
           subcategory_id = COALESCE(?, subcategory_id),
           supplier_id = COALESCE(?, supplier_id),
           cost_price_minor = COALESCE(?, cost_price_minor),
           selling_price_minor = COALESCE(?, selling_price_minor),
           low_stock_threshold = COALESCE(?, low_stock_threshold),
           description = COALESCE(?, description),
           version = version + 1,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND business_id = ? AND deleted_at IS NULL`
    )
    .bind(
      d.name ?? null,
      d.sku ?? null,
      d.partNumber ?? null,
      d.categoryId ?? null,
      d.subcategoryId ?? null,
      d.supplierId ?? null,
      d.costPriceMinor ?? null,
      d.sellingPriceMinor ?? null,
      d.lowStockThreshold ?? null,
      d.description ?? null,
      id,
      ctx.businessId
    )
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return Response.json({ error: "Product not found" }, { status: 404 });
  }
  // Bump cache version to invalidate product list caches for this business
  await db
    .prepare(
      `INSERT INTO sync_meta (key, value) VALUES ('products_cache_version:${ctx.businessId}', '1')
       ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
    )
    .run();
  return Response.json({ success: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.delete");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const ok = await new ProductRepository(db, ctx).delete(id);
  if (!ok) return Response.json({ error: "Product not found" }, { status: 404 });
  // Bump cache version to invalidate product list caches for this business
  await db
    .prepare(
      `INSERT INTO sync_meta (key, value) VALUES ('products_cache_version:${ctx.businessId}', '1')
       ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT)`
    )
    .run();
  return Response.json({ success: true });
}
