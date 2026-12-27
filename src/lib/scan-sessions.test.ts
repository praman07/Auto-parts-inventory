import { test } from "node:test";
import assert from "node:assert/strict";
import { applyScan, toggleMultiplier, normalizeScannedCode, SCAN_MULTIPLIER } from "./scan-sessions.ts";

const pad = { productId: "p1", name: "Brake pad", barcode: "INT-AAA" };
const plug = { productId: "p2", name: "Spark plug", barcode: "INT-BBB" };

test("first scan adds a line with quantity 1 at the top", () => {
  const lines = applyScan(applyScan([], pad), plug);
  assert.deepEqual(lines.map((l) => [l.productId, l.quantity]), [["p2", 1], ["p1", 1]]);
});

test("repeat scan increments and resets the multiplier", () => {
  let lines = applyScan([], pad);
  lines = toggleMultiplier(lines, "p1");
  lines = applyScan(lines, pad);
  assert.equal(lines[0].quantity, SCAN_MULTIPLIER + 1);
  assert.equal(lines[0].lastScanUnits, 1);
});

test("×5 toggles on and back off, never below 1", () => {
  let lines = applyScan([], pad);
  lines = toggleMultiplier(lines, "p1");
  assert.equal(lines[0].quantity, 5);
  lines = toggleMultiplier(lines, "p1");
  assert.equal(lines[0].quantity, 1);
  // Manually lowered quantity, then un-boost: clamps at 1.
  lines = toggleMultiplier(lines, "p1").map((l) => ({ ...l, quantity: 2 }));
  assert.equal(toggleMultiplier(lines, "p1")[0].quantity, 1);
});

test("toggle only touches the named line", () => {
  const lines = toggleMultiplier(applyScan(applyScan([], pad), plug), "p1");
  assert.equal(lines.find((l) => l.productId === "p2")?.quantity, 1);
});

test("internal codes are upper-cased, others kept", () => {
  assert.equal(normalizeScannedCode("  int-57813042ad3a "), "INT-57813042AD3A");
  assert.equal(normalizeScannedCode("8901234567890"), "8901234567890");
  assert.equal(normalizeScannedCode("abc-1"), "abc-1");
});
