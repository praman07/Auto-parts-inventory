import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizePlatformAdmin, recordPlatformAuditLog } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

const ConfigUpdateSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.record(z.string(), z.unknown()),
  reason: z.string().min(3).max(500),
});

export async function GET(request: Request) {
  const { db, errorResponse } = await authorizePlatformAdmin(request, "platform.config.read");
  if (errorResponse) return errorResponse;

  const res = await db.prepare(`SELECT key, value_json, updated_by, updated_at FROM platform_configuration`).all();
  return NextResponse.json({ data: res.results ?? [] });
}

export async function PUT(request: Request) {
  const { admin, db, errorResponse } = await authorizePlatformAdmin(request, "platform.config.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = ConfigUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", details: parsed.error.flatten() }, { status: 400 });
  }

  await db
    .prepare(
      `INSERT INTO platform_configuration (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    )
    .bind(parsed.data.key, JSON.stringify(parsed.data.value), admin.userId)
    .run();

  await recordPlatformAuditLog(db, {
    adminUserId: admin.userId,
    action: "platform.config.update",
    targetType: "platform_configuration",
    targetId: parsed.data.key,
    reason: parsed.data.reason,
    ipAddress: request.headers.get("cf-connecting-ip"),
  });

  return NextResponse.json({ success: true, key: parsed.data.key });
}
