"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  ClipboardCheck,
  Camera,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { useTenant } from "@/context/tenant-context";
import { lookupLocalBarcode } from "@/lib/offline/operations";
import {
  listScanSessions,
  makeScanSessionId,
  scanSessionStorageKey,
  tabActiveSessionKey,
  type PersistedScanSession,
  type ScannedLine,
} from "@/lib/scan-sessions";
import {
  PageContainer,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  FormSection,
  FormField,
  StatusBadge,
  EmptyState,
  MobileDataCard,
} from "@/components/admin/ui";

export default function ScanPartsOrderPage() {
  const { activeBusiness, user } = useTenant();
  const [sessionId, setSessionId] = useState<string>("");
  const [items, setItems] = useState<ScannedLine[]>([]);
  const [notes, setNotes] = useState("");
  const [savedSessions, setSavedSessions] = useState<PersistedScanSession[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [unknownBarcode, setUnknownBarcode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<{
    orderNumber: string;
    itemCount: number;
    deduplicated?: boolean;
  } | null>(null);

  // Prevents persisting previous business state under newly selected business key
  const loadedKeyRef = useRef<string | null>(null);

  const scope = useMemo(
    () =>
      activeBusiness?.id && user?.id
        ? { businessId: activeBusiness.id, userId: user.id }
        : null,
    [activeBusiness?.id, user?.id]
  );

  const refreshSavedSessions = useCallback(() => {
    if (!scope || typeof window === "undefined") {
      setSavedSessions([]);
      return;
    }
    setSavedSessions(listScanSessions(localStorage, scope.businessId, scope.userId));
  }, [scope]);

  // Restore active session for this TAB isolated by businessId + userId
  useEffect(() => {
    if (!scope || typeof window === "undefined") {
      loadedKeyRef.current = null;
      return;
    }

    const tabKey = tabActiveSessionKey(scope.businessId, scope.userId);
    const existingTabSessionId = sessionStorage.getItem(tabKey);
    const nextSessionId = existingTabSessionId || makeScanSessionId();
    const storageKey = scanSessionStorageKey(
      scope.businessId,
      scope.userId,
      nextSessionId
    );

    let restoredItems: ScannedLine[] = [];
    let restoredNotes = "";
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedScanSession>;
        if (
          parsed.businessId === scope.businessId &&
          parsed.userId === scope.userId &&
          Array.isArray(parsed.items)
        ) {
          restoredItems = parsed.items;
          restoredNotes = parsed.notes ?? "";
        }
      }
    } catch {
      // Ignore corrupt entry
    }

    sessionStorage.setItem(tabKey, nextSessionId);
    setSessionId(nextSessionId);
    setItems(restoredItems);
    setNotes(restoredNotes);
    setUnknownBarcode(null);
    setLastOrder(null);
    loadedKeyRef.current = storageKey;
    setSavedSessions(listScanSessions(localStorage, scope.businessId, scope.userId));
  }, [scope]);

  // Persist ONLY when loadedKeyRef matches the current business + user + session key
  useEffect(() => {
    if (!scope || !sessionId || typeof window === "undefined") return;
    const storageKey = scanSessionStorageKey(
      scope.businessId,
      scope.userId,
      sessionId
    );
    if (loadedKeyRef.current !== storageKey) return;

    // Avoid cluttering localStorage with empty unused sessions
    if (items.length === 0 && !notes.trim()) {
      localStorage.removeItem(storageKey);
      refreshSavedSessions();
      return;
    }

    try {
      const payload: PersistedScanSession = {
        sessionId,
        businessId: scope.businessId,
        userId: scope.userId,
        items,
        notes,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
      refreshSavedSessions();
    } catch {
      // Ignore storage quota errors
    }
  }, [scope, sessionId, items, notes, refreshSavedSessions]);

  // Sync saved-sessions list when another tab creates/updates/deletes its own session
  useEffect(() => {
    if (!scope || typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (!e.key || !e.key.includes(`${scope.businessId}:${scope.userId}:`)) return;
      refreshSavedSessions();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [scope, refreshSavedSessions]);

  const addProductLine = useCallback((product: { id: string; name: string }, code: string) => {
    setItems((prev) => {
      const idx = prev.findIndex((item) => item.productId === product.id);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          barcode: code,
          quantity: 1,
        },
      ];
    });
  }, []);

  const handleLookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = barcodeInput.trim();
    if (!code || !activeBusiness) return;

    setLookingUp(true);
    setUnknownBarcode(null);
    try {
      const res = await fetch(
        `/api/v2/barcodes/lookup?code=${encodeURIComponent(code)}`,
        {
          cache: "no-store",
          headers: { "x-business-id": activeBusiness.id },
        }
      );

      if (res.ok) {
        const json = (await res.json()) as {
          product?: { id: string; name: string };
          data?: { id: string; name: string };
        };
        const product = json.product ?? json.data;
        if (product?.id) {
          addProductLine(product, code);
          setBarcodeInput("");
          toast.success(`Added ${product.name}`);
          return;
        }
      }

      const local = await lookupLocalBarcode(activeBusiness.id, code);
      if (local?.id) {
        addProductLine({ id: local.id, name: local.name }, code);
        setBarcodeInput("");
        toast.success(`Added ${local.name} (offline cache)`);
        return;
      }

      setUnknownBarcode(code);
      toast.error(`Barcode "${code}" not found`);
    } catch {
      const local = await lookupLocalBarcode(activeBusiness.id, code).catch(() => null);
      if (local?.id) {
        addProductLine({ id: local.id, name: local.name }, code);
        setBarcodeInput("");
        toast.success(`Added ${local.name} (offline cache)`);
      } else {
        setUnknownBarcode(code);
        toast.error("Could not look up barcode");
      }
    } finally {
      setLookingUp(false);
    }
  };

  const updateQty = (productId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeLine = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const startNewSession = () => {
    if (!scope || typeof window === "undefined") return;
    const nextId = makeScanSessionId();
    const nextKey = scanSessionStorageKey(scope.businessId, scope.userId, nextId);
    sessionStorage.setItem(tabActiveSessionKey(scope.businessId, scope.userId), nextId);
    loadedKeyRef.current = nextKey;
    setSessionId(nextId);
    setItems([]);
    setNotes("");
    setUnknownBarcode(null);
    setLastOrder(null);
  };

  const resumeSession = (target: PersistedScanSession) => {
    if (!scope || typeof window === "undefined") return;
    const nextKey = scanSessionStorageKey(
      scope.businessId,
      scope.userId,
      target.sessionId
    );
    sessionStorage.setItem(
      tabActiveSessionKey(scope.businessId, scope.userId),
      target.sessionId
    );
    loadedKeyRef.current = nextKey;
    setSessionId(target.sessionId);
    setItems(target.items);
    setNotes(target.notes);
    setUnknownBarcode(null);
    setLastOrder(null);
  };

  const deleteSavedSession = (targetId: string) => {
    if (!scope || typeof window === "undefined") return;
    if (!window.confirm("Delete this saved draft scanning session?")) return;
    localStorage.removeItem(
      scanSessionStorageKey(scope.businessId, scope.userId, targetId)
    );
    if (targetId === sessionId) {
      startNewSession();
    }
    refreshSavedSessions();
  };

  const handleGenerateOrder = async () => {
    if (!activeBusiness || !sessionId || items.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/v2/purchase-orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-business-id": activeBusiness.id,
        },
        body: JSON.stringify({
          sourceSessionId: sessionId,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({
            productId: i.productId,
            barcode: i.barcode,
            quantity: i.quantity,
          })),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: { orderNumber: string; itemCount: number; deduplicated?: boolean };
        error?: string;
      };
      if (!res.ok || !json.data) {
        toast.error(json.error || "Could not generate order");
        return;
      }
      setLastOrder(json.data);
      toast.success(
        json.data.deduplicated
          ? `Order ${json.data.orderNumber} already created for this session`
          : `Draft order ${json.data.orderNumber} created`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Scan Parts to Order"
        description="Each tab runs its own safe scanning session. Stock only changes when received."
        backHref="/dashboard/stock"
        backLabel="Back to Stock"
        action={
          <SecondaryButton type="button" onClick={startNewSession}>
            <RotateCcw className="h-4 w-4" />
            <span>New Session</span>
          </SecondaryButton>
        }
      />

      {lastOrder && (
        <div className="flex flex-col gap-2 rounded-[0.75rem] border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-[16px] font-semibold">
              Draft Order {lastOrder.orderNumber} Created
            </p>
            <p className="text-[14px]">
              {lastOrder.itemCount} item(s) saved. Inventory was not changed.
            </p>
          </div>
          <StatusBadge
            label={lastOrder.deduplicated ? "Already Saved" : "Draft"}
            tone="success"
          />
        </div>
      )}

      <FormSection
        title="Scan or Enter Barcode"
        description={`Session: ${sessionId ? sessionId.slice(0, 18) : "initializing…"} · ${items.length} products · ${totalUnits} units`}
      >
        <form onSubmit={handleLookup} className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="scan-barcode-input" className="sr-only">
            Barcode
          </label>
          <input
            id="scan-barcode-input"
            type="text"
            autoComplete="off"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            placeholder="Scan barcode or type code…"
            className="h-12 flex-1 rounded-[0.625rem] border border-border bg-background px-4 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
          />
          <PrimaryButton type="submit" loading={lookingUp}>
            <ScanBarcode className="h-4 w-4" />
            <span>Add Part</span>
          </PrimaryButton>
          <SecondaryButton
            type="button"
            onClick={() =>
              toast.info("Use a USB/Bluetooth barcode scanner or type the code above.")
            }
          >
            <Camera className="h-4 w-4" />
            <span className="hidden sm:inline">Camera</span>
          </SecondaryButton>
        </form>

        {unknownBarcode && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[0.625rem] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Barcode <strong>{unknownBarcode}</strong> was not found. Your session items are safe.
            </span>
          </div>
        )}
      </FormSection>

      <div className="space-y-3">
        <h2 className="text-[18px] font-semibold text-foreground">
          Scanned Items ({items.length})
        </h2>

        {items.length === 0 ? (
          <EmptyState
            icon={ScanBarcode}
            title="No parts scanned yet"
            description="Scan a barcode above. Duplicate scans automatically increase quantity."
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <MobileDataCard
                key={item.productId}
                leading={
                  <div className="space-y-1">
                    <p className="text-[16px] font-semibold text-foreground">{item.name}</p>
                    <p className="text-[13px] text-muted-foreground tabular-nums">
                      Barcode: {item.barcode}
                    </p>
                  </div>
                }
                trailing={
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name}`}
                      onClick={() => updateQty(item.productId, -1)}
                      className="grid h-10 w-10 cursor-pointer place-items-center rounded-[0.625rem] border border-border bg-background hover:bg-muted"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-[2.5rem] text-center text-[16px] font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${item.name}`}
                      onClick={() => updateQty(item.productId, 1)}
                      className="grid h-10 w-10 cursor-pointer place-items-center rounded-[0.625rem] border border-border bg-background hover:bg-muted"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeLine(item.productId)}
                      className="ms-1 grid h-10 w-10 cursor-pointer place-items-center rounded-[0.625rem] border border-red-200 text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <FormSection title="Review & Generate Order">
          <FormField label="Order Notes (optional)" htmlFor="scan-notes">
            <input
              id="scan-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Urgent restock for weekend service"
              className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </FormField>
          <PrimaryButton
            type="button"
            loading={submitting}
            onClick={() => void handleGenerateOrder()}
            className="w-full sm:w-auto"
          >
            <ClipboardCheck className="h-4 w-4" />
            <span>Generate Draft Order ({totalUnits} units)</span>
          </PrimaryButton>
        </FormSection>
      )}

      {savedSessions.length > 0 && (
        <FormSection
          title={`Saved Draft Sessions (${savedSessions.length})`}
          description="Resume or remove draft sessions for this business and account."
        >
          <div className="space-y-2">
            {savedSessions.map((s) => {
              const isCurrent = s.sessionId === sessionId;
              const units = s.items.reduce((sum, i) => sum + i.quantity, 0);
              return (
                <div
                  key={s.sessionId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[0.625rem] border border-border bg-background p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-[14px] font-medium text-foreground">
                      {s.sessionId.slice(0, 22)}{" "}
                      {isCurrent && <StatusBadge label="Current" tone="info" className="ms-1.5" />}
                    </p>
                    <p className="text-[13px] text-muted-foreground tabular-nums">
                      {s.items.length} products · {units} units
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!isCurrent && (
                      <SecondaryButton
                        type="button"
                        onClick={() => resumeSession(s)}
                        className="min-h-[40px] px-3 text-[13px]"
                      >
                        Resume
                      </SecondaryButton>
                    )}
                    <SecondaryButton
                      type="button"
                      aria-label={`Delete session ${s.sessionId}`}
                      onClick={() => deleteSavedSession(s.sessionId)}
                      className="min-h-[40px] border-red-200 px-3 text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </SecondaryButton>
                  </div>
                </div>
              );
            })}
          </div>
        </FormSection>
      )}
    </PageContainer>
  );
}
