import type { D1Database } from "@cloudflare/workers-types";
import { NextResponse } from "next/server";
import { getCloudflareDB, requireAuth } from "./auth-helpers";

export interface TenantContext {
  businessId: string;
  userId: string;
  membershipId: string;
  roleId: string;
}

export interface PlatformAdminContext {
  userId: string;
  adminId: string;
  role: "platform_super_admin" | "platform_support_admin" | "platform_read_only";
}

/**
 * Resolves TenantContext exclusively from the authenticated Better Auth session
 * and verified active business_memberships in D1.
 * Client-supplied business_id (e.g., x-business-id) is only a selector and is
 * NEVER trusted without a matching active membership row.
 */
export async function resolveTenantContext(
  request: Request,
  dbOverride?: D1Database
): Promise<
  | { ctx: TenantContext; db: D1Database; errorResponse: null }
  | { ctx: null; db: null; errorResponse: NextResponse }
> {
  const { session, errorResponse } = await requireAuth(request.headers);
  if (errorResponse || !session?.user) {
    return {
      ctx: null,
      db: null,
      errorResponse: errorResponse ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const db = dbOverride ?? (await getCloudflareDB());
  const requestedBusinessId = request.headers.get("x-business-id")?.trim() || null;

  const query = requestedBusinessId
    ? `SELECT bm.id AS membershipId, bm.business_id AS businessId, bm.role_id AS roleId
       FROM business_memberships bm
       INNER JOIN businesses b ON b.id = bm.business_id
       WHERE bm.user_id = ? AND bm.business_id = ? AND bm.status = 'active' AND b.status = 'active'
       LIMIT 1`
    : `SELECT bm.id AS membershipId, bm.business_id AS businessId, bm.role_id AS roleId
       FROM business_memberships bm
       INNER JOIN businesses b ON b.id = bm.business_id
       WHERE bm.user_id = ? AND bm.status = 'active' AND b.status = 'active'
       ORDER BY bm.created_at ASC
       LIMIT 1`;

  const stmt = requestedBusinessId
    ? db.prepare(query).bind(session.user.id, requestedBusinessId)
    : db.prepare(query).bind(session.user.id);

  const row = await stmt.first<{
    membershipId: string;
    businessId: string;
    roleId: string;
  }>();

  if (!row) {
    return {
      ctx: null,
      db: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: no active membership for this business" },
        { status: 403 }
      ),
    };
  }

  return {
    ctx: {
      businessId: row.businessId,
      userId: session.user.id,
      membershipId: row.membershipId,
      roleId: row.roleId,
    },
    db,
    errorResponse: null,
  };
}

/**
 * Resolves PlatformAdminContext independently of business_memberships.
 */
export async function requirePlatformAdmin(
  request: Request,
  dbOverride?: D1Database
): Promise<
  | { admin: PlatformAdminContext; db: D1Database; errorResponse: null }
  | { admin: null; db: null; errorResponse: NextResponse }
> {
  const { session, errorResponse } = await requireAuth(request.headers);
  if (errorResponse || !session?.user) {
    return {
      admin: null,
      db: null,
      errorResponse: errorResponse ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const db = dbOverride ?? (await getCloudflareDB());
  const row = await db
    .prepare(
      `SELECT id AS adminId, role FROM platform_admins WHERE user_id = ? AND is_active = 1 LIMIT 1`
    )
    .bind(session.user.id)
    .first<{ adminId: string; role: PlatformAdminContext["role"] }>();

  if (!row) {
    return {
      admin: null,
      db: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: platform admin access required" },
        { status: 403 }
      ),
    };
  }

  return {
    admin: {
      userId: session.user.id,
      adminId: row.adminId,
      role: row.role,
    },
    db,
    errorResponse: null,
  };
}
