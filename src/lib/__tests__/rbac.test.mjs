import test from "node:test";
import assert from "node:assert/strict";

const ROLE_PERMISSIONS = {
  role_owner: new Set([
    "inventory.read", "inventory.create", "inventory.update", "inventory.delete",
    "sales.read", "sales.create", "sales.refund",
    "customers.read", "customers.write",
    "suppliers.read", "suppliers.write",
    "jobs.read", "jobs.write",
    "settings.read", "settings.update",
    "team.read", "team.manage",
    "reports.read",
  ]),
  role_manager: new Set([
    "inventory.read", "inventory.create", "inventory.update",
    "sales.read", "sales.create", "sales.refund",
    "customers.read", "customers.write",
    "suppliers.read", "suppliers.write",
    "jobs.read", "jobs.write",
    "settings.read",
    "team.read",
    "reports.read",
  ]),
  role_staff: new Set([
    "inventory.read",
    "sales.read", "sales.create",
    "customers.read", "customers.write",
    "jobs.read", "jobs.write",
  ]),
};

function hasPermission(ctx, permission) {
  if (!ctx?.roleId) return false;
  return ROLE_PERMISSIONS[ctx.roleId]?.has(permission) ?? false;
}

function requirePermission(ctx, permission) {
  if (!ctx?.businessId || !ctx?.userId || !ctx?.roleId) {
    const err = new Error("Unauthorized: missing tenant context");
    err.status = 401;
    throw err;
  }
  if (!hasPermission(ctx, permission)) {
    const err = new Error(`Forbidden: missing permission '${permission}'`);
    err.status = 403;
    throw err;
  }
}

test("Owner has full business permissions including settings.update and team.manage", () => {
  const ctx = { businessId: "biz-1", userId: "u-1", membershipId: "m-1", roleId: "role_owner" };
  assert.doesNotThrow(() => requirePermission(ctx, "settings.update"));
  assert.doesNotThrow(() => requirePermission(ctx, "team.manage"));
  assert.doesNotThrow(() => requirePermission(ctx, "inventory.delete"));
});

test("Manager cannot access owner-only operations (settings.update, team.manage, inventory.delete)", () => {
  const ctx = { businessId: "biz-1", userId: "u-2", membershipId: "m-2", roleId: "role_manager" };
  assert.doesNotThrow(() => requirePermission(ctx, "inventory.update"));
  assert.doesNotThrow(() => requirePermission(ctx, "reports.read"));
  assert.throws(() => requirePermission(ctx, "settings.update"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "team.manage"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "inventory.delete"), { status: 403 });
});

test("Staff cannot access manager/owner operations (suppliers, reports, settings, team)", () => {
  const ctx = { businessId: "biz-1", userId: "u-3", membershipId: "m-3", roleId: "role_staff" };
  assert.doesNotThrow(() => requirePermission(ctx, "sales.create"));
  assert.doesNotThrow(() => requirePermission(ctx, "jobs.write"));
  assert.throws(() => requirePermission(ctx, "inventory.update"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "suppliers.read"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "reports.read"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "settings.update"), { status: 403 });
  assert.throws(() => requirePermission(ctx, "team.manage"), { status: 403 });
});

test("Missing or invalid TenantContext throws 401; unknown/spoofed role throws 403", () => {
  assert.throws(() => requirePermission(null, "inventory.read"), { status: 401 });
  assert.throws(() => requirePermission({ businessId: "", userId: "u-1", roleId: "role_owner" }, "inventory.read"), { status: 401 });
  assert.throws(() => requirePermission({ businessId: "biz-1", userId: "u-4", membershipId: "m-4", roleId: "super_admin_spoof" }, "inventory.read"), { status: 403 });
});
