"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";

interface ReportData {
  totalRevenue: number;
  orderCount: number;
  stockValue: number;
  totalProducts: number;
  alertsCount: number;
  topProducts: Array<{ id: string; name: string; sku: string | null; unitsSold: number; revenue: number }>;
  recentSales: Array<{ id: string; total: number; status: string; created_at: string }>;
}

export default function ReportsPage() {
  const { activeBusiness } = useTenant();
  const [range, setRange] = useState<"today" | "week" | "month" | "all">("month");
  const [report, setReport] = useState<ReportData | null>(null);

  const loadReport = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch(`/api/v2/reports?range=${range}`, {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: ReportData };
      setReport(json.data ?? null);
    }
  }, [activeBusiness, range]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <BarChart3 className="h-5 w-5" /> Reports &amp; Analytics
        </h1>
        <div className="flex gap-1.5">
          {(["today", "week", "month", "all"] as const).map((r) => (
            <Button
              key={r}
              size="sm"
              variant={range === r ? "default" : "outline"}
              onClick={() => setRange(r)}
              className="rounded-[0.625rem]"
            >
              {r === "today" ? "Today" : r === "week" ? "This Week" : r === "month" ? "This Month" : "All Time"}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">TOTAL REVENUE</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">₹{(report?.totalRevenue ?? 0).toLocaleString("en-IN")}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">COMPLETED ORDERS</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{report?.orderCount ?? 0}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">STOCK VALUE</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">₹{(report?.stockValue ?? 0).toLocaleString("en-IN")}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">ALERTS</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold text-amber-500">{report?.alertsCount ?? 0}</CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="rounded-[0.625rem]">
          <CardHeader><CardTitle className="text-base">Top Selling Products</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {!report?.topProducts?.length ? (
              <p className="text-muted-foreground">No sales data yet.</p>
            ) : (
              report.topProducts.map((p) => (
                <div key={p.id} className="flex justify-between border-b pb-2">
                  <span>{p.name} ({p.unitsSold} sold)</span>
                  <span className="font-semibold">₹{p.revenue.toLocaleString("en-IN")}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[0.625rem]">
          <CardHeader><CardTitle className="text-base">Recent Sales</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {!report?.recentSales?.length ? (
              <p className="text-muted-foreground">No sales in selected range.</p>
            ) : (
              report.recentSales.map((s) => (
                <div key={s.id} className="flex justify-between border-b pb-2">
                  <span>{new Date(s.created_at).toLocaleString()} ({s.status})</span>
                  <span className="font-semibold">₹{s.total.toLocaleString("en-IN")}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
