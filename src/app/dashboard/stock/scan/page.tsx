"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import {
  ScanBarcode,
  Camera,
  CameraOff,
  Undo2,
  Minus,
  Plus,
  X,
  PackageCheck,
  ClipboardList,
  ChevronDown,
  PackagePlus,
  Trash2,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import Link from "@/components/ui/app-link";
import { useTenant } from "@/context/tenant-context";
import { lookupLocalBarcode } from "@/lib/offline/operations";
import lazyComponent from "@/lib/lazy-component";
import {
  applyScan,
  listScanSessions,
  makeScanSessionId,
  normalizeScannedCode,
  scanSessionStorageKey,
  tabActiveSessionKey,
  toggleMultiplier,
  SCAN_MULTIPLIER,
  type PersistedScanSession,
  type ScannedLine,
} from "@/lib/scan-sessions";
import { invalidateAfterMutation } from "@/lib/api-hooks";
import { NumberTicker } from "@/components/ui/motion-primitives";
import { cn } from "@/lib/utils";

const BarcodeScannerPanel = lazyComponent(
  () => import("@/components/barcode/barcode-scanner-dialog").then((m) => m.BarcodeScannerPanel),
  { ssr: false }
);

/** How long the scanned product card stays on stage before it docks into the list. */
const STAGE_MS = 1400;
const MORPH = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 } as const;

type Stage =
  | { kind: "found"; scanId: number; line: ScannedLine; offline?: boolean }
  | { kind: "missing"; scanId: number; code: string };

const rupees = (minor?: number) =>
  minor === undefined ? "—" : `₹${(minor / 100).toLocaleString("en-IN")}`;

export default function ScanStationPage() {
  const { activeBusiness, user } = useTenant();
  const qc = useQueryClient();

  const [sessionId, setSessionId] = useState("");
  const [items, setItems] = useState<ScannedLine[]>([]);
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<ScannedLine[][]>([]);
  const [savedSessions, setSavedSessions] = useState<PersistedScanSession[]>([]);
  const [code, setCode] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  const [stagePaused, setStagePaused] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [finishing, setFinishing] = useState<null | "receive" | "order">(null);
  const [done, setDone] = useState<null | { kind: "receive" | "order"; units: number; ref?: string }>(null);
  const [showDrafts, setShowDrafts] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scanCounter = useRef(0);
  const loadedKeyRef = useRef<string | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const scope = useMemo(
    () =>
      activeBusiness?.id && user?.id ? { businessId: activeBusiness.id, userId: user.id } : null,
    [activeBusiness?.id, user?.id]
  );

  /* ── Session persistence (per tab, per business + user) ─────────────── */

  const refreshSavedSessions = useCallback(() => {
    if (!scope) return setSavedSessions([]);
    setSavedSessions(listScanSessions(localStorage, scope.businessId, scope.userId));
  }, [scope]);

  useEffect(() => {
    if (!scope) {
      loadedKeyRef.current = null;
      return;
    }
    const tabKey = tabActiveSessionKey(scope.businessId, scope.userId);
    const nextId = sessionStorage.getItem(tabKey) || makeScanSessionId();
    const storageKey = scanSessionStorageKey(scope.businessId, scope.userId, nextId);
    let restored: ScannedLine[] = [];
    let restoredNotes = "";
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedScanSession>;
        if (parsed.businessId === scope.businessId && parsed.userId === scope.userId && Array.isArray(parsed.items)) {
          restored = parsed.items;
          restoredNotes = parsed.notes ?? "";
        }
      }
    } catch {
      /* corrupt entry */
    }
    sessionStorage.setItem(tabKey, nextId);
    setSessionId(nextId);
    setItems(restored);
    setNotes(restoredNotes);
    setHistory([]);
    setStage(null);
    loadedKeyRef.current = storageKey;
    setSavedSessions(listScanSessions(localStorage, scope.businessId, scope.userId));
  }, [scope]);

  useEffect(() => {
    if (!scope || !sessionId) return;
    const storageKey = scanSessionStorageKey(scope.businessId, scope.userId, sessionId);
    if (loadedKeyRef.current !== storageKey) return;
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
      /* quota */
    }
  }, [scope, sessionId, items, notes, refreshSavedSessions]);

  useEffect(() => {
    if (!scope) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key?.includes(`${scope.businessId}:${scope.userId}:`)) refreshSavedSessions();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [scope, refreshSavedSessions]);

  /* ── Mutations with undo ─────────────────────────────────────────────── */

  const historyRef = useRef(history);
  historyRef.current = history;

  const commit = useCallback((next: ScannedLine[]) => {
    // Capture the previous list now — a lazy updater would run after
    // itemsRef has already moved to `next` and record the wrong snapshot.
    const prev = itemsRef.current;
    setHistory((h) => [...h.slice(-29), prev]);
    itemsRef.current = next;
    setItems(next);
    setDone(null);
  }, []);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.length === 0) return;
    const prev = h[h.length - 1];
    itemsRef.current = prev;
    setItems(prev);
    setHistory(h.slice(0, -1));
    setStage(null);
  }, []);

  const focusInput = () => requestAnimationFrame(() => inputRef.current?.focus());

  /* ── Scanning ────────────────────────────────────────────────────────── */

  const lookup = useCallback(
    async (rawCode: string) => {
      const scanned = normalizeScannedCode(rawCode);
      if (!scanned || !activeBusiness) return;
      setLookingUp(true);
      const scanId = ++scanCounter.current;

      const land = (line: Omit<ScannedLine, "quantity" | "lastScanUnits">, offline?: boolean) => {
        const next = applyScan(itemsRef.current, line);
        commit(next);
        const landed = next.find((l) => l.productId === line.productId)!;
        setStage({ kind: "found", scanId, line: landed, offline });
        setStagePaused(false);
      };

      try {
        const res = await fetch(`/api/v2/barcodes/lookup?code=${encodeURIComponent(scanned)}`, {
          cache: "no-store",
          headers: { "x-business-id": activeBusiness.id },
        });
        if (res.ok) {
          const json = (await res.json()) as {
            data?: { id: string; name: string; selling_price_minor?: number; stock_quantity?: number };
          };
          const p = json.data;
          if (p?.id) {
            land({
              productId: p.id,
              name: p.name,
              barcode: scanned,
              sellingPriceMinor: p.selling_price_minor,
              stockQuantity: p.stock_quantity,
            });
            return;
          }
        }
        if (res.status !== 404 && res.status < 500) throw new Error(String(res.status));
        const local = await lookupLocalBarcode(activeBusiness.id, scanned).catch(() => null);
        if (local?.id) {
          land(
            {
              productId: local.id,
              name: local.name,
              barcode: scanned,
              sellingPriceMinor: local.sellingPriceMinor,
              stockQuantity: local.stockQuantity,
            },
            true
          );
          return;
        }
        setStage({ kind: "missing", scanId, code: scanned });
      } catch {
        const local = await lookupLocalBarcode(activeBusiness.id, scanned).catch(() => null);
        if (local?.id) {
          land(
            {
              productId: local.id,
              name: local.name,
              barcode: scanned,
              sellingPriceMinor: local.sellingPriceMinor,
              stockQuantity: local.stockQuantity,
            },
            true
          );
        } else {
          toast.error("Couldn't reach the server to look up that code. Try again.");
        }
      } finally {
        setLookingUp(false);
        focusInput();
      }
    },
    [activeBusiness, commit]
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code;
    setCode("");
    void lookup(c);
  };

  // Dock the staged card into the list after a beat (paused while hovered).
  useEffect(() => {
    if (!stage || stage.kind !== "found" || stagePaused) return;
    const t = window.setTimeout(() => setStage(null), STAGE_MS);
    return () => window.clearTimeout(t);
  }, [stage, stagePaused]);

  // Keyboard: any typing outside a field goes to the scan box (USB scanners
  // act like keyboards); Esc dismisses the card; Ctrl/Cmd+Z undoes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const inField = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !inField) {
        e.preventDefault();
        undo();
        return;
      }
      if (e.key === "Escape") setStage(null);
      if (!inField && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo]);

  /* ── Line actions ────────────────────────────────────────────────────── */

  const boost = (productId: string) => {
    const next = toggleMultiplier(itemsRef.current, productId);
    commit(next);
    const line = next.find((l) => l.productId === productId);
    if (stage?.kind === "found" && stage.line.productId === productId && line) {
      setStage({ ...stage, line });
    }
  };

  const step = (productId: string, delta: number) =>
    commit(
      itemsRef.current
        .map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + delta, lastScanUnits: 1 } : l))
        .filter((l) => l.quantity > 0)
    );

  const remove = (productId: string) => {
    const line = itemsRef.current.find((l) => l.productId === productId);
    commit(itemsRef.current.filter((l) => l.productId !== productId));
    if (line) toast(`Removed ${line.name}`, { action: { label: "Undo", onClick: undo } });
  };

  const newSession = () => {
    if (!scope) return;
    const nextId = makeScanSessionId();
    sessionStorage.setItem(tabActiveSessionKey(scope.businessId, scope.userId), nextId);
    loadedKeyRef.current = scanSessionStorageKey(scope.businessId, scope.userId, nextId);
    setSessionId(nextId);
    setItems([]);
    setNotes("");
    setHistory([]);
    setStage(null);
    focusInput();
  };

  const resume = (s: PersistedScanSession) => {
    if (!scope) return;
    sessionStorage.setItem(tabActiveSessionKey(scope.businessId, scope.userId), s.sessionId);
    loadedKeyRef.current = scanSessionStorageKey(scope.businessId, scope.userId, s.sessionId);
    setSessionId(s.sessionId);
    setItems(s.items);
    setNotes(s.notes);
    setHistory([]);
    setStage(null);
    setDone(null);
  };

  const deleteDraft = (id: string) => {
    if (!scope) return;
    localStorage.removeItem(scanSessionStorageKey(scope.businessId, scope.userId, id));
    if (id === sessionId) newSession();
    refreshSavedSessions();
  };

  /* ── Finish: receive into stock, or save as purchase order ──────────── */

  const totalUnits = items.reduce((s, l) => s + l.quantity, 0);

  const receiveIntoStock = async () => {
    if (!activeBusiness || items.length === 0) return;
    setFinishing("receive");
    const results = await Promise.allSettled(
      items.map(async (l) => {
        const res = await fetch("/api/v2/inventory/adjust", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
          body: JSON.stringify({
            productId: l.productId,
            quantityDelta: l.quantity,
            type: "purchase",
            notes: `Scan session ${sessionId.slice(5, 13)}`,
            // Same session + product + qty → server dedupes a retried request.
            idempotencyKey: `${sessionId}:${l.productId}:${l.quantity}`,
          }),
        });
        if (!res.ok) throw new Error(l.name);
        return l.productId;
      })
    );
    setFinishing(null);
    invalidateAfterMutation(qc, activeBusiness.id, "stock");
    const okIds = new Set(results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
    const failed = items.filter((l) => !okIds.has(l.productId));
    if (failed.length === 0) {
      newSession();
      setDone({ kind: "receive", units: totalUnits });
    } else {
      // Keep only what failed so a retry can't double-receive the rest.
      setItems(failed);
      toast.error(`${failed.length} line(s) failed: ${failed.map((f) => f.name).join(", ")}. Retry to receive them.`);
    }
  };

  const saveAsOrder = async () => {
    if (!activeBusiness || items.length === 0) return;
    setFinishing("order");
    try {
      const res = await fetch("/api/v2/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
        body: JSON.stringify({
          sourceSessionId: sessionId,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({ productId: i.productId, barcode: i.barcode, quantity: i.quantity })),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: { orderNumber: string; itemCount: number; deduplicated?: boolean };
        error?: string;
      };
      if (!res.ok || !json.data) {
        toast.error(json.error || "Could not save the order");
        return;
      }
      const units = totalUnits;
      newSession();
      setDone({ kind: "order", units, ref: json.data.orderNumber });
    } finally {
      setFinishing(null);
    }
  };

  /* ── Render ─────────────────────────────────────────────────────────── */

  const stagedId = stage?.kind === "found" ? stage.line.productId : null;
  const hasItems = items.length > 0;

  return (
    <div className="taste-scope">
      <LayoutGroup id="scan-station">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-14">
          {/* ── Left: the stage (focal point) ───────────────────────── */}
          <section aria-labelledby="scan-title" className="min-w-0 space-y-6 lg:pt-6">
            <div className="space-y-2">
              <h1 id="scan-title" className="text-[26px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--taste-ink)] sm:text-[30px]">
                Scan parts in
              </h1>
              <p className="max-w-md text-[14px] leading-relaxed text-[var(--taste-ink-soft)]">
                Each scan adds one. Same code again adds another — or tap <strong className="font-semibold text-[var(--taste-ink)]">×{SCAN_MULTIPLIER}</strong> to count a scan as a box of {SCAN_MULTIPLIER}.
              </p>
            </div>

            <form onSubmit={onSubmit} className="relative">
              <label htmlFor="scan-input" className="sr-only">Barcode</label>
              <ScanBarcode className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--taste-ink-soft)]" strokeWidth={1.75} />
              <input
                id="scan-input"
                ref={inputRef}
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                inputMode="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Scan or type a barcode"
                className="h-14 w-full rounded-[0.875rem] bg-white pl-12 pr-36 font-mono text-[16px] tracking-wide text-[var(--taste-ink)] shadow-[0_0_0_1px_var(--taste-line),0_1px_2px_rgba(0,0,0,0.04)] outline-none transition-shadow duration-150 placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-400 focus:shadow-[0_0_0_1px_#3074fe,0_0_0_4px_rgba(48,116,254,0.15)]"
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCameraOn((v) => !v)}
                  aria-pressed={cameraOn}
                  aria-label={cameraOn ? "Turn camera off" : "Scan with camera"}
                  className="grid h-10 w-10 cursor-pointer place-items-center rounded-[0.625rem] text-[var(--taste-ink-soft)] transition-[background-color,transform] duration-150 hover:bg-[var(--taste-surface-muted)] active:scale-95"
                >
                  {cameraOn ? <CameraOff className="h-[18px] w-[18px]" /> : <Camera className="h-[18px] w-[18px]" />}
                </button>
                <button
                  type="submit"
                  disabled={!code.trim() || lookingUp}
                  className="taste-btn-primary inline-flex h-10 min-w-[72px] cursor-pointer items-center justify-center px-3.5 text-[13px] font-medium transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                </button>
              </div>
            </form>

            <AnimatePresence initial={false}>
              {cameraOn && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <BarcodeScannerPanel onDetected={(c: string) => void lookup(c)} onClose={() => setCameraOn(false)} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Stage: the product card for the latest scan */}
            <div className="relative min-h-[188px]" aria-live="polite">
              <AnimatePresence mode="popLayout">
                {stage?.kind === "found" ? (
                  <motion.article
                    key={`stage-${stage.line.productId}`}
                    layoutId={`line-${stage.line.productId}`}
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={MORPH}
                    // Pause only on deliberate pointer movement: a pointer that
                    // merely rests where the card appears must not freeze it.
                    onPointerMove={() => !stagePaused && setStagePaused(true)}
                    onPointerLeave={() => setStagePaused(false)}
                    onFocusCapture={() => setStagePaused(true)}
                    onBlurCapture={() => setStagePaused(false)}
                    className="taste-card relative overflow-hidden p-5 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Added{stage.offline ? " · offline cache" : ""}
                        </p>
                        <motion.h2 layout="position" className="line-clamp-2 break-words text-[20px] font-medium leading-snug tracking-[-0.01em] text-[var(--taste-ink)]">
                          {stage.line.name}
                        </motion.h2>
                        <p className="truncate font-mono text-[12.5px] text-[var(--taste-ink-soft)]">{stage.line.barcode}</p>
                      </div>
                      <motion.div layout="position" className="shrink-0 text-right">
                        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--taste-ink-soft)]">In this session</p>
                        <p className="text-[34px] font-semibold leading-none tracking-[-0.03em] text-[var(--taste-ink)]">
                          <NumberTicker value={stage.line.quantity} />
                        </p>
                      </motion.div>
                    </div>

                    <dl className="mt-5 grid grid-cols-2 gap-4 text-[13px] sm:max-w-xs">
                      <div>
                        <dt className="text-[var(--taste-ink-soft)]">Price</dt>
                        <dd className="font-medium tabular-nums text-[var(--taste-ink)]">{rupees(stage.line.sellingPriceMinor)}</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--taste-ink-soft)]">On shelf now</dt>
                        <dd className="font-medium tabular-nums text-[var(--taste-ink)]">{stage.line.stockQuantity ?? "—"}</dd>
                      </div>
                    </dl>

                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <MultiplierChip
                        boosted={(stage.line.lastScanUnits ?? 1) === SCAN_MULTIPLIER}
                        onToggle={() => boost(stage.line.productId)}
                        size="lg"
                      />
                      <button
                        type="button"
                        onClick={undo}
                        className="taste-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium transition-transform active:scale-[0.97]"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Undo
                      </button>
                      <span className="ms-auto hidden text-[12px] text-[var(--taste-ink-soft)] sm:inline">
                        {stagePaused ? "Paused — move away to file it" : "Filing into the list…"}
                      </span>
                    </div>

                    {!stagePaused && (
                      <motion.span
                        key={`bar-${stage.scanId}-${stage.line.quantity}`}
                        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#3074fe]/70"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: STAGE_MS / 1000, ease: "linear" }}
                        aria-hidden
                      />
                    )}
                  </motion.article>
                ) : stage?.kind === "missing" ? (
                  <motion.div
                    key={`missing-${stage.scanId}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    role="alert"
                    className="rounded-[0.75rem] bg-amber-50 p-5 ring-1 ring-amber-200/80"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[15px] font-medium text-amber-950">No part has this code yet</p>
                        <p className="truncate font-mono text-[13px] text-amber-900/80">{stage.code}</p>
                        <p className="text-[13px] text-amber-900/80">Your session is untouched.</p>
                      </div>
                      <button type="button" aria-label="Dismiss" onClick={() => setStage(null)} className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-amber-900/70 hover:bg-amber-100">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <Link
                      href={`/dashboard/inventory/new?barcode=${encodeURIComponent(stage.code)}`}
                      className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-[0.625rem] bg-amber-950 px-3 text-[13px] font-medium text-amber-50 transition-transform active:scale-[0.97]"
                    >
                      <PackagePlus className="h-3.5 w-3.5" /> Create part with this code
                    </Link>
                  </motion.div>
                ) : done ? (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="rounded-[0.75rem] bg-emerald-50 p-5 ring-1 ring-emerald-200/80"
                  >
                    <p className="text-[15px] font-medium text-emerald-950">
                      {done.kind === "receive"
                        ? `${done.units} units received into stock`
                        : `Draft order ${done.ref} saved (${done.units} units)`}
                    </p>
                    <p className="mt-1 text-[13px] text-emerald-900/80">
                      {done.kind === "receive" ? "Shelf counts are updated." : "Stock changes when you receive it."} A fresh session is ready.
                    </p>
                    <Link href="/dashboard/inventory" className="mt-3 inline-flex text-[13px] font-medium text-emerald-900 underline-offset-4 hover:underline">
                      View in Products →
                    </Link>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex min-h-[188px] flex-col items-start justify-center gap-2 rounded-[0.75rem] border border-dashed border-black/[0.08] px-6"
                  >
                    <p className="text-[14px] font-medium text-[var(--taste-ink)]">Ready when you are</p>
                    <p className="max-w-sm text-[13px] leading-relaxed text-[var(--taste-ink-soft)]">
                      Point a USB/Bluetooth scanner anywhere on this page, use the camera, or type a code. No barcode yet?{" "}
                      <Link href="/dashboard/inventory/new" className="font-medium text-[#3074fe] underline-offset-4 hover:underline">
                        Add a part
                      </Link>{" "}
                      and we&apos;ll make one.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>

          {/* ── Right: this session (compact docked items) ──────────── */}
          <aside aria-labelledby="session-title" className="min-w-0 lg:sticky lg:top-6">
            <div className="flex items-end justify-between gap-3 pb-3">
              <div>
                <h2 id="session-title" className="text-[13px] font-medium text-[var(--taste-ink-soft)]">This session</h2>
                <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--taste-ink)]">
                  <NumberTicker value={totalUnits} /> <span className="text-[14px] font-medium tracking-normal text-[var(--taste-ink-soft)]">{totalUnits === 1 ? "unit" : "units"} · {items.length} {items.length === 1 ? "part" : "parts"}</span>
                </p>
              </div>
              <div className="flex items-center gap-1">
                <IconButton label="Undo last change (Ctrl+Z)" onClick={undo} disabled={history.length === 0}>
                  <Undo2 className="h-4 w-4" />
                </IconButton>
                <IconButton label="Start a new session" onClick={newSession} disabled={!hasItems}>
                  <Plus className="h-4 w-4" />
                </IconButton>
              </div>
            </div>

            <motion.ul layout className="max-h-[52vh] space-y-1.5 overflow-y-auto overscroll-contain pe-1">
              <AnimatePresence initial={false}>
                {items.map((line) =>
                  line.productId === stagedId ? null : (
                    <motion.li
                      key={line.productId}
                      layout
                      layoutId={`line-${line.productId}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={MORPH}
                      className="group flex items-center gap-3 rounded-[0.75rem] bg-white px-3 py-2.5 shadow-[0_0_0_1px_var(--taste-line),0_1px_2px_rgba(0,0,0,0.03)]"
                    >
                      <div className="min-w-0 flex-1">
                        <motion.p layout="position" className="truncate text-[14px] font-medium text-[var(--taste-ink)]" title={line.name}>
                          {line.name}
                        </motion.p>
                        <p className="truncate font-mono text-[11.5px] text-[var(--taste-ink-soft)]">{line.barcode}</p>
                      </div>
                      <MultiplierChip
                        boosted={(line.lastScanUnits ?? 1) === SCAN_MULTIPLIER}
                        onToggle={() => boost(line.productId)}
                      />
                      <div className="flex items-center rounded-[0.625rem] bg-[var(--taste-surface-muted)]">
                        <StepButton label={`One less ${line.name}`} onClick={() => step(line.productId, -1)}>
                          <Minus className="h-3.5 w-3.5" />
                        </StepButton>
                        <span className="min-w-[2.25rem] text-center text-[14px] font-semibold text-[var(--taste-ink)]">
                          <NumberTicker value={line.quantity} duration={0.35} />
                        </span>
                        <StepButton label={`One more ${line.name}`} onClick={() => step(line.productId, 1)}>
                          <Plus className="h-3.5 w-3.5" />
                        </StepButton>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${line.name}`}
                        onClick={() => remove(line.productId)}
                        className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-zinc-400 opacity-100 transition-[opacity,color] hover:text-red-600 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </motion.li>
                  )
                )}
              </AnimatePresence>
            </motion.ul>

            {!hasItems && !stagedId && (
              <p className="rounded-[0.75rem] bg-[var(--taste-surface-muted)] px-4 py-6 text-center text-[13px] text-[var(--taste-ink-soft)]">
                Scanned parts collect here.
              </p>
            )}

            <AnimatePresence initial={false}>
              {hasItems && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="mt-5 space-y-2"
                >
                  <button
                    type="button"
                    onClick={() => void receiveIntoStock()}
                    disabled={!!finishing}
                    className="taste-btn-primary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 px-4 text-[14px] font-medium transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {finishing === "receive" ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                    Receive {totalUnits} into stock
                  </button>
                  <details className="group/order">
                    <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-center gap-1.5 rounded-[0.625rem] text-[13px] font-medium text-[var(--taste-ink-soft)] transition-colors hover:text-[var(--taste-ink)] [&::-webkit-details-marker]:hidden">
                      <ClipboardList className="h-3.5 w-3.5" /> Or save as a purchase order
                      <ChevronDown className="h-3.5 w-3.5 transition-transform group-open/order:rotate-180" />
                    </summary>
                    <div className="space-y-2 pt-2">
                      <label htmlFor="scan-notes" className="sr-only">Order notes</label>
                      <input
                        id="scan-notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Note for the supplier (optional)"
                        className="h-10 w-full rounded-[0.625rem] bg-white px-3 text-[14px] shadow-[0_0_0_1px_var(--taste-line)] outline-none focus:shadow-[0_0_0_1px_#3074fe,0_0_0_4px_rgba(48,116,254,0.15)]"
                      />
                      <button
                        type="button"
                        onClick={() => void saveAsOrder()}
                        disabled={!!finishing}
                        className="taste-btn-secondary inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 px-4 text-[13px] font-medium transition-transform active:scale-[0.98] disabled:opacity-60"
                      >
                        {finishing === "order" && <Loader2 className="h-4 w-4 animate-spin" />}
                        Save draft order — stock unchanged
                      </button>
                    </div>
                  </details>
                </motion.div>
              )}
            </AnimatePresence>

            {savedSessions.filter((s) => s.sessionId !== sessionId).length > 0 && (
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => setShowDrafts((v) => !v)}
                  aria-expanded={showDrafts}
                  className="flex w-full cursor-pointer items-center justify-between rounded-[0.625rem] py-1 text-[13px] font-medium text-[var(--taste-ink-soft)] hover:text-[var(--taste-ink)]"
                >
                  Unfinished sessions ({savedSessions.filter((s) => s.sessionId !== sessionId).length})
                  <ChevronDown className={cn("h-4 w-4 transition-transform", showDrafts && "rotate-180")} />
                </button>
                <AnimatePresence initial={false}>
                  {showDrafts && (
                    <motion.ul
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-1 overflow-hidden pt-2"
                    >
                      {savedSessions
                        .filter((s) => s.sessionId !== sessionId)
                        .map((s) => (
                          <li key={s.sessionId} className="flex items-center gap-2 rounded-[0.625rem] px-2 py-1.5 text-[13px] hover:bg-[var(--taste-surface-muted)]">
                            <span className="min-w-0 flex-1 truncate text-[var(--taste-ink)]">
                              {s.items.length} parts · {s.items.reduce((n, i) => n + i.quantity, 0)} units
                              <span className="text-[var(--taste-ink-soft)]"> · {s.updatedAt ? new Date(s.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}</span>
                            </span>
                            <button type="button" onClick={() => resume(s)} className="cursor-pointer rounded-md px-2 py-1 font-medium text-[#3074fe] hover:bg-white">
                              Resume
                            </button>
                            <button type="button" aria-label="Delete session" onClick={() => deleteDraft(s.sessionId)} className="grid h-7 w-7 cursor-pointer place-items-center rounded-md text-zinc-400 hover:bg-white hover:text-red-600">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </aside>
        </div>
      </LayoutGroup>
    </div>
  );
}

function MultiplierChip({ boosted, onToggle, size = "sm" }: { boosted: boolean; onToggle: () => void; size?: "sm" | "lg" }) {
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      aria-pressed={boosted}
      title={boosted ? `Counted as ${SCAN_MULTIPLIER} — click to count as 1` : `Count this scan as ${SCAN_MULTIPLIER}`}
      whileTap={{ scale: 0.92 }}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full font-semibold tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#3074fe]/40",
        size === "lg" ? "h-9 px-3.5 text-[13px]" : "h-7 px-2.5 text-[12px]",
        boosted
          ? "bg-[#3074fe] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
          : "bg-[var(--taste-surface-muted)] text-[var(--taste-ink-soft)] hover:text-[var(--taste-ink)]"
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={boosted ? "on" : "off"}
          initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
          transition={{ duration: 0.16 }}
        >
          {size === "lg"
            ? boosted
              ? `Counted as ${SCAN_MULTIPLIER} ✓`
              : `Count as ×${SCAN_MULTIPLIER}`
            : boosted
              ? `×${SCAN_MULTIPLIER} ✓`
              : `×${SCAN_MULTIPLIER}`}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-8 w-8 cursor-pointer place-items-center rounded-[0.5rem] text-[var(--taste-ink-soft)] transition-[background-color,transform] duration-100 hover:bg-white hover:text-[var(--taste-ink)] active:scale-90"
    >
      {children}
    </button>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-9 w-9 cursor-pointer place-items-center rounded-[0.625rem] text-[var(--taste-ink-soft)] transition-[background-color,transform,opacity] duration-150 hover:bg-[var(--taste-surface-muted)] hover:text-[var(--taste-ink)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
    >
      {children}
    </button>
  );
}
