"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldAlert, Building2, Activity, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

interface PlatformBusiness {
  id: string;
  name: string;
  industry_type: string;
  status: "active" | "suspended" | "archived";
  created_at: string;
}

interface PlatformAnalytics {
  businesses: { total: number; active: number; suspended: number };
  users: { total: number };
  storage: { totalBytes: number };
}

interface AuditLog {
  id: string;
  admin_user_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  reason: string | null;
  created_at: string;
}

export default function PlatformAdminPage() {
  const [businesses, setBusinesses] = useState<PlatformBusiness[]>([]);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bizRes, anRes, logRes] = await Promise.all([
        fetch("/api/platform/businesses", { cache: "no-store" }),
        fetch("/api/platform/analytics", { cache: "no-store" }),
        fetch("/api/platform/audit-logs?limit=20", { cache: "no-store" }),
      ]);

      if (bizRes.status === 401 || bizRes.status === 403) {
        setError("Forbidden: Platform administrator access is required.");
        return;
      }
      if (!bizRes.ok || !anRes.ok || !logRes.ok) {
        setError("Failed to load platform administration data.");
        return;
      }

      const bizJson = (await bizRes.json()) as { data: PlatformBusiness[] };
      const anJson = (await anRes.json()) as PlatformAnalytics;
      const logJson = (await logRes.json()) as { data: AuditLog[] };

      setBusinesses(bizJson.data ?? []);
      setAnalytics(anJson);
      setLogs(logJson.data ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleStatus = async (biz: PlatformBusiness) => {
    const nextStatus = biz.status === "suspended" ? "active" : "suspended";
    const reason = window.prompt(`Reason to set ${biz.name} to ${nextStatus}:`);
    if (!reason || reason.trim().length < 3) return;

    const res = await fetch(`/api/platform/businesses/${biz.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, reason: reason.trim() }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(err.error || "Failed to update business status");
      return;
    }
    toast.success(`${biz.name} is now ${nextStatus}`);
    void loadData();
  };

  if (loading) {
    return <div className="min-h-screen p-8 text-sm text-muted-foreground">Loading platform console...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full rounded-[0.625rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{error}</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Building2 className="h-5 w-5" /> Platform Administration
        </h1>
        <Button variant="outline" size="sm" onClick={() => void loadData()} className="rounded-[0.625rem]">
          <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
        </Button>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="rounded-[0.625rem]">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground">Businesses (Active / Total)</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">
              {analytics.businesses.active} / {analytics.businesses.total}
            </CardContent>
          </Card>
          <Card className="rounded-[0.625rem]">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground">Registered Users</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{analytics.users.total}</CardContent>
          </Card>
          <Card className="rounded-[0.625rem]">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground">R2 Storage Used</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">
              {(analytics.storage.totalBytes / (1024 * 1024)).toFixed(2)} MB
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Registered Businesses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {businesses.map((b) => (
            <div key={b.id} className="flex items-center justify-between border rounded-[0.625rem] p-3 text-sm">
              <div>
                <p className="font-medium">{b.name}</p>
                <p className="text-xs text-muted-foreground">
                  {b.industry_type} · Status: <span className="font-semibold">{b.status}</span>
                </p>
              </div>
              <Button
                variant={b.status === "suspended" ? "default" : "destructive"}
                size="sm"
                onClick={() => void toggleStatus(b)}
                className="rounded-[0.625rem]"
              >
                {b.status === "suspended" ? "Reactivate" : "Suspend"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" /> Recent Audit Logs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="flex justify-between border-b pb-2">
              <span>
                <strong>{l.action}</strong> ({l.target_type}: {l.target_id ?? "—"}) — {l.reason ?? ""}
              </span>
              <span className="text-muted-foreground">{l.created_at}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
