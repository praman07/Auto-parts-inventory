export interface ScannedLine {
  productId: string;
  name: string;
  barcode: string;
  quantity: number;
  /** Units the most recent scan of this line counted for (1, or 5 with the ×5 boost). */
  lastScanUnits?: number;
  sellingPriceMinor?: number;
  stockQuantity?: number;
}

export const SCAN_MULTIPLIER = 5;

/** Add one scan of `product` to `lines` (duplicate scans increment quantity). */
export function applyScan(
  lines: ScannedLine[],
  product: Omit<ScannedLine, "quantity" | "lastScanUnits">
): ScannedLine[] {
  const idx = lines.findIndex((l) => l.productId === product.productId);
  if (idx === -1) {
    return [{ ...product, quantity: 1, lastScanUnits: 1 }, ...lines];
  }
  const next = [...lines];
  const line = next[idx];
  next[idx] = {
    ...line,
    ...product,
    quantity: line.quantity + 1,
    lastScanUnits: 1,
  };
  return next;
}

/**
 * Toggle the ×5 boost on the most recent scan of a line: 1 → 5 adds
 * (SCAN_MULTIPLIER - 1) units, 5 → 1 takes them back. Never drops below 1.
 */
export function toggleMultiplier(lines: ScannedLine[], productId: string): ScannedLine[] {
  return lines.map((l) => {
    if (l.productId !== productId) return l;
    const boosted = (l.lastScanUnits ?? 1) === SCAN_MULTIPLIER;
    const delta = SCAN_MULTIPLIER - 1;
    return boosted
      ? { ...l, quantity: Math.max(1, l.quantity - delta), lastScanUnits: 1 }
      : { ...l, quantity: l.quantity + delta, lastScanUnits: SCAN_MULTIPLIER };
  });
}

/** Internal codes are generated upper-case (INT-XXXXXXXXXXXX); tolerate typed lower-case. */
export function normalizeScannedCode(raw: string): string {
  const code = raw.trim();
  return /^int-/i.test(code) ? code.toUpperCase() : code;
}

export interface PersistedScanSession {
  sessionId: string;
  businessId: string;
  userId: string;
  items: ScannedLine[];
  notes: string;
  updatedAt: string;
}

const SESSION_PREFIX = "bhogal_scan_session_v2";
const TAB_ACTIVE_PREFIX = "bhogal_active_scan_session_tab";

export function makeScanSessionId(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? `scan-${crypto.randomUUID()}`
    : `scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function scanSessionKeyPrefix(businessId: string, userId: string): string {
  return `${SESSION_PREFIX}:${businessId}:${userId}:`;
}

export function scanSessionStorageKey(
  businessId: string,
  userId: string,
  sessionId: string
): string {
  return `${scanSessionKeyPrefix(businessId, userId)}${sessionId}`;
}

export function tabActiveSessionKey(businessId: string, userId: string): string {
  return `${TAB_ACTIVE_PREFIX}:${businessId}:${userId}`;
}

export function listScanSessions(
  storage: Pick<Storage, "length" | "key" | "getItem">,
  businessId: string,
  userId: string
): PersistedScanSession[] {
  const prefix = scanSessionKeyPrefix(businessId, userId);
  const out: PersistedScanSession[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k || !k.startsWith(prefix)) continue;
    try {
      const raw = storage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<PersistedScanSession>;
      if (
        parsed.sessionId &&
        parsed.businessId === businessId &&
        parsed.userId === userId &&
        Array.isArray(parsed.items)
      ) {
        out.push({
          sessionId: parsed.sessionId,
          businessId: parsed.businessId,
          userId: parsed.userId,
          items: parsed.items,
          notes: parsed.notes ?? "",
          updatedAt: parsed.updatedAt ?? "",
        });
      }
    } catch {
      // Skip corrupted entries
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
