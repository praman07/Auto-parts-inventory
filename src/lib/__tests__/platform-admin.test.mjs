import test from "node:test";
import assert from "node:assert/strict";

const PLATFORM_ROLE_PERMISSIONS = {
  platform_super_admin: new Set([
    "platform.businesses.read",
    "platform.businesses.suspend",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
    "platform.config.write",
  ]),
  platform_support_admin: new Set([
    "platform.businesses.read",
    "platform.businesses.suspend",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
  ]),
  platform_read_only: new Set([
    "platform.businesses.read",
    "platform.analytics.read",
    "platform.audit.read",
    "platform.config.read",
  ]),
};

function hasPlatformPermission(admin, permission) {
  if (!admin?.role) return false;
  return PLATFORM_ROLE_PERMISSIONS[admin.role]?.has(permission) ?? false;
}

test("platform_super_admin has all platform permissions including config.write", () => {
  const admin = { userId: "sa-1", adminId: "pa-1", role: "platform_super_admin" };
  assert.equal(hasPlatformPermission(admin, "platform.config.write"), true);
  assert.equal(hasPlatformPermission(admin, "platform.businesses.suspend"), true);
});

test("platform_support_admin can suspend businesses but cannot write platform config", () => {
  const admin = { userId: "sa-2", adminId: "pa-2", role: "platform_support_admin" };
  assert.equal(hasPlatformPermission(admin, "platform.businesses.suspend"), true);
  assert.equal(hasPlatformPermission(admin, "platform.config.write"), false);
});

test("platform_read_only cannot suspend businesses or write config", () => {
  const admin = { userId: "sa-3", adminId: "pa-3", role: "platform_read_only" };
  assert.equal(hasPlatformPermission(admin, "platform.businesses.read"), true);
  assert.equal(hasPlatformPermission(admin, "platform.businesses.suspend"), false);
  assert.equal(hasPlatformPermission(admin, "platform.config.write"), false);
});

test("Business owner role_owner has zero platform permissions", () => {
  assert.equal(hasPlatformPermission({ role: "role_owner" }, "platform.businesses.read"), false);
  assert.equal(hasPlatformPermission(null, "platform.businesses.read"), false);
});
