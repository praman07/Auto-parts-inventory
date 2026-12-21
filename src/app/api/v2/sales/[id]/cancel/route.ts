import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { cancelSaleAtomic, TransactionError } from "@/lib/services/inventory-transactions";

export const dynamic = "force-dynamic";

const CancelSchema = z.object({
  reason: z.string().max(500).optional(),
  idempotencyKey: z.string().min(8).max(128),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "sales.refund");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = CancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await cancelSaleAtomic(db, ctx, {
      saleId: id,
      reason: parsed.data.reason,
      idempotencyKey: parsed.data.idempotencyKey,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TransactionError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
