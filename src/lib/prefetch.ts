"use client";

/**
 * Route → data prefetch map. Called from the navbar on hover/focus/touch and
 * once on idle for the most likely next screens, so the destination renders
 * from cache instead of showing a spinner.
 */

import type { QueryClient } from "@tanstack/react-query";
import {
  catalogQuery,
  dashboardQuery,
  productsQuery,
  salesQuery,
  stockQuery,
  suppliersQuery,
} from "@/lib/api-hooks";

type Loader = (qc: QueryClient, businessId: string) => Promise<unknown>;

const ROUTE_DATA: Record<string, Loader[]> = {
  "/dashboard": [(qc, b) => qc.prefetchQuery(dashboardQuery(b))],
  "/dashboard/inventory": [(qc, b) => qc.prefetchQuery(productsQuery(b))],
  "/dashboard/inventory/new": [(qc, b) => qc.prefetchQuery(catalogQuery(b))],
  "/dashboard/sale": [(qc, b) => qc.prefetchQuery(productsQuery(b))],
  "/dashboard/stock": [(qc, b) => qc.prefetchQuery(stockQuery(b))],
  "/dashboard/stock/scan": [(qc, b) => qc.prefetchQuery(productsQuery(b))],
  "/dashboard/orders": [(qc, b) => qc.prefetchQuery(salesQuery(b))],
  "/dashboard/suppliers": [(qc, b) => qc.prefetchQuery(suppliersQuery(b))],
  "/dashboard/assistant": [(qc, b) => qc.prefetchQuery(productsQuery(b))],
};

const inflight = new Set<string>();

export function prefetchRoute(qc: QueryClient, businessId: string | undefined, href: string) {
  if (!businessId) return;
  const loaders = ROUTE_DATA[href];
  if (!loaders) return;
  const key = `${businessId}:${href}`;
  if (inflight.has(key)) return;
  inflight.add(key);
  // prefetchQuery is a no-op while data is fresh, so this is cheap to repeat.
  void Promise.allSettled(loaders.map((l) => l(qc, businessId))).finally(() =>
    inflight.delete(key)
  );
}

/** Warm the most likely next routes once the browser is idle. */
export function prefetchOnIdle(
  qc: QueryClient,
  businessId: string | undefined,
  hrefs: string[]
): () => void {
  if (typeof window === "undefined" || !businessId) return () => {};
  const run = () => hrefs.forEach((h) => prefetchRoute(qc, businessId, h));
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(run, { timeout: 3000 });
    return () => w.cancelIdleCallback?.(id);
  }
  const t = window.setTimeout(run, 1200);
  return () => window.clearTimeout(t);
}
