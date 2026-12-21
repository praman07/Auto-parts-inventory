import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/perf/rate-limit";
import { SalesRepository } from "@/lib/repositories/sales";
import { createSaleAtomic, TransactionError } from "@/lib/services/inventory-transactions";

export const dynamic = "force-dynamic";

const CreateSaleSchema = z.object({
  customerId: z.string().min(1).nullable().optional(),
  idempotencyKey: z.string().min(8).max(128),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "sales.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const repo = new SalesRepository(db, ctx);
  const data = await repo.list(limit, offset);
  return Response.json({ data });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "sales.create");
  if (errorResponse) return errorResponse;

  const rl = await checkRateLimit(db, {
    key: `rl:sales:write:${ctx.businessId}:${ctx.userId}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => null);
  const parsed = CreateSaleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await createSaleAtomic(db, ctx, parsed.data);
    return Response.json(result, { status: result.deduplicated ? 200 : 201 });
  } catch (err) {
    if (err instanceof TransactionError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
