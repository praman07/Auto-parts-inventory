"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signOut as betterAuthSignOut } from "@/lib/auth-client";
import { offlineDb } from "@/lib/offline/db";
import { clearPersistedQueryCache } from "@/lib/query-persist";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface UserBusiness {
  id: string;
  name: string;
  industry_type: string;
  currency_symbol: string;
  timezone: string;
  status: "active" | "suspended" | "archived";
  role_id: string;
  membership_id: string;
}

interface TenantContextValue {
  user: AuthUser | null;
  businesses: UserBusiness[];
  activeBusiness: UserBusiness | null;
  /** True only until we know who the user is (no snapshot and first fetch pending). */
  loading: boolean;
  /** True while a background re-check of session/businesses is running. */
  refreshing: boolean;
  switchBusiness: (businessId: string) => void;
  refreshSessionAndBusinesses: () => Promise<void>;
  logout: () => Promise<void>;
}

const ACTIVE_BIZ_STORAGE_KEY = "bhogal_active_business_id";
/**
 * Last known user + businesses. Lets the dashboard shell (navbar included)
 * render immediately on reload and stay mounted during re-validation, instead
 * of flashing a nav-less skeleton. The server remains the source of truth:
 * the snapshot is replaced (or cleared on 401) as soon as /api/auth/me answers.
 */
const TENANT_SNAPSHOT_KEY = "bhogal_tenant_snapshot_v1";

interface TenantSnapshot {
  user: AuthUser;
  businesses: UserBusiness[];
}

function readSnapshot(): TenantSnapshot | null {
  try {
    const raw = localStorage.getItem(TENANT_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TenantSnapshot>;
    if (!parsed.user?.id || !Array.isArray(parsed.businesses)) return null;
    return { user: parsed.user, businesses: parsed.businesses };
  } catch {
    return null;
  }
}

function writeSnapshot(snapshot: TenantSnapshot | null) {
  try {
    if (snapshot) localStorage.setItem(TENANT_SNAPSHOT_KEY, JSON.stringify(snapshot));
    else localStorage.removeItem(TENANT_SNAPSHOT_KEY);
  } catch {
    /* quota / private mode */
  }
}

function pickActive(list: UserBusiness[]): UserBusiness | null {
  const savedId = localStorage.getItem(ACTIVE_BIZ_STORAGE_KEY);
  const validSaved = list.find((b) => b.id === savedId && b.status === "active");
  return validSaved ?? list.find((b) => b.status === "active") ?? list[0] ?? null;
}
const TenantClientContext = createContext<TenantContextValue | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [businesses, setBusinesses] = useState<UserBusiness[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const refreshSessionAndBusinesses = useCallback(async () => {
    setRefreshing(true);
    try {
      // Fetch session and businesses in parallel — both are independent
      const [meRes, bizRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/v2/businesses", { cache: "no-store" }),
      ]);

      if (!meRes.ok) {
        setUser(null);
        setBusinesses([]);
        setActiveBusinessId(null);
        writeSnapshot(null);
        return;
      }

      const meData = (await meRes.json()) as { user: AuthUser };
      setUser(meData.user);

      if (bizRes.ok) {
        const bizData = (await bizRes.json()) as { data: UserBusiness[] };
        const list = bizData.data ?? [];
        setBusinesses(list);

        const chosen = pickActive(list);
        writeSnapshot({ user: meData.user, businesses: list });

        setActiveBusinessId(chosen?.id ?? null);
        if (chosen && typeof window !== "undefined") {
          localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, chosen.id);
        }
      } else {
        setBusinesses([]);
        setActiveBusinessId(null);
      }
    } catch {
      // Network failure: keep whatever we restored from the snapshot so the
      // app stays usable offline; the next refresh will reconcile.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Restore instantly from the snapshot (client-only, after hydration), then
    // re-validate against the server in the background.
    const snap = readSnapshot();
    if (snap) {
      setUser(snap.user);
      setBusinesses(snap.businesses);
      setActiveBusinessId(pickActive(snap.businesses)?.id ?? null);
      setLoading(false);
    }
    void refreshSessionAndBusinesses();
  }, [refreshSessionAndBusinesses]);

  const switchBusiness = useCallback(
    (businessId: string) => {
      const target = businesses.find((b) => b.id === businessId);
      if (!target) return;
      setActiveBusinessId(target.id);
      if (typeof window !== "undefined") {
        localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, target.id);
      }
    },
    [businesses]
  );

  const logout = useCallback(async () => {
    try {
      await betterAuthSignOut();
      await offlineDb.clearAllLocalData().catch(() => {});
      if (typeof window !== "undefined") {
        localStorage.removeItem(ACTIVE_BIZ_STORAGE_KEY);
      }
      writeSnapshot(null);
      clearPersistedQueryCache();
    } finally {
      setUser(null);
      setBusinesses([]);
      setActiveBusinessId(null);
    }
  }, []);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === activeBusinessId) ?? null,
    [businesses, activeBusinessId]
  );

  const value = useMemo(
    () => ({
      user,
      businesses,
      activeBusiness,
      loading,
      refreshing,
      switchBusiness,
      refreshSessionAndBusinesses,
      logout,
    }),
    [user, businesses, activeBusiness, loading, refreshing, switchBusiness, refreshSessionAndBusinesses, logout]
  );

  return <TenantClientContext.Provider value={value}>{children}</TenantClientContext.Provider>;
}

export function useTenant() {
  const ctx = useContext(TenantClientContext);
  if (!ctx) throw new Error("useTenant must be used inside TenantProvider");
  return ctx;
}
