import test from "node:test";
import assert from "node:assert/strict";

function computeBackoffMs(retryCount) {
  return Math.min(60000, 1000 * Math.pow(2, retryCount));
}

test("Exponential backoff caps at 60,000ms", () => {
  assert.equal(computeBackoffMs(0), 1000);
  assert.equal(computeBackoffMs(3), 8000);
  assert.equal(computeBackoffMs(10), 60000);
});

test("Concurrent syncOutbox calls share the same in-flight promise", async () => {
  const inFlight = new Map();
  let executions = 0;

  function syncOutbox(bizId) {
    if (inFlight.has(bizId)) return inFlight.get(bizId);
    const p = (async () => {
      executions++;
      await new Promise((r) => setTimeout(r, 15));
      return { pushed: 1 };
    })().finally(() => inFlight.delete(bizId));
    inFlight.set(bizId, p);
    return p;
  }

  const [r1, r2] = await Promise.all([syncOutbox("biz-1"), syncOutbox("biz-1")]);
  assert.equal(executions, 1);
  assert.deepEqual(r1, r2);
});

test("Composite (updated_at, id) cursor does not skip records with identical timestamps", () => {
  const rows = [
    { id: "a", business_id: "biz-1", updated_at: "2026-12-17T10:00:00.000Z", deleted_at: null },
    { id: "b", business_id: "biz-1", updated_at: "2026-12-17T10:00:00.000Z", deleted_at: null },
    { id: "c", business_id: "biz-1", updated_at: "2026-12-17T10:00:00.000Z", deleted_at: "2026-12-17T10:01:00.000Z" },
  ];

  function queryPage(cursor, limit) {
    const [u, id] = cursor.split("|");
    const filtered = rows
      .filter((r) => r.updated_at > u || (r.updated_at === u && r.id > id))
      .sort((x, y) => (x.updated_at < y.updated_at ? -1 : x.updated_at > y.updated_at ? 1 : x.id.localeCompare(y.id)));
    const page = filtered.slice(0, limit);
    const last = page[page.length - 1];
    return { page, hasMore: filtered.length > limit, nextCursor: last ? `${last.updated_at}|${last.id}` : cursor };
  }

  const p1 = queryPage("1970-01-01T00:00:00.000Z|", 2);
  assert.deepEqual(p1.page.map((r) => r.id), ["a", "b"]);
  assert.equal(p1.hasMore, true);

  const p2 = queryPage(p1.nextCursor, 2);
  assert.deepEqual(p2.page.map((r) => r.id), ["c"]);
  assert.equal(p2.page[0].deleted_at !== null, true);
  assert.equal(p2.hasMore, false);
});
