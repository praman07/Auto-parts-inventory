import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";
import { CustomerRepository } from "@/lib/repositories/customers-suppliers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "customers.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const data = await new CustomerRepository(db, ctx).list(limit, offset);
  return NextResponse.json({ data });
}
