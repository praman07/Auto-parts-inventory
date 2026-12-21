"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReceiptText, RotateCcw, RefreshCw, Plus } from "lucide-react";
import Link from "@/components/ui/app-link";
import { useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";
import {
  PageContainer,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SearchField,
  FilterBar,
  StatusBadge,
  EmptyState,
  LoadingState,
  ErrorState,
  MobileDataCard,
} from "@/components/admin/ui";

interface SaleRow {
  id: string;
  total_amount_minor: number;
  status: string;
  created_at: string;
}

type StatusFilter = "all" | "completed" | "cancelled";

export default function OrdersPage() {
  const { activeBusiness } = useTenant();
  const router = useRouter();
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadSales = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/sales?limit=50", {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (!res.ok) throw new Error("Could not load bills.");
      const json = (await res.json()) as { data?: SaleRow[] };
      setSales(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bills.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sales.filter((s) => {
      const matchesStatus = statusFilter === "all" || s.status === statusFilter;
      const matchesSearch =
        !q ||
        s.id.toLowerCase().includes(q) ||
        String(Number(s.total_amount_minor) / 100).includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [sales, search, statusFilter]);

  const handleCancel = async (saleId: string) => {
    if (!activeBusiness) return;
    const confirmed = window.confirm(
      "Cancel this bill and restore all sold items back to stock?"
    );
    if (!confirmed) return;

    setCancellingId(saleId);
    try {
      const res = await fetch(`/api/v2/sales/${saleId}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-business-id": activeBusiness.id,
        },
        body: JSON.stringify({
          reason: "Cancelled from bills list",
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Could not cancel bill");
        return;
      }
      toast.success("Bill cancelled and stock restored");
      void loadSales();
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Bills"
        description="Search past sales, review totals, or cancel a bill."
        action={
          <>
            <SecondaryButton type="button" onClick={() => void loadSales()}>
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={() => router.push("/dashboard/sale")}>
              <Plus className="h-4 w-4" />
              <span>New Sale</span>
            </PrimaryButton>
          </>
        }
      />

      <div className="space-y-3">
        <SearchField
          label="Search bills"
          value={search}
          onChange={setSearch}
          placeholder="Search by bill ID or amount…"
        />
        <FilterBar<StatusFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { label: "All", value: "all" },
            { label: "Completed", value: "completed" },
            { label: "Cancelled", value: "cancelled" },
          ]}
        />
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void loadSales()} />
      ) : loading ? (
        <LoadingState rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No bills found"
          description={
            search || statusFilter !== "all"
              ? "Try clearing your search or selecting All."
              : "Completed sales will appear here."
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((s) => (
            <MobileDataCard
              key={s.id}
              leading={
                <Link
                  href={`/dashboard/orders/${s.id}`}
                  className="block space-y-1 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <p className="text-[18px] font-semibold tabular-nums text-foreground">
                    ₹{(Number(s.total_amount_minor) / 100).toLocaleString("en-IN")}
                  </p>
                  <p className="text-[14px] text-muted-foreground">
                    {new Date(s.created_at).toLocaleString("en-IN")} · Bill #{s.id.slice(0, 8)}
                  </p>
                </Link>
              }
              trailing={
                <StatusBadge
                  label={s.status === "completed" ? "Completed" : "Cancelled"}
                  tone={s.status === "completed" ? "success" : "danger"}
                />
              }
              footer={
                s.status === "completed" ? (
                  <SecondaryButton
                    type="button"
                    disabled={cancellingId === s.id}
                    onClick={() => void handleCancel(s.id)}
                    className="min-h-[44px] text-[14px]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{cancellingId === s.id ? "Cancelling…" : "Cancel & Restore Stock"}</span>
                  </SecondaryButton>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
