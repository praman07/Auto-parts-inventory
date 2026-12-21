import { NextResponse } from "next/server";
import { authorizePlatformAdmin } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { db, errorResponse } = await authorizePlatformAdmin(request, "platform.audit.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Math.min(Math.max(1, Number(url.searchParams.get("limit") ?? 50)), 100);
  const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0));

  const res = await db
    .prepare(
      `SELECT id, admin_user_id, action, target_type, target_id, reason, metadata_json, created_at
       FROM platform_admin_audit_logs
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(limit, offset)
    .all();

  return NextResponse.json({ data: res.results ?? [], limit, offset });
}
