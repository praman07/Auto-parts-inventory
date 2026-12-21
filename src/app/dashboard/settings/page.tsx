"use client";

import { useCallback, useEffect, useState } from "react";
import { Settings, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

export default function SettingsPage() {
  const { activeBusiness, refreshSessionAndBusinesses } = useTenant();
  const [businessName, setBusinessName] = useState("");
  const [gstEnabled, setGstEnabled] = useState(true);
  const [taxRatePct, setTaxRatePct] = useState("18");
  const [lowStockDefault, setLowStockDefault] = useState("5");
  const [oversellPolicy, setOversellPolicy] = useState<"allow_and_flag" | "strict_reject">("allow_and_flag");
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch("/api/settings", {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: any };
      if (json.data) {
        setBusinessName(json.data.business_name || activeBusiness.name);
        setGstEnabled(Boolean(json.data.gst_enabled));
        setTaxRatePct(String((Number(json.data.default_tax_rate_bps ?? 1800) / 100).toFixed(0)));
        setLowStockDefault(String(json.data.low_stock_default_threshold ?? 5));
        setOversellPolicy(json.data.oversell_policy || "allow_and_flag");
      }
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
        body: JSON.stringify({
          businessName: businessName.trim(),
          gstEnabled,
          defaultTaxRateBps: Math.round(Number(taxRatePct || 0) * 100),
          lowStockDefaultThreshold: Math.max(0, Math.floor(Number(lowStockDefault || 5))),
          oversellPolicy,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(err.error || "Failed to save settings");
        return;
      }
      await refreshSessionAndBusinesses();
      toast.success("Business settings saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <Settings className="h-5 w-5" /> Shop Control &amp; Settings
      </h1>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Business &amp; Tax Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-xs font-medium">Business Name</label>
              <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="flex items-center gap-2 text-sm pt-5">
                <input type="checkbox" checked={gstEnabled} onChange={(e) => setGstEnabled(e.target.checked)} />
                GST Enabled
              </label>
              <div>
                <label className="text-xs font-medium">Default GST Rate (%)</label>
                <Input type="number" min="0" max="50" value={taxRatePct} onChange={(e) => setTaxRatePct(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium">Default Low-Stock Limit</label>
                <Input type="number" min="0" value={lowStockDefault} onChange={(e) => setLowStockDefault(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Offline Oversell Policy</label>
              <select
                value={oversellPolicy}
                onChange={(e) => setOversellPolicy(e.target.value as "allow_and_flag" | "strict_reject")}
                className="w-full h-9 rounded-[0.625rem] border bg-background px-3 text-sm mt-1"
              >
                <option value="allow_and_flag">Allow Offline Sync &amp; Flag for Review</option>
                <option value="strict_reject">Strict Reject Insufficient Stock</option>
              </select>
            </div>

            <Button type="submit" disabled={saving} className="rounded-[0.625rem]">
              <Save className="h-4 w-4 mr-1.5" /> {saving ? "Saving..." : "Save Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
