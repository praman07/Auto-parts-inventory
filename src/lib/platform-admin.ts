import type { D1Database } from "@cloudflare/workers-types";
import { NextResponse } from "next/server";
import { requirePlatformAdmin, type PlatformAdminContext } from "./tenant-context";

export type PlatformRole = PlatformAdminContext["role"];

export type PlatformPermission =
  | "platform.businesses.read"
  | "platform.businesses.suspend"
  | "platform.analytics.read"
  | "platform.audit.read"
  | "platform.config.read"
  | "platform.config.write";

export const PLATFORM_ROLE_PERMISSIONS: Record<PlatformRole, ReadonlySet<PlatformPermission>> = {
  platform_super_admin: new Set<PlatformPermission>([
    "platform.businesses.read",
    "platform.businesses.suspend",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
    "platform.config.write",
  ]),
  platform_support_admin: new Set<PlatformPermission>([
    "platform.businesses.read",
    "platform.businesses.suspend",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
  ]),
  platform_read_only: new Set<PlatformPermission>([
    "platform.businesses.read",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
  ]),
};

export function hasPlatformPermission(
  admin: Pick<PlatformAdminContext, "role"> | null | undefined,
  permission: PlatformPermission
): boolean {
  if (!admin?.role) return false;
  return PLATFORM_ROLE_PERMISSIONS[admin.role]?.has(permission) ?? false;
}

export async function authorizePlatformAdmin(
  request: Request,
  permission: PlatformPermission,
  dbOverride?: D1Database
): Promise<
  | { admin: PlatformAdminContext; db: D1Database; errorResponse: null }
  | { admin: null; db: null; errorResponse: NextResponse }
> {
  const resolved = await requirePlatformAdmin(request, dbOverride);
  if (resolved.errorResponse || !resolved.admin || !resolved.db) {
    return resolved;
  }

  if (!hasPlatformPermission(resolved.admin, permission)) {
    return {
      admin: null,
      db: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden: missing platform permission '${permission}'` },
        { status: 403 }
      ),
    };
  }

  return resolved;
}

export async function recordPlatformAuditLog(
  db: D1Database,
  entry: {
    adminUserId: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    reason?: string | null;
    metadata?: Record<string, unknown>;
    ipAddress?: string | null;
  }
): Promise<void> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO platform_admin_audit_logs (id, admin_user_id, action, target_type, target_id, reason, metadata_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      entry.adminUserId,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      entry.reason ?? null,
      entry.metadata ? JSON.stringify(entry.metadata) : null,
      entry.ipAddress ?? null
    )
    .run();
}
