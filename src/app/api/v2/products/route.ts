import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import {
  buildTenantCacheKey,
  getCachedTenantJson,
  putCachedTenantJson,
} from "@/lib/perf/cache";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/perf/rate-limit";
import { logApiMetric } from "@/lib/perf/observability";

export const dynamic = "force-dynamic";

const CreateProductSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().max(1000).nullable().optional(),
  categoryId: z.string().min(1).nullable().optional(),
  subcategoryId: z.string().min(1).nullable().optional(),
  supplierId: z.string().min(1).nullable().optional(),
  sku: z.string().max(64).nullable().optional(),
  partNumber: z.string().max(64).nullable().optional(),
  costPriceMinor: z.number().int().nonnegative(),
  sellingPriceMinor: z.number().int().nonnegative(),
  stockQuantity: z.number().int().nonnegative().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
  isUniversal: z.boolean().optional(),
  vehicleIds: z.array(z.string().min(1)).optional(),
});

export async function GET(request: Request) {
  const start = performance.now();
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const rl = await checkRateLimit(db, {
    key: `rl:products:read:${ctx.businessId}:${ctx.userId}`,
    limit: 120,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    logApiMetric({ route: "/api/v2/products", businessId: ctx.businessId, durationMs: performance.now() - start, rateLimited: true, status: 429 });
    return rateLimitExceededResponse(rl.retryAfterSeconds);
  }

  const url = new URL(request.url);
  const limit = Math.min(Math.max(1, Number(url.searchParams.get("limit") ?? 100)), 200);
  const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0));

  const verRow = await db
    .prepare(`SELECT COALESCE(MAX(version), 0) AS maxVer FROM products WHERE business_id = ?`)
    .bind(ctx.businessId)
    .first<{ maxVer: number }>();
  const cacheKey = buildTenantCacheKey({
    businessId: ctx.businessId,
    resource: "products",
    version: verRow?.maxVer ?? 0,
    query: { limit, offset },
  });

  const cached = await getCachedTenantJson<{ data: unknown[] }>(cacheKey);
  if (cached) {
    logApiMetric({ route: "/api/v2/products", businessId: ctx.businessId, durationMs: performance.now() - start, cacheHit: true, status: 200 });
    return NextResponse.json(cached, { headers: { "Cache-Control": "private, max-age=30" } });
  }

  const res = await db
    .prepare(
      `SELECT p.id, p.business_id, p.name, p.description, p.category_id, p.subcategory_id, p.supplier_id,
              p.sku, p.part_number, p.cost_price_minor, p.selling_price_minor, p.stock_quantity,
              p.low_stock_threshold, p.is_universal, p.image_r2_key, p.version, p.created_at, p.updated_at,
              c.name AS category_name, sc.name AS subcategory_name, s.name AS supplier_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id AND c.business_id = p.business_id
       LEFT JOIN subcategories sc ON sc.id = p.subcategory_id AND sc.business_id = p.business_id
       LEFT JOIN suppliers s ON s.id = p.supplier_id AND s.business_id = p.business_id
       WHERE p.business_id = ? AND p.deleted_at IS NULL
       ORDER BY p.updated_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(ctx.businessId, limit, offset)
    .all();

  const payload = { data: res.results ?? [], limit, offset };
  await putCachedTenantJson(cacheKey, payload, 30);

  logApiMetric({ route: "/api/v2/products", businessId: ctx.businessId, durationMs: performance.now() - start, cacheHit: false, status: 200 });
  return NextResponse.json(payload, { headers: { "Cache-Control": "private, max-age=30" } });
}

export async function POST(request: Request) {
  const start = performance.now();
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.create");
  if (errorResponse) return errorResponse;

  const rl = await checkRateLimit(db, {
    key: `rl:products:write:${ctx.businessId}:${ctx.userId}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    logApiMetric({ route: "/api/v2/products", businessId: ctx.businessId, durationMs: performance.now() - start, rateLimited: true, status: 429 });
    return rateLimitExceededResponse(rl.retryAfterSeconds);
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const d = parsed.data;
  const id = crypto.randomUUID();
  const initialStock = d.stockQuantity ?? 0;
  const statements = [
    db
      .prepare(
        `INSERT INTO products (
           id, business_id, name, description, category_id, subcategory_id, supplier_id,
           sku, part_number, cost_price_minor, selling_price_minor, stock_quantity,
           low_stock_threshold, is_universal
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ctx.businessId,
        d.name,
        d.description ?? null,
        d.categoryId ?? null,
        d.subcategoryId ?? null,
        d.supplierId ?? null,
        d.sku ?? null,
        d.partNumber ?? null,
        d.costPriceMinor,
        d.sellingPriceMinor,
        initialStock,
        d.lowStockThreshold ?? 5,
        d.isUniversal ? 1 : 0
      ),
  ];

  if (initialStock > 0) {
    statements.push(
      db
        .prepare(
          `INSERT INTO stock_movements (id, business_id, product_id, type, quantity, notes, user_id)
           VALUES (?, ?, ?, 'initial', ?, 'Initial stock', ?)`
        )
        .bind(crypto.randomUUID(), ctx.businessId, id, initialStock, ctx.userId)
    );
  }

  if (d.vehicleIds?.length && !d.isUniversal) {
    for (const vid of d.vehicleIds) {
      statements.push(
        db
          .prepare(
            `INSERT INTO product_vehicle_compatibility (id, business_id, product_id, vehicle_id)
             VALUES (?, ?, ?, ?)`
          )
          .bind(crypto.randomUUID(), ctx.businessId, id, vid)
      );
    }
  }

  await db.batch(statements);
  logApiMetric({ route: "/api/v2/products", businessId: ctx.businessId, durationMs: performance.now() - start, status: 201 });
  return NextResponse.json({ id, success: true }, { status: 201 });
}
