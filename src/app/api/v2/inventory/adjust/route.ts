import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { adjustStockAtomic, TransactionError } from "@/lib/services/inventory-transactions";

export const dynamic = "force-dynamic";

const AdjustSchema = z.object({
  productId: z.string().min(1),
  quantityDelta: z.number().int().refine((n) => n !== 0, "Must be non-zero"),
  type: z.enum(["purchase", "adjustment", "return"]),
  notes: z.string().max(500).optional(),
  idempotencyKey: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.update");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = AdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const result = await adjustStockAtomic(db, ctx, parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TransactionError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
