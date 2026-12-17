"use client";

import { offlineDb } from "./db";

export const MAX_RETRIES = 5;

export interface SyncResult {
  pushed: number;
  conflicts: number;
  failed: number;
}

const inFlightSyncs = new Map<string, Promise<SyncResult>>();

export function computeBackoffMs(retryCount: number): number {
  const base = Math.min(60_000, 1000 * Math.pow(2, retryCount));
  const jitter = Math.floor(Math.random() * 500);
  return base + jitter;
}

export async function syncOutbox(businessId: string): Promise<SyncResult> {
  const existing = inFlightSyncs.get(businessId);
  if (existing) return existing;

  const promise = (async (): Promise<SyncResult> => {
    const nowIso = new Date().toISOString();
    const pending = await offlineDb.outbox
      .where("businessId")
      .equals(businessId)
      .filter(
        (op) =>
          (op.status === "pending" || (op.status === "failed" && op.retryCount < MAX_RETRIES)) &&
          (!op.nextRetryAt || op.nextRetryAt <= nowIso)
      )
      .toArray();

    if (pending.length === 0) {
      return { pushed: 0, conflicts: 0, failed: 0 };
    }

    let pushed = 0;
    let conflicts = 0;
    let failed = 0;

    try {
      const res = await fetch("/api/v2/sync/push", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-business-id": businessId },
        body: JSON.stringify({ operations: pending }),
      });

      if (!res.ok) {
        throw new Error(`Sync push failed with status ${res.status}`);
      }

      const data = (await res.json()) as {
        results: Array<{
          operationId: string;
          status: "applied" | "conflict" | "rejected";
          error?: string;
        }>;
      };

      for (const result of data.results) {
        const op = pending.find((p) => p.operationId === result.operationId);
        if (!op?.seq) continue;

        if (result.status === "applied") {
          await offlineDb.outbox.update(op.seq, {
            status: "synced",
            lastAttemptAt: nowIso,
          });
          pushed++;
        } else {
          await offlineDb.outbox.update(op.seq, {
            status: "conflict",
            lastAttemptAt: nowIso,
            lastError: result.error ?? "Server conflict",
          });
          conflicts++;
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Network error";
      for (const op of pending) {
        if (!op.seq) continue;
        const nextRetry = op.retryCount + 1;
        const nextRetryAt =
          nextRetry < MAX_RETRIES
            ? new Date(Date.now() + computeBackoffMs(op.retryCount)).toISOString()
            : undefined;
        await offlineDb.outbox.update(op.seq, {
          status: "failed",
          retryCount: nextRetry,
          nextRetryAt,
          lastAttemptAt: nowIso,
          lastError: message,
        });
        failed++;
      }
    }

    return { pushed, conflicts, failed };
  })().finally(() => {
    inFlightSyncs.delete(businessId);
  });

  inFlightSyncs.set(businessId, promise);
  return promise;
}

export async function pullIncrementalUpdates(businessId: string): Promise<number> {
  const metaKey = `syncCursor:${businessId}`;
  const meta = await offlineDb.syncMeta.get(metaKey);
  let cursor = meta?.value ?? "1970-01-01T00:00:00.000Z|";
  let totalProcessed = 0;

  while (true) {
    const res = await fetch(`/api/v2/sync/pull?cursor=${encodeURIComponent(cursor)}`, {
      headers: { "x-business-id": businessId },
    });
    if (!res.ok) break;

    const data = (await res.json()) as {
      nextCursor: string;
      hasMore: boolean;
      products: Array<{
        id: string;
        business_id: string;
        name: string;
        sku: string | null;
        selling_price_minor: number;
        stock_quantity: number;
        version: number;
        updated_at: string;
        deleted_at: string | null;
      }>;
    };

    await offlineDb.transaction("rw", offlineDb.products, offlineDb.barcodes, offlineDb.syncMeta, async () => {
      const upserts = [];
      const deletes: string[] = [];
      for (const p of data.products ?? []) {
        if (p.deleted_at) {
          deletes.push(p.id);
        } else {
          upserts.push({
            id: p.id,
            businessId: p.business_id,
            name: p.name,
            sku: p.sku,
            sellingPriceMinor: p.selling_price_minor,
            stockQuantity: p.stock_quantity,
            isStaleCache: false,
            version: p.version,
            updatedAt: p.updated_at,
          });
        }
      }
      if (upserts.length) await offlineDb.products.bulkPut(upserts);
      if (deletes.length) {
        await offlineDb.products.bulkDelete(deletes);
        await offlineDb.barcodes.where("productId").anyOf(deletes).delete();
      }
      await offlineDb.syncMeta.put({ key: metaKey, value: data.nextCursor });
    });

    totalProcessed += data.products?.length ?? 0;
    cursor = data.nextCursor;
    if (!data.hasMore) break;
  }

  return totalProcessed;
}

export function attachSyncLifecycle(businessId: string): () => void {
  const runSync = () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    void syncOutbox(businessId).then(() => pullIncrementalUpdates(businessId));
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") runSync();
  };

  window.addEventListener("online", runSync);
  document.addEventListener("visibilitychange", onVisibility);

  if ("serviceWorker" in navigator && "SyncManager" in window) {
    navigator.serviceWorker.ready
      .then((reg) =>
        (reg as unknown as { sync?: { register: (tag: string) => Promise<void> } }).sync?.register(
          "bhogal-outbox-sync"
        )
      )
      .catch(() => {});
  }

  return () => {
    window.removeEventListener("online", runSync);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
