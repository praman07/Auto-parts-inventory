import { authorizeRequest } from "@/lib/rbac";
import { ProductRepository } from "@/lib/repositories/products";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const code = new URL(request.url).searchParams.get("code")?.trim();
  if (!code) {
    return Response.json({ error: "Query parameter 'code' is required" }, { status: 400 });
  }

  const repo = new ProductRepository(db, ctx);
  const product = await repo.getByBarcode(code);
  if (!product) {
    return Response.json({ error: "Product not found for barcode" }, { status: 404 });
  }

  return Response.json({ data: product });
}
