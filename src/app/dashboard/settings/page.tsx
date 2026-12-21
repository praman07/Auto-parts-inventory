"use client";

import { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";
import {
  PageContainer,
  PageHeader,
  PrimaryButton,
  FormSection,
  FormField,
  LoadingState,
  ErrorState,
} from "@/components/admin/ui";

export default function SettingsPage() {
  const { activeBusiness, refreshSessionAndBusinesses } = useTenant();
  const [businessName, setBusinessName] = useState("");
  const [gstEnabled, setGstEnabled] = useState(true);
  const [taxRatePct, setTaxRatePct] = useState("18");
  const [lowStockDefault, setLowStockDefault] = useState("5");
  const [oversellPolicy, setOversellPolicy] = useState<"allow_and_flag" | "strict_reject">("allow_and_flag");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (!res.ok) throw new Error("Could not load settings.");
      const json = (await res.json()) as { data?: Record<string, unknown> };
      if (json.data) {
        setBusinessName(String(json.data.business_name || activeBusiness.name));
        setGstEnabled(Boolean(json.data.gst_enabled));
        setTaxRatePct(String((Number(json.data.default_tax_rate_bps ?? 1800) / 100).toFixed(0)));
        setLowStockDefault(String(json.data.low_stock_default_threshold ?? 5));
        setOversellPolicy(
          (json.data.oversell_policy as "allow_and_flag" | "strict_reject") || "allow_and_flag"
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settings.");
    } finally {
      setLoading(false);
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
        headers: {
          "Content-Type": "application/json",
          "x-business-id": activeBusiness.id,
        },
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
      toast.success("Settings saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your business name, tax rules, and stock preferences."
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void loadSettings()} />
      ) : loading ? (
        <LoadingState rows={3} />
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          <FormSection title="Business Information">
            <FormField label="Business Name" htmlFor="biz-name" required>
              <input
                id="biz-name"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              />
            </FormField>
          </FormSection>

          <FormSection title="GST & Tax" description="Applied automatically when creating bills.">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-medium text-foreground">
              <input
                type="checkbox"
                checked={gstEnabled}
                onChange={(e) => setGstEnabled(e.target.checked)}
                className="h-5 w-5 rounded border-border accent-primary"
              />
              <span>Enable GST on bills</span>
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Default GST Rate (%)" htmlFor="tax-rate">
                <input
                  id="tax-rate"
                  type="number"
                  min="0"
                  max="50"
                  value={taxRatePct}
                  onChange={(e) => setTaxRatePct(e.target.value)}
                  className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </FormField>

              <FormField label="Low-Stock Alert Level" htmlFor="low-stock">
                <input
                  id="low-stock"
                  type="number"
                  min="0"
                  value={lowStockDefault}
                  onChange={(e) => setLowStockDefault(e.target.value)}
                  className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection
            title="Offline & Stock Rules"
            description="Choose how sales made offline are handled when internet returns."
          >
            <FormField label="When stock is too low during sync" htmlFor="oversell-policy">
              <select
                id="oversell-policy"
                value={oversellPolicy}
                onChange={(e) =>
                  setOversellPolicy(e.target.value as "allow_and_flag" | "strict_reject")
                }
                className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                <option value="allow_and_flag">Accept sale &amp; flag for review</option>
                <option value="strict_reject">Reject sale if stock is insufficient</option>
              </select>
            </FormField>
          </FormSection>

          <div className="flex justify-end">
            <PrimaryButton type="submit" loading={saving} className="w-full sm:w-auto">
              <Save className="h-4 w-4" />
              <span>{saving ? "Saving…" : "Save Settings"}</span>
            </PrimaryButton>
          </div>
        </form>
      )}
    </PageContainer>
  );
}
