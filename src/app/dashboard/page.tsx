"use client";

import { useState, useEffect } from "react";
import dynamic from "@/lib/lazy-component";
import { useRouter } from "@/lib/navigation";
import { supabase } from "@/lib/supabase";
import {
  DollarSign,
  TrendingUp,
  Package,
  AlertTriangle,
  Zap,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  BarChart3,
  Layers,
  Truck,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import {
  MorphingLabel,
  TasteGoldBadge,
  TastePillTrack,
} from "@/components/ui/taste-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

interface DashboardData {
  todaySales: number;
  yesterdaySales: number;
  monthRevenue: number;
  inventoryValue: number;
  totalSKUs: number;
  lowStockCount: number;
  fastMovers: { name: string; detail: string; value: string }[];
  deadStock: { name: string; detail: string; value: string }[];
  lowStockItems: { name: string; qty: number }[];
  dailySales: number[];
  dailySalesMap: { date: string; count: number }[];
  hourlySales: { hour: string; total: number }[];
  inventoryByCategory: { name: string; count: number; value: number }[];
  monthlyActivity: { month: string; count: number; revenue: number }[];
  allSales: { id: string; total: number; date: string }[];
}

type DashboardViewFilter = "all" | "sales" | "inventory" | "activity";

const StreakHeatmap = dynamic(
  () =>
    import("@/components/dashboard/streak-heatmap").then(
      (mod) => mod.StreakHeatmap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-44 animate-pulse items-center justify-center rounded-[0.625rem] bg-[#f7f7f7]">
        <p className="text-[12px] font-medium text-[#71717a]">
          Loading activity…
        </p>
      </div>
    ),
  }
);

const DailySalesModal = dynamic(
  () =>
    import("@/components/dashboard/daily-sales-modal").then(
      (mod) => mod.DailySalesModal
    ),
  { ssr: false }
);

const SalesTrendChart = dynamic(
  () =>
    import("@/components/dashboard/sales-trend-chart").then(
      (mod) => mod.SalesTrendChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-44 animate-pulse items-center justify-center rounded-[0.625rem] bg-[#f7f7f7]">
        <p className="text-[12px] font-medium text-[#71717a]">
          Loading revenue velocity…
        </p>
      </div>
    ),
  }
);

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  trend,
  featured,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  trend?: { value: string; up: boolean };
  featured?: boolean;
}) {
  return (
    <div className="taste-card taste-card-interactive relative p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-medium text-[#71717a]">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {featured && <TasteGoldBadge label="Primary metric" />}
          <div className="grid h-7 w-7 place-items-center rounded-[0.5rem] bg-[#f7f7f7] text-[#202020]">
            <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
          </div>
        </div>
      </div>

      <div className="text-[20px] font-semibold leading-none tracking-[-0.02em] text-[#202020] tabular-nums">
        {value}
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        {trend && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
              trend.up
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {trend.up ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {trend.value}
          </span>
        )}
        <span className="truncate text-[11px] text-[#71717a]">{sub}</span>
      </div>
    </div>
  );
}

function RevenueDetails({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[0.625rem] bg-[#f7f7f7] p-4">
          <p className="mb-1 text-[11px] font-medium text-[#71717a]">
            Today&apos;s Total
          </p>
          <p className="text-[20px] font-semibold tracking-[-0.02em] text-[#202020] tabular-nums">
            ₹{data.todaySales.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-[0.625rem] bg-[#f7f7f7] p-4">
          <p className="mb-1 text-[11px] font-medium text-[#71717a]">
            Transactions
          </p>
          <p className="text-[20px] font-semibold tracking-[-0.02em] text-[#202020] tabular-nums">
            {data.allSales.length}
          </p>
        </div>
        <div className="rounded-[0.625rem] bg-[#f7f7f7] p-4">
          <p className="mb-1 text-[11px] font-medium text-[#71717a]">
            Avg Sale
          </p>
          <p className="text-[20px] font-semibold tracking-[-0.02em] text-[#202020] tabular-nums">
            ₹
            {data.allSales.length > 0
              ? Math.round(data.todaySales / data.allSales.length).toLocaleString(
                  "en-IN"
                )
              : 0}
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-4 text-[12px] font-medium text-[#202020]">
          Intraday Volume
        </h4>
        <div className="relative flex h-32 items-end gap-1.5 rounded-[0.625rem] border border-black/[0.08] bg-[#f7f7f7] p-5">
          {data.hourlySales.map((h, i) => {
            const max = Math.max(...data.hourlySales.map((hs) => hs.total), 1);
            return (
              <div
                key={i}
                className="group relative flex h-full flex-1 items-end"
              >
                <motion.div
                  initial={{ height: 0 }}
                  animate={{
                    height:
                      h.total > 0
                        ? `${Math.max((h.total / max) * 100, 6)}%`
                        : "0%",
                  }}
                  transition={{ type: "spring", stiffness: 180, damping: 18 }}
                  className="w-full rounded-t-[4px] bg-[#3074fe]"
                />
                {h.total > 0 && (
                  <div className="pointer-events-none absolute -top-7 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-[6px] border border-black/[0.08] bg-white px-2 py-0.5 text-[10px] font-medium text-[#202020] opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                    ₹{h.total.toLocaleString("en-IN")}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between px-1 text-[10px] text-[#71717a] tabular-nums">
          <span>00:00</span>
          <span>12:00</span>
          <span>23:00</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[0.625rem] border border-black/[0.08]">
        <Table>
          <TableHeader className="bg-[#f7f7f7]">
            <TableRow className="border-black/[0.08] hover:bg-transparent">
              <TableHead className="text-[11px] font-medium text-[#71717a]">
                Transaction ID
              </TableHead>
              <TableHead className="text-[11px] font-medium text-[#71717a]">
                Time
              </TableHead>
              <TableHead className="text-right text-[11px] font-medium text-[#71717a]">
                Amount
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.allSales.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="py-8 text-center text-[12px] text-[#71717a]"
                >
                  No sales today yet
                </TableCell>
              </TableRow>
            ) : (
              data.allSales.map((sale) => (
                <TableRow
                  key={sale.id}
                  className="border-black/[0.06] hover:bg-[#f7f7f7]"
                >
                  <TableCell className="font-mono text-[12px] text-[#71717a]">
                    {sale.id.slice(0, 12)}…
                  </TableCell>
                  <TableCell className="text-[12px] text-[#202020]">
                    {new Date(sale.date).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell className="text-right text-[12px] font-semibold text-[#202020] tabular-nums">
                    ₹{sale.total.toLocaleString("en-IN")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function InventoryDetails({ data }: { data: DashboardData }) {
  const totalValue = data.inventoryByCategory.reduce(
    (acc, c) => acc + c.value,
    0
  );
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <h4 className="text-[12px] font-medium text-[#202020]">
            Category Distribution
          </h4>
          {data.inventoryByCategory.map((cat) => {
            const percentage = (cat.value / (totalValue || 1)) * 100;
            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#202020]">{cat.name}</span>
                  <span className="text-[#71717a] tabular-nums">
                    ₹{cat.value.toLocaleString("en-IN")} ({cat.count})
                  </span>
                </div>
                <Progress
                  value={percentage}
                  className="h-1.5 bg-[#f7f7f7]"
                  indicatorClassName="bg-[#3074fe]"
                />
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-center justify-center rounded-[0.625rem] bg-[#f7f7f7] p-6 text-center">
          <p className="mb-1 text-[11.5px] font-medium text-[#71717a]">
            Total Warehouse Value
          </p>
          <p className="text-[26px] font-semibold tracking-[-0.02em] text-[#202020] tabular-nums">
            ₹{data.inventoryValue.toLocaleString("en-IN")}
          </p>
          <p className="mt-1.5 text-[12px] text-[#71717a]">
            Across {data.totalSKUs} unique SKUs
          </p>
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-[12px] font-medium text-[#202020]">
          Low Stock Items
        </h4>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {data.lowStockItems.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-[0.625rem] border border-black/[0.08] bg-white px-3.5 py-2.5"
            >
              <span className="text-[12.5px] font-medium text-[#202020]">
                {item.name}
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 tabular-nums">
                {item.qty} left
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ActivityDetails({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-4">
      <h4 className="text-[12px] font-medium text-[#202020]">
        Annual Growth &amp; Sales Volume
      </h4>
      <div className="overflow-hidden rounded-[0.625rem] border border-black/[0.08]">
        <Table>
          <TableHeader className="bg-[#f7f7f7]">
            <TableRow className="border-black/[0.08] hover:bg-transparent">
              <TableHead className="text-[11px] font-medium text-[#71717a]">
                Month
              </TableHead>
              <TableHead className="text-[11px] font-medium text-[#71717a]">
                Transactions
              </TableHead>
              <TableHead className="text-right text-[11px] font-medium text-[#71717a]">
                Volume (₹)
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.monthlyActivity.map((month) => (
              <TableRow
                key={month.month}
                className="border-black/[0.06] hover:bg-[#f7f7f7]"
              >
                <TableCell className="text-[12.5px] font-medium text-[#202020]">
                  {month.month}
                </TableCell>
                <TableCell className="text-[12px] text-[#71717a] tabular-nums">
                  {month.count} sales
                </TableCell>
                <TableCell className="text-right text-[12.5px] font-semibold text-[#3074fe] tabular-nums">
                  ₹{month.revenue.toLocaleString("en-IN")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function RankingDetails({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-8">
      <div>
        <h4 className="mb-4 flex items-center gap-2 text-[12px] font-medium text-[#202020]">
          <TrendingUp className="h-3.5 w-3.5 text-[#3074fe]" />
          High Velocity Inventory
        </h4>
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
          {data.fastMovers.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between border-b border-black/[0.06] py-2"
            >
              <div className="flex items-center gap-3">
                <span className="w-4 text-[11px] font-medium text-[#71717a] tabular-nums">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-[#202020]">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#71717a]">{item.detail}</p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-[#202020] tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-4 flex items-center gap-2 text-[12px] font-medium text-[#202020]">
          <Package className="h-3.5 w-3.5 text-[#71717a]" />
          Static Stock (No Sales)
        </h4>
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
          {data.deadStock.map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between border-b border-black/[0.06] py-2"
            >
              <div className="flex items-center gap-3">
                <span className="w-4 text-[11px] font-medium text-[#71717a] tabular-nums">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-[#202020]">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#71717a]">
                    Cost Value: {item.value}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#f7f7f7] px-2 py-0.5 text-[10.5px] font-medium text-[#71717a]">
                Review
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RankedPanel({
  items,
}: {
  items: { name: string; detail: string; value: string }[];
}) {
  return (
    <div className="space-y-0">
      {items.length === 0 ? (
        <p className="py-5 text-center text-[12px] text-[#71717a]">
          No data yet
        </p>
      ) : (
        items.slice(0, 5).map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between border-b border-black/[0.06] py-2.5 last:border-0"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-4 shrink-0 text-right text-[11px] font-medium text-[#71717a] tabular-nums">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-[#202020]">
                  {item.name}
                </p>
                <p className="truncate text-[11px] text-[#71717a]">
                  {item.detail}
                </p>
              </div>
            </div>
            <span className="ml-3 shrink-0 text-[12px] font-semibold text-[#202020] tabular-nums">
              {item.value}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

let cachedDashboardData: DashboardData | null = null;

async function fetchDashboardData(): Promise<DashboardData> {
  const bizId =
    typeof window !== "undefined"
      ? localStorage.getItem("bhogal_active_business_id")
      : null;
  const res = await fetch("/api/dashboard", {
    cache: "no-store",
    headers: bizId ? { "x-business-id": bizId } : undefined,
  });
  const json = await res.json();
  const raw = json?.data ?? {};
  const totalRevenue = Number(raw?.sales?.totalRevenueMinor ?? 0) / 100;
  const normalized: DashboardData = {
    todaySales: Number(raw.todaySales ?? totalRevenue ?? 0),
    yesterdaySales: Number(raw.yesterdaySales ?? 0),
    monthRevenue: Number(raw.monthRevenue ?? totalRevenue ?? 0),
    inventoryValue: Number(raw.inventoryValue ?? 0),
    totalSKUs: Number(raw.totalSKUs ?? 0),
    lowStockCount: Number(
      raw?.inventory?.lowStockCount ?? raw.lowStockCount ?? 0
    ),
    fastMovers: Array.isArray(raw.fastMovers) ? raw.fastMovers : [],
    deadStock: Array.isArray(raw.deadStock) ? raw.deadStock : [],
    lowStockItems: Array.isArray(raw.lowStockItems) ? raw.lowStockItems : [],
    dailySales: Array.isArray(raw.dailySales) ? raw.dailySales : [],
    dailySalesMap: Array.isArray(raw.dailySalesMap) ? raw.dailySalesMap : [],
    hourlySales: Array.isArray(raw.hourlySales) ? raw.hourlySales : [],
    inventoryByCategory: Array.isArray(raw.inventoryByCategory)
      ? raw.inventoryByCategory
      : [],
    monthlyActivity: Array.isArray(raw.monthlyActivity)
      ? raw.monthlyActivity
      : [],
    allSales: Array.isArray(raw.allSales) ? raw.allSales : [],
  };
  cachedDashboardData = normalized;
  return normalized;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(cachedDashboardData);
  const [loading, setLoading] = useState(!cachedDashboardData);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewFilter, setViewFilter] = useState<DashboardViewFilter>("all");
  const [launchingSale, setLaunchingSale] = useState(false);

  const loadData = () => {
    fetchDashboardData()
      .then((newData) => setData(newData))
      .catch((err) => {
        console.error(err);
        if (err.message?.includes("fetch failed") || err.code === "PGRST301") {
          toast.error(
            "Database Connection Failed. Check if Supabase is active."
          );
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();

    const salesChannel = supabase
      .channel("dashboard-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sales" },
        () => loadData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(salesChannel);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-[#71717a]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-[13.5px] text-[#71717a]">
          Failed to load dashboard data
        </p>
      </div>
    );
  }

  const salesTrend =
    data.yesterdaySales > 0
      ? (
          ((data.todaySales - data.yesterdaySales) / data.yesterdaySales) *
          100
        ).toFixed(1)
      : "0";
  const salesTrendUp = data.todaySales >= data.yesterdaySales;

  const showSales = viewFilter === "all" || viewFilter === "sales";
  const showInventory = viewFilter === "all" || viewFilter === "inventory";
  const showActivity = viewFilter === "all" || viewFilter === "activity";

  return (
    <div className="taste-scope space-y-8">
      {/* Filter Pills with Spring Glider */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TastePillTrack
          value={viewFilter}
          onChange={setViewFilter}
          options={[
            { value: "all", label: "All" },
            { value: "sales", label: "Sales" },
            { value: "inventory", label: "Inventory" },
            { value: "activity", label: "Activity" },
          ]}
        />
        <span className="inline-flex items-center gap-2 rounded-full bg-[#f7f7f7] px-3 py-1 text-[11.5px] font-medium text-[#71717a]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Live sync active
        </span>
      </div>

      {/* 25/75 Editorial Intro + KPI Vitals Grid */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
        <div className="min-w-0 space-y-4">
          <h1 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-[#202020] text-balance">
            Workshop overview
          </h1>
          <p className="text-[14px] leading-[1.5] text-[#71717a] text-pretty">
            Live revenue velocity, stock health, and daily transaction consistency.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLaunchingSale(true);
                router.push("/dashboard/sale");
              }}
              className="taste-btn-primary inline-flex min-h-[28px] cursor-pointer items-center px-3 py-1.5 text-[12.5px] font-medium"
            >
              <MorphingLabel
                active={launchingSale}
                idle={
                  <>
                    <Zap className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Quick Sale</span>
                  </>
                }
                done={<span>Opening…</span>}
              />
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard/inventory")}
              className="taste-btn-secondary inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium"
            >
              <Plus className="h-3.5 w-3.5 text-[#71717a]" strokeWidth={1.75} />
              <span>New Entry</span>
            </button>
            <button
              type="button"
              onClick={() =>
                router.push("/dashboard/inventory?action=update-stock")
              }
              className="taste-btn-secondary inline-flex min-h-[28px] cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium"
            >
              <Truck className="h-3.5 w-3.5 text-[#71717a]" strokeWidth={1.75} />
              <span>Stock In</span>
            </button>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Revenue Today"
            value={`₹${data.todaySales.toLocaleString("en-IN")}`}
            sub="vs yesterday"
            icon={DollarSign}
            featured
            trend={{
              value: `${salesTrendUp ? "+" : ""}${salesTrend}%`,
              up: salesTrendUp,
            }}
          />
          <MetricCard
            label="Monthly Revenue"
            value={`₹${data.monthRevenue.toLocaleString("en-IN")}`}
            sub="this month"
            icon={TrendingUp}
          />
          <MetricCard
            label="Inventory Value"
            value={`₹${data.inventoryValue.toLocaleString("en-IN")}`}
            sub={`${data.totalSKUs} SKUs`}
            icon={Package}
          />
          <MetricCard
            label="Low Stock"
            value={String(data.lowStockCount)}
            sub="items to reorder"
            icon={AlertTriangle}
            trend={
              data.lowStockCount > 0
                ? { value: "Review", up: false }
                : undefined
            }
          />
        </div>
      </div>

      {/* Activity Heatmap */}
      {showActivity && (
        <DashboardSection
          title="System Activity"
          subtitle="Annual transaction consistency"
          icon={Zap}
          className="w-full"
          details={<ActivityDetails data={data} />}
        >
          <StreakHeatmap
            data={data.dailySalesMap}
            onDayClick={setSelectedDate}
          />
        </DashboardSection>
      )}

      {/* Main Bento Grid */}
      {(showSales || showInventory) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {showSales && (
            <>
              <DashboardSection
                title="Revenue & Growth Dynamics"
                subtitle="30-day transaction analysis"
                icon={BarChart3}
                className="lg:col-span-3"
                details={<RevenueDetails data={data} />}
              >
                <SalesTrendChart
                  data={data.dailySales}
                  total={data.monthRevenue}
                />
              </DashboardSection>

              <DashboardSection
                title="High-Velocity Items"
                subtitle="Top movers by volume"
                icon={TrendingUp}
                className="lg:col-span-2"
                details={<RankingDetails data={data} />}
              >
                <RankedPanel items={data.fastMovers} />
              </DashboardSection>
            </>
          )}

          {showInventory && (
            <>
              <DashboardSection
                title="Depleted & Static Inventory"
                subtitle="Items requiring review"
                icon={AlertTriangle}
                className="lg:col-span-2"
                details={<InventoryDetails data={data} />}
              >
                <div className="space-y-4">
                  <div className="rounded-[0.625rem] bg-[#f7f7f7] p-3.5">
                    <p className="text-[11px] font-medium text-[#202020]">
                      Reorder Threshold
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#71717a]">
                      {data.lowStockCount} items have reached their minimum
                      stock level.
                    </p>
                  </div>
                  <RankedPanel items={data.deadStock} />
                </div>
              </DashboardSection>

              <DashboardSection
                title="Category Distribution"
                subtitle="Warehouse value allocation"
                icon={Layers}
                className="lg:col-span-3"
                details={<InventoryDetails data={data} />}
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2.5">
                    {data.inventoryByCategory.slice(0, 4).map((cat) => (
                      <div
                        key={cat.name}
                        className="flex items-center justify-between border-b border-black/[0.06] py-1.5 text-[12.5px] last:border-0"
                      >
                        <span className="text-[#71717a]">{cat.name}</span>
                        <span className="font-semibold text-[#202020] tabular-nums">
                          ₹{cat.value.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-[0.625rem] bg-[#f7f7f7] p-5 text-center">
                    <p className="text-[11.5px] font-medium text-[#71717a]">
                      Total SKUs
                    </p>
                    <p className="mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[#202020] tabular-nums">
                      {data.totalSKUs}
                    </p>
                    <button
                      type="button"
                      onClick={() => router.push("/dashboard/inventory")}
                      className="taste-btn-secondary mt-3 cursor-pointer px-3 py-1 text-[12px] font-medium"
                    >
                      View Inventory
                    </button>
                  </div>
                </div>
              </DashboardSection>
            </>
          )}
        </div>
      )}

      <DailySalesModal
        date={selectedDate}
        onClose={() => setSelectedDate(null)}
      />
    </div>
  );
}
