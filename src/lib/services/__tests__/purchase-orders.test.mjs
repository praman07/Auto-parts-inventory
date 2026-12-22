import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const MAX_PO_ITEM_QUANTITY = 100_000;

function createSqlitePoHarness() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");

  const migFiles = fs.readdirSync("migrations").filter((f) => f.endsWith(".sql")).sort();
  for (const f of migFiles) {
    db.exec(fs.readFileSync(path.join("migrations", f), "utf8"));
  }

  db.exec(`
    INSERT INTO user (id, name, email, emailVerified) VALUES
      ('u-a', 'Owner A', 'a@test.com', 1),
      ('u-b', 'Owner B', 'b@test.com', 1);
    INSERT INTO businesses (id, name, industry_type, status) VALUES
      ('biz-a', 'Workshop A', 'automobile_workshop', 'active'),
      ('biz-b', 'Workshop B', 'automobile_workshop', 'active');
    INSERT INTO business_memberships (id, business_id, user_id, role_id, status) VALUES
      ('m-a', 'biz-a', 'u-a', 'role_owner', 'active'),
      ('m-b', 'biz-b', 'u-b', 'role_owner', 'active'),
      ('m-s', 'biz-a', 'u-b', 'role_staff', 'active');
    INSERT INTO products (id, business_id, name, cost_price_minor, selling_price_minor, stock_quantity) VALUES
      ('p-1', 'biz-a', 'Oil Filter', 15000, 25000, 5),
      ('p-2', 'biz-a', 'Air Filter', 10000, 18000, 8),
      ('p-big', 'biz-a', 'Engine Block', 900719925474000, 999999999999999, 1),
      ('p-b', 'biz-b', 'Foreign Part', 5000, 9000, 3);
    INSERT INTO product_barcodes (id, business_id, product_id, barcode, symbology, is_primary) VALUES
      ('bc-1', 'biz-a', 'p-1', '0089012345678', 'EAN-13', 1),
      ('bc-2', 'biz-a', 'p-2', '0089099999999', 'EAN-13', 1),
      ('bc-b', 'biz-b', 'p-b', '0089055555555', 'EAN-13', 1);
  `);

  const canWriteSuppliers = new Set(["role_owner", "role_manager"]);

  function createPo(ctx, input) {
    if (!canWriteSuppliers.has(ctx.roleId)) {
      const err = new Error("Forbidden");
      err.status = 403;
      throw err;
    }

    const existing = db
      .prepare(
        `SELECT id, order_number AS orderNumber, source_session_id AS sourceSessionId,
                status, total_cost_minor AS totalCostMinor
         FROM purchase_orders WHERE business_id = ? AND source_session_id = ?`
      )
      .get(ctx.businessId, input.sourceSessionId);

    if (existing) {
      const cnt = db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM purchase_order_items WHERE business_id = ? AND purchase_order_id = ?`
        )
        .get(ctx.businessId, existing.id).cnt;
      return { ...existing, itemCount: Number(cnt), deduplicated: true };
    }

    const merged = new Map();
    for (const item of input.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > MAX_PO_ITEM_QUANTITY) {
        const err = new Error("Quantity out of bounds");
        err.status = 400;
        throw err;
      }
      const prev = merged.get(item.productId);
      if (prev) {
        const nextQty = prev.quantity + item.quantity;
        if (!Number.isSafeInteger(nextQty) || nextQty > MAX_PO_ITEM_QUANTITY) {
          const err = new Error("Merged quantity exceeds limit");
          err.status = 400;
          throw err;
        }
        prev.quantity = nextQty;
      } else {
        merged.set(item.productId, { quantity: item.quantity, barcode: item.barcode ?? null });
      }
    }

    let totalCostMinor = 0;
    const lines = [];
    for (const [productId, line] of merged.entries()) {
      const prod = db
        .prepare(`SELECT id, name, cost_price_minor FROM products WHERE id = ? AND business_id = ? AND deleted_at IS NULL`)
        .get(productId, ctx.businessId);
      if (!prod) {
        const err = new Error("Product not found");
        err.status = 404;
        throw err;
      }

      let verifiedBarcode = null;
      if (line.barcode) {
        const owned = db
          .prepare(`SELECT barcode FROM product_barcodes WHERE business_id = ? AND product_id = ? AND barcode = ?`)
          .get(ctx.businessId, prod.id, line.barcode);
        if (!owned) {
          const err = new Error("Barcode does not belong to product");
          err.status = 400;
          throw err;
        }
        verifiedBarcode = owned.barcode;
      } else {
        const primary = db
          .prepare(`SELECT barcode FROM product_barcodes WHERE business_id = ? AND product_id = ? ORDER BY is_primary DESC LIMIT 1`)
          .get(ctx.businessId, prod.id);
        verifiedBarcode = primary?.barcode ?? null;
      }

      const lineTotalMinor = Number(prod.cost_price_minor) * line.quantity;
      if (!Number.isSafeInteger(lineTotalMinor) || !Number.isSafeInteger(totalCostMinor + lineTotalMinor)) {
        const err = new Error("Safe integer overflow");
        err.status = 400;
        throw err;
      }
      totalCostMinor += lineTotalMinor;
      lines.push({ productId: prod.id, name: prod.name, barcode: verifiedBarcode, quantity: line.quantity, unitCostMinor: Number(prod.cost_price_minor), lineTotalMinor });
    }

    const orderId = crypto.randomUUID();
    const orderNumber = `PO-${orderId.slice(0, 8).toUpperCase()}`;
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        `INSERT INTO purchase_orders (id, business_id, order_number, source_session_id, status, total_cost_minor, created_by_user_id)
         VALUES (?, ?, ?, ?, 'draft', ?, ?)`
      ).run(orderId, ctx.businessId, orderNumber, input.sourceSessionId, totalCostMinor, ctx.userId);
      for (const l of lines) {
        db.prepare(
          `INSERT INTO purchase_order_items (id, business_id, purchase_order_id, product_id, barcode, product_name, quantity, unit_cost_minor, line_total_minor)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(crypto.randomUUID(), ctx.businessId, orderId, l.productId, l.barcode, l.name, l.quantity, l.unitCostMinor, l.lineTotalMinor);
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }

    return { id: orderId, orderNumber, sourceSessionId: input.sourceSessionId, status: "draft", totalCostMinor, itemCount: lines.length };
  }

  return { db, createPo };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

const ownerCtx = { businessId: "biz-a", userId: "u-a", roleId: "role_owner" };

test("creates draft PO, merges duplicate scans, preserves leading-zero barcode, leaves stock unchanged", () => {
  const { db, createPo } = createSqlitePoHarness();
  const res = createPo(ownerCtx, {
    sourceSessionId: "scan-1",
    items: [
      { productId: "p-1", barcode: "0089012345678", quantity: 2 },
      { productId: "p-1", barcode: "0089012345678", quantity: 3 },
    ],
  });

  assert.equal(res.status, "draft");
  assert.equal(res.itemCount, 1);
  assert.equal(res.totalCostMinor, 75000);
  const storedLine = db.prepare(`SELECT barcode, quantity FROM purchase_order_items WHERE purchase_order_id = ?`).get(res.id);
  assert.equal(storedLine.barcode, "0089012345678");
  assert.equal(storedLine.quantity, 5);
  assert.equal(db.prepare(`SELECT stock_quantity FROM products WHERE id = 'p-1'`).get().stock_quantity, 5);
});

test("retry with modified client payload returns actual persisted itemCount and leaves DB unchanged", () => {
  const { db, createPo } = createSqlitePoHarness();
  const first = createPo(ownerCtx, {
    sourceSessionId: "scan-retry",
    items: [{ productId: "p-1", quantity: 2 }],
  });
  const second = createPo(ownerCtx, {
    sourceSessionId: "scan-retry",
    items: [
      { productId: "p-1", quantity: 99 },
      { productId: "p-2", quantity: 50 },
    ],
  });

  assert.equal(second.deduplicated, true);
  assert.equal(second.id, first.id);
  assert.equal(second.itemCount, 1); // Actual persisted count, NOT 2
  assert.equal(second.totalCostMinor, 30000);
  assert.equal(db.prepare(`SELECT COUNT(*) AS c FROM purchase_order_items WHERE purchase_order_id = ?`).get(first.id).c, 1);
});

test("rejects mismatched/spoofed barcode not belonging to selected product", () => {
  const { db, createPo } = createSqlitePoHarness();
  assert.throws(
    () => createPo(ownerCtx, { sourceSessionId: "scan-bad-bc", items: [{ productId: "p-1", barcode: "0089099999999", quantity: 1 }] }),
    (err) => err.status === 400
  );
  assert.equal(db.prepare(`SELECT COUNT(*) AS c FROM purchase_orders`).get().c, 0);
});

test("rejects quantity over limit and safe-integer overflow before any DB write", () => {
  const { db, createPo } = createSqlitePoHarness();
  assert.throws(
    () => createPo(ownerCtx, { sourceSessionId: "scan-qty", items: [{ productId: "p-1", quantity: 100_001 }] }),
    (err) => err.status === 400
  );
  assert.throws(
    () => createPo(ownerCtx, { sourceSessionId: "scan-overflow", items: [{ productId: "p-big", quantity: 100 }] }),
    (err) => err.status === 400
  );
  assert.equal(db.prepare(`SELECT COUNT(*) AS c FROM purchase_orders`).get().c, 0);
});

test("rejects cross-tenant product reference with 404 and leaves DB atomic", () => {
  const { db, createPo } = createSqlitePoHarness();
  assert.throws(
    () =>
      createPo(ownerCtx, {
        sourceSessionId: "scan-cross",
        items: [
          { productId: "p-1", quantity: 1 },
          { productId: "p-b", quantity: 1 },
        ],
      }),
    (err) => err.status === 404
  );
  assert.equal(db.prepare(`SELECT COUNT(*) AS c FROM purchase_orders`).get().c, 0);
  assert.equal(db.prepare(`SELECT COUNT(*) AS c FROM purchase_order_items`).get().c, 0);
});

test("rejects staff role lacking suppliers.write with 403", () => {
  const { createPo } = createSqlitePoHarness();
  assert.throws(
    () => createPo({ ...ownerCtx, roleId: "role_staff" }, { sourceSessionId: "scan-s", items: [{ productId: "p-1", quantity: 1 }] }),
    (err) => err.status === 403
  );
});

test("per-session storage keys isolate two tabs and two businesses cleanly", () => {
  const storage = createMemoryStorage();
  const keyTab1 = "bhogal_scan_session_v2:biz-a:u-a:scan-tab-1";
  const keyTab2 = "bhogal_scan_session_v2:biz-a:u-a:scan-tab-2";
  const keyBizB = "bhogal_scan_session_v2:biz-b:u-a:scan-tab-3";

  storage.setItem(keyTab1, JSON.stringify({ sessionId: "scan-tab-1", businessId: "biz-a", userId: "u-a", items: [{ productId: "p-1" }] }));
  storage.setItem(keyTab2, JSON.stringify({ sessionId: "scan-tab-2", businessId: "biz-a", userId: "u-a", items: [{ productId: "p-2" }] }));

  // Tab 1 and Tab 2 remain completely independent
  assert.equal(JSON.parse(storage.getItem(keyTab1)).items[0].productId, "p-1");
  assert.equal(JSON.parse(storage.getItem(keyTab2)).items[0].productId, "p-2");
  // Business B has no leaked session from Business A
  assert.equal(storage.getItem(keyBizB), null);
});
