import type { D1Database } from "@cloudflare/workers-types";
import { NextResponse } from "next/server";
import { resolveTenantContext, type TenantContext } from "./tenant-context";

export type BusinessRoleId = "role_owner" | "role_manager" | "role_staff";

export type Permission =
  | "inventory.read"
  | "inventory.create"
  | "inventory.update"
  | "inventory.delete"
  | "sales.read"
  | "sales.create"
  | "sales.refund"
  | "customers.read"
  | "customers.write"
  | "suppliers.read"
  | "suppliers.write"
  | "jobs.read"
  | "jobs.write"
  | "settings.read"
  | "settings.update"
  | "team.read"
  | "team.manage"
  | "reports.read";

export const ROLE_PERMISSIONS: Record<BusinessRoleId, ReadonlySet<Permission>> = {
  role_owner: new Set<Permission>([
    "inventory.read",
    "inventory.create",
    "inventory.update",
    "inventory.delete",
    "sales.read",
    "sales.create",
    "sales.refund",
    "customers.read",
    "customers.write",
    "suppliers.read",
    "suppliers.write",
    "jobs.read",
    "jobs.write",
    "settings.read",
    "settings.update",
    "team.read",
    "team.manage",
    "reports.read",
  ]),
  role_manager: new Set<Permission>([
    "inventory.read",
    "inventory.create",
    "inventory.update",
    "sales.read",
    "sales.create",
    "sales.refund",
    "customers.read",
    "customers.write",
    "suppliers.read",
    "suppliers.write",
    "jobs.read",
    "jobs.write",
    "settings.read",
    "team.read",
    "reports.read",
  ]),
  role_staff: new Set<Permission>([
    "inventory.read",
    "sales.read",
    "sales.create",
    "customers.read",
    "customers.write",
    "jobs.read",
    "jobs.write",
  ]),
};

export class AuthorizationError extends Error {
  readonly status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export function hasPermission(ctx: Pick<TenantContext, "roleId"> | null | undefined, permission: Permission): boolean {
  if (!ctx?.roleId) return false;
  const perms = ROLE_PERMISSIONS[ctx.roleId as BusinessRoleId];
  return perms ? perms.has(permission) : false;
}

export function requirePermission(ctx: TenantContext | null | undefined, permission: Permission): void {
  if (!ctx?.businessId || !ctx?.userId || !ctx?.roleId) {
    throw new AuthorizationError("Unauthorized: missing tenant context", 401);
  }
  if (!hasPermission(ctx, permission)) {
    throw new AuthorizationError(`Forbidden: missing permission '${permission}'`, 403);
  }
}

export function requireRole(ctx: TenantContext | null | undefined, role: BusinessRoleId): void {
  if (!ctx?.businessId || !ctx?.userId || !ctx?.roleId) {
    throw new AuthorizationError("Unauthorized: missing tenant context", 401);
  }
  if (ctx.roleId !== role) {
    throw new AuthorizationError(`Forbidden: requires role '${role}'`, 403);
  }
}

/**
 * Route-handler guard: resolves TenantContext from Better Auth + D1
 * business_memberships, then enforces the required permission.
 */
export async function authorizeRequest(
  request: Request,
  permission: Permission,
  dbOverride?: D1Database
): Promise<
  | { ctx: TenantContext; db: D1Database; errorResponse: null }
  | { ctx: null; db: null; errorResponse: NextResponse }
> {
  const resolved = await resolveTenantContext(request, dbOverride);
  if (resolved.errorResponse || !resolved.ctx || !resolved.db) {
    return resolved;
  }

  if (!hasPermission(resolved.ctx, permission)) {
    return {
      ctx: null,
      db: null,
      errorResponse: NextResponse.json(
        { error: `Forbidden: missing permission '${permission}'` },
        { status: 403 }
      ),
    };
  }

  return resolved;
}
