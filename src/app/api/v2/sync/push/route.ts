import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveTenantContext } from "@/lib/tenant-context";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/perf/rate-limit";
import {
  adjustStockAtomic,
  createSaleAtomic,
  TransactionError,
} from "@/lib/services/inventory-transactions";

export const dynamic = "force-dynamic";

const SyncPushSchema = z.object({
  operations: z
    .array(
      z.object({
        operationId: z.string().min(1),
        idempotencyKey: z.string().min(8).max(128),
        operationType: z.enum(["sale.create", "stock.adjust"]),
        payload: z.record(z.string(), z.unknown()),
      })
    )
    .min(1)
    .max(50),
});

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await resolveTenantContext(request);
  if (errorResponse || !ctx || !db) return errorResponse!;

  const rl = await checkRateLimit(db, {
    key: `rl:sync:push:${ctx.businessId}:${ctx.userId}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => null);
  const parsed = SyncPushSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid sync payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const results = [];
  for (const op of parsed.data.operations) {
    try {
      if (op.operationType === "sale.create") {
        const items = op.payload.items as Array<{ productId: string; quantity: number }>;
        const customerId = (op.payload.customerId as string | null | undefined) ?? null;
        await createSaleAtomic(db, ctx, {
          items,
          customerId,
          idempotencyKey: op.idempotencyKey,
        });
      } else if (op.operationType === "stock.adjust") {
        await adjustStockAtomic(db, ctx, {
          productId: String(op.payload.productId),
          quantityDelta: Number(op.payload.quantityDelta),
          type: (op.payload.type as "purchase" | "adjustment" | "return") ?? "adjustment",
          notes: op.payload.notes ? String(op.payload.notes) : undefined,
          idempotencyKey: op.idempotencyKey,
        });
      }
      results.push({ operationId: op.operationId, status: "applied" });
    } catch (err) {
      if (err instanceof TransactionError && err.status === 409) {
        results.push({ operationId: op.operationId, status: "conflict", error: err.message });
      } else {
        results.push({
          operationId: op.operationId,
          status: "rejected",
          error: err instanceof Error ? err.message : "Operation failed",
        });
      }
    }
  }

  return NextResponse.json({ results });
}
