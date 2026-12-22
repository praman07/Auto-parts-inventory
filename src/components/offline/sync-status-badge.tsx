"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { useTenant } from "@/context/tenant-context";
import { offlineDb } from "@/lib/offline/db";
import {
  attachSyncLifecycle,
  pullIncrementalUpdates,
  syncOutbox,
} from "@/lib/offline/sync-engine";
import { toast } from "sonner";

export function SyncStatusBadge() {
  const { activeBusiness } = useTenant();
  const [online, setOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [conflictCount, setConflictCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshCounts = useCallback(async () => {
    if (!activeBusiness) return;
    if (typeof document !== "undefined" && document.hidden) return;
    const [pending, failed, conflicts] = await Promise.all([
      offlineDb.outbox.where("businessId").equals(activeBusiness.id).filter((o) => o.status === "pending").count(),
      offlineDb.outbox.where("businessId").equals(activeBusiness.id).filter((o) => o.status === "failed").count(),
      offlineDb.outbox.where("businessId").equals(activeBusiness.id).filter((o) => o.status === "conflict").count(),
    ]);
    setPendingCount(pending + failed);
    setConflictCount(conflicts);
  }, [activeBusiness]);

  useEffect(() => {
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!activeBusiness) return;
    const detach = attachSyncLifecycle(activeBusiness.id);
    void refreshCounts();
    const timer = setInterval(() => void refreshCounts(), 5000);
    return () => {
      detach();
      clearInterval(timer);
    };
  }, [activeBusiness, refreshCounts]);

  const handleManualSync = async () => {
    if (!activeBusiness || syncing) return;
    setSyncing(true);
    try {
      const res = await syncOutbox(activeBusiness.id);
      await pullIncrementalUpdates(activeBusiness.id);
      await refreshCounts();
      toast.success(`Synced ${res.pushed} operation(s)${res.conflicts ? `, ${res.conflicts} conflict(s)` : ""}`);
    } catch {
      toast.error("Sync failed; operations remain safely queued");
    } finally {
      setSyncing(false);
    }
  };

  if (!activeBusiness) return null;

  return (
    <button
      onClick={handleManualSync}
      disabled={syncing || !online}
      title="Sync offline operations"
      className="flex items-center gap-1.5 h-7 px-2 rounded-md border border-zinc-200 dark:border-white/[0.08] text-[10px] font-medium hover:bg-zinc-100 dark:hover:bg-white/[0.04] disabled:opacity-50"
    >
      {online ? (
        <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
      ) : (
        <WifiOff className="h-3 w-3 text-amber-500" />
      )}
      <span>
        {!online
          ? `Offline (${pendingCount})`
          : conflictCount > 0
            ? `${conflictCount} Conflict`
            : pendingCount > 0
              ? `Sync (${pendingCount})`
              : "Synced"}
      </span>
    </button>
  );
}
