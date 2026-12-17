/**
 * Tenant-aware caching utilities for Cloudflare Workers.
 * - Keys always include businessId + cacheVersion + sorted params.
 * - Only non-sensitive read-only catalog data is eligible; auth, sales,
 *   financials, sync, and platform admin endpoints are NEVER cached.
 * - Always evaluated AFTER authorizeRequest() so suspended businesses or
 *   revoked memberships are rejected before any cache read.
 * - Cache API errors fail safely and fall back to D1.
 */
export function buildTenantCacheKey(params: {
  businessId: string;
  resource: string;
  version: number;
  query: Record<string, string | number>;
}): string {
  const sorted = Object.entries(params.query)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `https://internal-cache.local/v1/${encodeURIComponent(params.businessId)}/${encodeURIComponent(params.resource)}/v${params.version}?${sorted}`;
}

export async function getCachedTenantJson<T>(cacheKey: string): Promise<T | null> {
  try {
    if (typeof caches === "undefined") return null;
    const cache = (caches as unknown as { default?: Cache }).default;
    if (!cache) return null;
    const match = await cache.match(new Request(cacheKey));
    if (!match) return null;
    return (await match.json()) as T;
  } catch {
    return null;
  }
}

export async function putCachedTenantJson(
  cacheKey: string,
  payload: unknown,
  ttlSeconds = 30
): Promise<void> {
  try {
    if (typeof caches === "undefined") return;
    const cache = (caches as unknown as { default?: Cache }).default;
    if (!cache) return;
    const response = new Response(JSON.stringify(payload), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `private, max-age=${ttlSeconds}`,
      },
    });
    await cache.put(new Request(cacheKey), response);
  } catch {
    // Cache write failures must never break API responses
  }
}
