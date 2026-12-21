"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signOut as betterAuthSignOut } from "@/lib/auth-client";
import { offlineDb } from "@/lib/offline/db";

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
  loading: boolean;
  switchBusiness: (businessId: string) => void;
  refreshSessionAndBusinesses: () => Promise<void>;
  logout: () => Promise<void>;
}

const ACTIVE_BIZ_STORAGE_KEY = "bhogal_active_business_id";
const TenantClientContext = createContext<TenantContextValue | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [businesses, setBusinesses] = useState<UserBusiness[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSessionAndBusinesses = useCallback(async () => {
    setLoading(true);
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
        return;
      }

      const meData = (await meRes.json()) as { user: AuthUser };
      setUser(meData.user);

      if (bizRes.ok) {
        const bizData = (await bizRes.json()) as { data: UserBusiness[] };
        const list = bizData.data ?? [];
        setBusinesses(list);

        const savedId =
          typeof window !== "undefined" ? localStorage.getItem(ACTIVE_BIZ_STORAGE_KEY) : null;
        const validSaved = list.find((b) => b.id === savedId && b.status === "active");
        const firstActive = list.find((b) => b.status === "active") ?? list[0] ?? null;
        const chosen = validSaved ?? firstActive;

        setActiveBusinessId(chosen?.id ?? null);
        if (chosen && typeof window !== "undefined") {
          localStorage.setItem(ACTIVE_BIZ_STORAGE_KEY, chosen.id);
        }
      } else {
        setBusinesses([]);
        setActiveBusinessId(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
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
      switchBusiness,
      refreshSessionAndBusinesses,
      logout,
    }),
    [user, businesses, activeBusiness, loading, switchBusiness, refreshSessionAndBusinesses, logout]
  );

  return <TenantClientContext.Provider value={value}>{children}</TenantClientContext.Provider>;
}

export function useTenant() {
  const ctx = useContext(TenantClientContext);
  if (!ctx) throw new Error("useTenant must be used inside TenantProvider");
  return ctx;
}
