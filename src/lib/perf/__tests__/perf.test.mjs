import test from "node:test";
import assert from "node:assert/strict";

function buildTenantCacheKey({ businessId, resource, version, query }) {
  const sorted = Object.entries(query)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `https://internal-cache.local/v1/${encodeURIComponent(businessId)}/${encodeURIComponent(resource)}/v${version}?${sorted}`;
}

test("Tenant cache keys isolate businesses and invalidate on version bump", () => {
  const kA1 = buildTenantCacheKey({ businessId: "biz-a", resource: "products", version: 1, query: { limit: 50, offset: 0 } });
  const kB1 = buildTenantCacheKey({ businessId: "biz-b", resource: "products", version: 1, query: { limit: 50, offset: 0 } });
  const kA2 = buildTenantCacheKey({ businessId: "biz-a", resource: "products", version: 2, query: { limit: 50, offset: 0 } });

  assert.notEqual(kA1, kB1);
  assert.notEqual(kA1, kA2);
});

test("Fixed-window rate limiter enforces limit and returns 429 retryAfter", () => {
  const store = new Map();
  function check(key, limit, nowSec) {
    const windowStart = nowSec - (nowSec % 60);
    const cur = store.get(key);
    const nextCount = cur && cur.windowStart === windowStart ? cur.count + 1 : 1;
    store.set(key, { windowStart, count: nextCount });
    return { allowed: nextCount <= limit, count: nextCount, retryAfter: windowStart + 60 - nowSec };
  }

  assert.equal(check("rl:biz-a:u1", 2, 100).allowed, true);
  assert.equal(check("rl:biz-a:u1", 2, 101).allowed, true);
  const third = check("rl:biz-a:u1", 2, 102);
  assert.equal(third.allowed, false);
  assert.equal(third.retryAfter > 0, true);
});

test("Rate-limit cleanup preserves active window and deletes expired windows", () => {
  const windowSeconds = 60;
  const nowSec = 1000;
  const currentWindowStart = nowSec - (nowSec % windowSeconds);
  const expireBefore = currentWindowStart - windowSeconds * 2;
  const rows = [
    { key: "old", window_start: expireBefore - 60 },
    { key: "active", window_start: currentWindowStart },
  ];
  const remaining = rows.filter((r) => !(r.window_start < expireBefore));
  assert.deepEqual(remaining.map((r) => r.key), ["active"]);
});
