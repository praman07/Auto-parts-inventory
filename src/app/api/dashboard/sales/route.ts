import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";
import { SalesRepository } from "@/lib/repositories/sales";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "reports.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const data = await new SalesRepository(db, ctx).list(limit, offset);
  return NextResponse.json({ data });
}
