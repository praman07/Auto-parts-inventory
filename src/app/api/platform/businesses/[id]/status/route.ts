import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizePlatformAdmin, recordPlatformAuditLog } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

const StatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
  reason: z.string().min(3).max(500),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { admin, db, errorResponse } = await authorizePlatformAdmin(
    request,
    "platform.businesses.suspend"
  );
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
  }

  const res = await db
    .prepare(
      `UPDATE businesses SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`
    )
    .bind(parsed.data.status, id)
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  await recordPlatformAuditLog(db, {
    adminUserId: admin.userId,
    action: parsed.data.status === "suspended" ? "business.suspend" : "business.reactivate",
    targetType: "business",
    targetId: id,
    reason: parsed.data.reason,
    ipAddress: request.headers.get("cf-connecting-ip"),
  });

  return NextResponse.json({ success: true, businessId: id, status: parsed.data.status });
}
