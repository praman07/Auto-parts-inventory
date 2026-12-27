"use client";

/**
 * localStorage persistence for the React Query cache (stale-while-revalidate).
 *
 * - Cached data renders instantly on the next visit; queries whose data is
 *   older than their `staleTime` refetch quietly in the background.
 * - Only allow-listed, tenant-scoped resources are persisted (never auth).
 * - `CACHE_BUSTER` versions the shape: bump it when a response format changes
 *   and every client drops its old cache on next load.
 * - Quota errors evict the persisted cache rather than throwing.
 * - `clearPersistedQueryCache()` is called on logout.
 */

import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import type { Query } from "@tanstack/react-query";

export const QUERY_CACHE_STORAGE_KEY = "bhogal_rq_cache";
export const CACHE_BUSTER = "v1-2026-12";
export const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24h

export const PERSISTED_QUERY_ROOTS = new Set([
  "products",
  "dashboard",
  "stock",
  "sales",
  "suppliers",
  "catalog",
]);

function safeStorage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const ls = window.localStorage;
    return {
      get length() {
        return ls.length;
      },
      clear: () => ls.clear(),
      key: (i: number) => ls.key(i),
      getItem: (k: string) => ls.getItem(k),
      removeItem: (k: string) => ls.removeItem(k),
      setItem: (k: string, v: string) => {
        try {
          ls.setItem(k, v);
        } catch {
          // QuotaExceededError (or private mode): drop the cache instead of
          // crashing; the app keeps working from memory + network.
          try {
            ls.removeItem(k);
          } catch {
            /* ignore */
          }
        }
      },
    };
  } catch {
    return undefined;
  }
}

export function createQueryPersister() {
  return createSyncStoragePersister({
    storage: safeStorage(),
    key: QUERY_CACHE_STORAGE_KEY,
    throttleTime: 1000,
  });
}

export function shouldPersistQuery(query: Query): boolean {
  const root = query.queryKey[0];
  return (
    query.state.status === "success" &&
    typeof root === "string" &&
    PERSISTED_QUERY_ROOTS.has(root)
  );
}

export function clearPersistedQueryCache() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
