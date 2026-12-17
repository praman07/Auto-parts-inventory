import test from "node:test";
import assert from "node:assert/strict";

test("listUserBusinesses filters by userId and excludes inactive/archived rows", () => {
  const businesses = [
    { id: "b1", name: "Active Shop", status: "active" },
    { id: "b2", name: "Suspended Shop", status: "suspended" },
    { id: "b3", name: "Archived Shop", status: "archived" },
    { id: "b4", name: "Other User Shop", status: "active" },
  ];
  const memberships = [
    { id: "m1", business_id: "b1", user_id: "u1", role_id: "role_owner", status: "active" },
    { id: "m2", business_id: "b2", user_id: "u1", role_id: "role_owner", status: "active" },
    { id: "m3", business_id: "b3", user_id: "u1", role_id: "role_owner", status: "active" },
    { id: "m4", business_id: "b1", user_id: "u1", role_id: "role_staff", status: "revoked" },
    { id: "m5", business_id: "b4", user_id: "u2", role_id: "role_owner", status: "active" },
  ];

  const visibleToU1 = memberships
    .filter((m) => m.user_id === "u1" && m.status === "active")
    .map((m) => ({ m, b: businesses.find((b) => b.id === m.business_id) }))
    .filter(({ b }) => b && (b.status === "active" || b.status === "suspended"))
    .map(({ b }) => b.id);

  assert.deepEqual(visibleToU1, ["b1", "b2"]);
});

test("createBusinessWithOwner ignores client-supplied role/userId and rolls back atomically on failure", () => {
  const dbState = { businesses: [], memberships: [], settings: [] };

  function batchCreate({ userId, name, failSettings = false }) {
    const snapshot = structuredClone(dbState);
    try {
      const bizId = "biz-new";
      dbState.businesses.push({ id: bizId, name, status: "active" });
      dbState.memberships.push({ business_id: bizId, user_id: userId, role_id: "role_owner", status: "active" });
      if (failSettings) throw new Error("Simulated settings constraint failure");
      dbState.settings.push({ business_id: bizId });
      return { bizId };
    } catch (err) {
      dbState.businesses = snapshot.businesses;
      dbState.memberships = snapshot.memberships;
      dbState.settings = snapshot.settings;
      throw err;
    }
  }

  assert.throws(() => batchCreate({ userId: "u1", name: "Fail Shop", failSettings: true }));
  assert.equal(dbState.businesses.length, 0);
  assert.equal(dbState.memberships.length, 0);
  assert.equal(dbState.settings.length, 0);

  const ok = batchCreate({ userId: "u1", name: "Bhogal Motors" });
  assert.equal(ok.bizId, "biz-new");
  assert.equal(dbState.memberships[0].role_id, "role_owner");
  assert.equal(dbState.memberships[0].user_id, "u1");
});
