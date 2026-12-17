import test from "node:test";
import assert from "node:assert/strict";

/**
 * Simulates D1 atomic db.batch() with conditional stock updates and sync_operations idempotency.
 */
function createInventoryHarness() {
  const products = new Map([
    ["p1", { id: "p1", business_id: "biz-a", selling_price_minor: 25000, stock_quantity: 5 }],
    ["p2", { id: "p2", business_id: "biz-b", selling_price_minor: 10000, stock_quantity: 10 }],
  ]);
  const syncOps = new Map();
  const movements = [];
  const sales = new Map();

  function createSale({ businessId, items, idempotencyKey }) {
    const syncKey = `${businessId}:${idempotencyKey}`;
    if (syncOps.has(syncKey)) {
      return { ...syncOps.get(syncKey), deduplicated: true };
    }

    let totalAmountMinor = 0;
    for (const item of items) {
      const prod = products.get(item.productId);
      if (!prod || prod.business_id !== businessId) {
        const err = new Error("Product not found");
        err.status = 404;
        throw err;
      }
      if (prod.stock_quantity < item.quantity) {
        const err = new Error("Insufficient stock");
        err.status = 409;
        throw err;
      }
      totalAmountMinor += prod.selling_price_minor * item.quantity;
    }

    // Atomic batch commit
    const saleId = `sale-${sales.size + 1}`;
    for (const item of items) {
      const prod = products.get(item.productId);
      prod.stock_quantity -= item.quantity;
      movements.push({ businessId, productId: item.productId, quantity: -item.quantity, type: "sale" });
    }
    sales.set(saleId, { id: saleId, businessId, totalAmountMinor, status: "completed", items });
    const result = { saleId, totalAmountMinor };
    syncOps.set(syncKey, result);
    return { ...result, deduplicated: false };
  }

  return { products, movements, sales, createSale };
}

test("Atomic sale deducts stock, calculates server total in minor units, and records movement", () => {
  const h = createInventoryHarness();
  const res = h.createSale({
    businessId: "biz-a",
    items: [{ productId: "p1", quantity: 2 }],
    idempotencyKey: "key-1",
  });
  assert.equal(res.totalAmountMinor, 50000);
  assert.equal(res.deduplicated, false);
  assert.equal(h.products.get("p1").stock_quantity, 3);
  assert.equal(h.movements.length, 1);
});

test("Duplicate idempotencyKey returns cached result without double-deducting stock", () => {
  const h = createInventoryHarness();
  h.createSale({ businessId: "biz-a", items: [{ productId: "p1", quantity: 2 }], idempotencyKey: "key-dup" });
  const second = h.createSale({ businessId: "biz-a", items: [{ productId: "p1", quantity: 2 }], idempotencyKey: "key-dup" });
  assert.equal(second.deduplicated, true);
  assert.equal(h.products.get("p1").stock_quantity, 3);
  assert.equal(h.movements.length, 1);
});

test("Insufficient stock throws 409 and leaves stock & ledger unchanged", () => {
  const h = createInventoryHarness();
  assert.throws(
    () => h.createSale({ businessId: "biz-a", items: [{ productId: "p1", quantity: 99 }], idempotencyKey: "key-over" }),
    { status: 409 }
  );
  assert.equal(h.products.get("p1").stock_quantity, 5);
  assert.equal(h.movements.length, 0);
});

test("Cross-business product reference in sale throws 404", () => {
  const h = createInventoryHarness();
  assert.throws(
    () => h.createSale({ businessId: "biz-a", items: [{ productId: "p2", quantity: 1 }], idempotencyKey: "key-cross" }),
    { status: 404 }
  );
});
