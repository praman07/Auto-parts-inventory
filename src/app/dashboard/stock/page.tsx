"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Boxes, Plus, ScanBarcode } from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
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

interface StockMovementRow {
  id: string;
  product_name: string;
  product_sku: string | null;
  type: string;
  quantity: number;
  notes: string | null;
  user_name: string | null;
  created_at: string;
}

type FilterValue = "all" | "purchase" | "sale" | "adjustment" | "cancellation";

const TYPE_LABELS: Record<string, string> = {
  purchase: "Received",
  initial: "Opening Stock",
  sale: "Sold",
  adjustment: "Adjusted",
  cancellation: "Returned",
};

export default function StockMovementsPage() {
  const { activeBusiness } = useTenant();
  const router = useRouter();
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterValue>("all");

  const loadMovements = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/stock", {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (!res.ok) throw new Error("Could not load stock history.");
      const json = (await res.json()) as { data?: StockMovementRow[] };
      setMovements(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load stock history.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadMovements();
  }, [loadMovements]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return movements.filter((m) => {
      const matchesType =
        typeFilter === "all" ||
        m.type === typeFilter ||
        (typeFilter === "purchase" && m.type === "initial");
      const matchesSearch =
        !q ||
        m.product_name.toLowerCase().includes(q) ||
        (m.product_sku ?? "").toLowerCase().includes(q) ||
        (m.notes ?? "").toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [movements, search, typeFilter]);

  const stockIn = filtered.filter((m) => m.quantity > 0).reduce((s, m) => s + m.quantity, 0);
  const stockOut = filtered.filter((m) => m.quantity < 0).reduce((s, m) => s + Math.abs(m.quantity), 0);
  const netChange = stockIn - stockOut;

  return (
    <PageContainer>
      <PageHeader
        title="Stock"
        description="Track every item added, sold, adjusted, or returned."
        action={
          <>
            <SecondaryButton
              type="button"
              onClick={() => router.push("/dashboard/stock/scan")}
            >
              <ScanBarcode className="h-4 w-4" />
              <span>Scan to Order</span>
            </SecondaryButton>
            <PrimaryButton
              type="button"
              onClick={() => router.push("/dashboard/inventory?action=update-stock")}
            >
              <Plus className="h-4 w-4" />
              <span>Receive Stock</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-[0.75rem] border border-border bg-card p-4">
          <p className="text-[13px] font-medium text-muted-foreground">Stock In</p>
          <p className="mt-1 text-[24px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            +{stockIn}
          </p>
        </div>
        <div className="rounded-[0.75rem] border border-border bg-card p-4">
          <p className="text-[13px] font-medium text-muted-foreground">Stock Out</p>
          <p className="mt-1 text-[24px] font-semibold tabular-nums text-red-700 dark:text-red-400">
            -{stockOut}
          </p>
        </div>
        <div className="rounded-[0.75rem] border border-border bg-card p-4">
          <p className="text-[13px] font-medium text-muted-foreground">Net Change</p>
          <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
            {netChange >= 0 ? `+${netChange}` : netChange}
          </p>
        </div>
        <div className="rounded-[0.75rem] border border-border bg-card p-4">
          <p className="text-[13px] font-medium text-muted-foreground">Entries</p>
          <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
            {filtered.length}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <SearchField
          label="Search stock movements"
          value={search}
          onChange={setSearch}
          placeholder="Search product name, SKU, or note…"
        />
        <FilterBar<FilterValue>
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { label: "All", value: "all" },
            { label: "Received", value: "purchase" },
            { label: "Sold", value: "sale" },
            { label: "Adjusted", value: "adjustment" },
            { label: "Returned", value: "cancellation" },
          ]}
        />
      </div>

      {/* List */}
      {error ? (
        <ErrorState message={error} onRetry={() => void loadMovements()} />
      ) : loading ? (
        <LoadingState rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No stock movements found"
          description={
            search || typeFilter !== "all"
              ? "Try clearing your search or choosing another filter."
              : "Stock additions, sales, and adjustments will appear here automatically."
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((m) => {
            const positive = m.quantity >= 0;
            const label = TYPE_LABELS[m.type] ?? m.type;
            return (
              <MobileDataCard
                key={m.id}
                leading={
                  <div className="space-y-1">
                    <p className="truncate text-[16px] font-semibold text-foreground">
                      {m.product_name}
                      {m.product_sku ? (
                        <span className="ms-2 text-[13px] font-normal text-muted-foreground">
                          {m.product_sku}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[14px] text-muted-foreground">
                      {m.notes || "No note"} · {new Date(m.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                }
                trailing={
                  <span
                    className={`inline-flex items-center gap-1 text-[17px] font-semibold tabular-nums ${
                      positive
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-red-700 dark:text-red-400"
                    }`}
                  >
                    {positive ? (
                      <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{positive ? `+${m.quantity}` : m.quantity}</span>
                  </span>
                }
                footer={
                  <StatusBadge
                    label={label}
                    tone={
                      m.type === "purchase" || m.type === "initial"
                        ? "success"
                        : m.type === "sale"
                          ? "info"
                          : m.type === "cancellation"
                            ? "warning"
                            : "neutral"
                    }
                  />
                }
              />
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}
