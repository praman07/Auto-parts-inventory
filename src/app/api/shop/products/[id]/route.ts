import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";
import { ProductRepository } from "@/lib/repositories/products";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const p = await new ProductRepository(db, ctx).getById(id);
  if (!p) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({
    data: {
      ...p,
      selling_price: Number(p.selling_price_minor ?? 0) / 100,
      cost_price: Number(p.cost_price_minor ?? 0) / 100,
      image_url: p.image_r2_key ?? null,
    },
  });
}
