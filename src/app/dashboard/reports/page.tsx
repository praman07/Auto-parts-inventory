"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useTenant } from "@/context/tenant-context";
import {
  PageContainer,
  PageHeader,
  FilterBar,
  StatusBadge,
  EmptyState,
  LoadingState,
  ErrorState,
} from "@/components/admin/ui";

interface ReportData {
  totalRevenue: number;
  orderCount: number;
  stockValue: number;
  totalProducts: number;
  alertsCount: number;
  topProducts: Array<{
    id: string;
    name: string;
    sku: string | null;
    unitsSold: number;
    revenue: number;
  }>;
  recentSales: Array<{
    id: string;
    total: number;
    status: string;
    created_at: string;
  }>;
}

type RangeValue = "today" | "week" | "month" | "all";

export default function ReportsPage() {
  const { activeBusiness } = useTenant();
  const [range, setRange] = useState<RangeValue>("month");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v2/reports?range=${range}`, {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (!res.ok) throw new Error("Could not load reports.");
      const json = (await res.json()) as { data?: ReportData };
      setReport(json.data ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reports.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, range]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  return (
    <PageContainer>
      <PageHeader
        title="Reports"
        description="Simple sales and stock summary for your business."
      />

      <FilterBar<RangeValue>
        value={range}
        onChange={setRange}
        options={[
          { label: "Today", value: "today" },
          { label: "This Week", value: "week" },
          { label: "This Month", value: "month" },
          { label: "All Time", value: "all" },
        ]}
      />

      {error ? (
        <ErrorState message={error} onRetry={() => void loadReport()} />
      ) : loading ? (
        <LoadingState rows={4} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-[0.75rem] border border-border bg-card p-4">
              <p className="text-[13px] font-medium text-muted-foreground">Total Sales</p>
              <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
                ₹{(report?.totalRevenue ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-[0.75rem] border border-border bg-card p-4">
              <p className="text-[13px] font-medium text-muted-foreground">Bills</p>
              <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
                {report?.orderCount ?? 0}
              </p>
            </div>
            <div className="rounded-[0.75rem] border border-border bg-card p-4">
              <p className="text-[13px] font-medium text-muted-foreground">Stock Value</p>
              <p className="mt-1 text-[24px] font-semibold tabular-nums text-foreground">
                ₹{(report?.stockValue ?? 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-[0.75rem] border border-border bg-card p-4">
              <p className="text-[13px] font-medium text-muted-foreground">Low Stock Alerts</p>
              <p className="mt-1 text-[24px] font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {report?.alertsCount ?? 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="space-y-3 rounded-[0.75rem] border border-border bg-card p-5">
              <h2 className="text-[18px] font-semibold text-foreground">Best-Selling Products</h2>
              {!report?.topProducts?.length ? (
                <EmptyState
                  icon={BarChart3}
                  title="No sales yet"
                  description="Top-selling items for this period will show here."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {report.topProducts.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium text-foreground">{p.name}</p>
                        <p className="text-[13px] text-muted-foreground">
                          {p.unitsSold} sold
                        </p>
                      </div>
                      <span className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">
                        ₹{p.revenue.toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3 rounded-[0.75rem] border border-border bg-card p-5">
              <h2 className="text-[18px] font-semibold text-foreground">Recent Bills</h2>
              {!report?.recentSales?.length ? (
                <EmptyState
                  title="No bills in this range"
                  description="Try selecting a wider time range."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {report.recentSales.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[14px] text-foreground">
                          {new Date(s.created_at).toLocaleString("en-IN")}
                        </p>
                        <StatusBadge
                          label={s.status === "completed" ? "Completed" : "Cancelled"}
                          tone={s.status === "completed" ? "success" : "danger"}
                        />
                      </div>
                      <span className="shrink-0 text-[15px] font-semibold tabular-nums text-foreground">
                        ₹{s.total.toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </PageContainer>
  );
}
