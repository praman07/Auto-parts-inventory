import { NextResponse } from "next/server";
import { authorizePlatformAdmin } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { db, errorResponse } = await authorizePlatformAdmin(request, "platform.businesses.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Math.min(Math.max(1, Number(url.searchParams.get("limit") ?? 50)), 100);
  const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0));

  const res = await db
    .prepare(
      `SELECT id, name, industry_type, currency_symbol, timezone, status, created_at, updated_at
       FROM businesses
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(limit, offset)
    .all();

  return NextResponse.json({ data: res.results ?? [], limit, offset });
}
