import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";
import { ProductRepository } from "@/lib/repositories/products";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const rows = await new ProductRepository(db, ctx).list(limit, offset);
  const data = rows.map((p) => ({
    ...p,
    selling_price: Number(p.selling_price_minor ?? 0) / 100,
    cost_price: Number(p.cost_price_minor ?? 0) / 100,
    image_url: p.image_r2_key ?? null,
  }));
  return NextResponse.json({ data });
}
