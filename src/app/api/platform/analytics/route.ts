import { NextResponse } from "next/server";
import { authorizePlatformAdmin } from "@/lib/platform-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { db, errorResponse } = await authorizePlatformAdmin(request, "platform.analytics.read");
  if (errorResponse) return errorResponse;

  const [bizStats, userStats, storageStats] = await db.batch([
    db.prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
              SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended
       FROM businesses`
    ),
    db.prepare(`SELECT COUNT(*) AS total FROM user`),
    db.prepare(`SELECT COALESCE(SUM(size_bytes), 0) AS totalBytes FROM r2_objects`),
  ]);

  return NextResponse.json({
    businesses: bizStats.results?.[0] ?? { total: 0, active: 0, suspended: 0 },
    users: userStats.results?.[0] ?? { total: 0 },
    storage: storageStats.results?.[0] ?? { totalBytes: 0 },
  });
}
