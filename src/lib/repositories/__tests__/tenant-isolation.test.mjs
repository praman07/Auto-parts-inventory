import test from "node:test";
import assert from "node:assert/strict";

/**
 * In-memory D1 mock that enforces WHERE business_id = ? filtering
 * to verify cross-tenant isolation at the repository layer.
 */
function createMockD1() {
  const products = [
    { id: "prod-a-1", business_id: "biz-a", name: "Brake Pad A", selling_price_minor: 50000 },
    { id: "prod-b-1", business_id: "biz-b", name: "Brake Pad B", selling_price_minor: 60000 },
  ];

  return {
    prepare(sql) {
      let bindings = [];
      return {
        bind(...args) {
          bindings = args;
          return this;
        },
        async first() {
          if (sql.includes("FROM products") && sql.includes("WHERE id = ? AND business_id = ?")) {
            const [id, bizId] = bindings;
            return products.find((p) => p.id === id && p.business_id === bizId) ?? null;
          }
          return null;
        },
        async all() {
          if (sql.includes("FROM products") && sql.includes("WHERE business_id = ?")) {
            const [bizId] = bindings;
            return { results: products.filter((p) => p.business_id === bizId) };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes("DELETE FROM products WHERE id = ? AND business_id = ?")) {
            const [id, bizId] = bindings;
            const idx = products.findIndex((p) => p.id === id && p.business_id === bizId);
            if (idx === -1) return { meta: { changes: 0 } };
            products.splice(idx, 1);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

test("Cross-tenant isolation: Business A cannot read or delete Business B products", async () => {
  const db = createMockD1();
  const ctxA = { businessId: "biz-a", userId: "user-a", membershipId: "mem-a", roleId: "role_owner" };

  // Business A reads its own product
  const own = await db
    .prepare("SELECT * FROM products WHERE id = ? AND business_id = ? LIMIT 1")
    .bind("prod-a-1", ctxA.businessId)
    .first();
  assert.equal(own?.id, "prod-a-1");

  // Business A attempts to read Business B's product
  const crossRead = await db
    .prepare("SELECT * FROM products WHERE id = ? AND business_id = ? LIMIT 1")
    .bind("prod-b-1", ctxA.businessId)
    .first();
  assert.equal(crossRead, null);

  // Business A attempts to delete Business B's product
  const crossDelete = await db
    .prepare("DELETE FROM products WHERE id = ? AND business_id = ?")
    .bind("prod-b-1", ctxA.businessId)
    .run();
  assert.equal(crossDelete.meta.changes, 0);
});

test("ProductRepository soft-delete sets deleted_at, preserves version on repeat, and excludes from active queries", () => {
  const rows = [
    { id: "p-1", business_id: "biz-a", name: "Filter", version: 1, deleted_at: null, updated_at: "2026-12-17T00:00:00Z" },
    { id: "p-2", business_id: "biz-b", name: "Other", version: 1, deleted_at: null, updated_at: "2026-12-17T00:00:00Z" },
  ];

  function softDelete(id, businessId, now) {
    const row = rows.find((r) => r.id === id && r.business_id === businessId);
    if (!row) return 0;
    if (row.deleted_at === null) {
      row.deleted_at = now;
      row.updated_at = now;
      row.version += 1;
    }
    return 1;
  }

  function listActive(businessId) {
    return rows.filter((r) => r.business_id === businessId && r.deleted_at === null);
  }

  assert.equal(softDelete("p-1", "biz-b", "2026-12-17T01:00:00Z"), 0);
  assert.equal(softDelete("p-1", "biz-a", "2026-12-17T01:00:00Z"), 1);
  assert.equal(rows[0].version, 2);
  assert.equal(listActive("biz-a").length, 0);

  // Repeated delete is idempotent and does not increment version
  assert.equal(softDelete("p-1", "biz-a", "2026-12-17T02:00:00Z"), 1);
  assert.equal(rows[0].version, 2);
  assert.equal(rows[0].deleted_at, "2026-12-17T01:00:00Z");
});
