export interface ScannedLine {
  productId: string;
  name: string;
  barcode: string;
  quantity: number;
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
