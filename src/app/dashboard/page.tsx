"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import Link from "@/components/ui/app-link";
import { useQueryClient } from "@tanstack/react-query";
import { useDashboardData, type DashboardData } from "@/lib/api-hooks";
import { useTenant } from "@/context/tenant-context";
import { prefetchRoute } from "@/lib/prefetch";
import { NumberTicker, formatINR } from "@/components/ui/motion-primitives";
import { ScanBarcode, ChevronDown, RotateCcw, Check, Printer, PackagePlus } from "lucide-react";
import dynamic from "@/lib/lazy-component";
import { useRouter } from "@/lib/navigation";
import {
  TrendingUp,
  AlertTriangle,
  Package,
  Zap,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Layers,
} from "lucide-react";
import { motion } from "framer-motion";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import {
  MorphingLabel,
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

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, activeBusiness } = useTenant();
  const { data, isPending, isError, refetch, isFetching } = useDashboardData();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [viewFilter, setViewFilter] = useState<DashboardViewFilter>("all");
  const [showTrends, setShowTrends] = useState(false);
  const [launchingSale, setLaunchingSale] = useState(false);
  const warm = (href: string) => prefetchRoute(qc, activeBusiness?.id, href);
  const firstName = user?.name?.split(" ")[0];

  if (isPending) return <HomeSkeleton />;

  if (isError || !data) {
    return (
      <div className="taste-scope mx-auto mt-20 max-w-sm space-y-3 text-center">
        <p className="text-[16px] font-medium text-[#202020]">Couldn&apos;t load your overview</p>
        <p className="text-[13.5px] text-[#71717a]">Check your connection — nothing was lost.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="taste-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-[13px] font-medium active:scale-[0.97]"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Try again
        </button>
      </div>
    );
  }

  const isNewShop = data.totalSKUs === 0;
  const delta = data.todaySales - data.yesterdaySales;
  const deltaPct = data.yesterdaySales > 0 ? (delta / data.yesterdaySales) * 100 : null;
  const showSales = viewFilter === "all" || viewFilter === "sales";
  const showInventory = viewFilter === "all" || viewFilter === "inventory";
  const showActivity = viewFilter === "all" || viewFilter === "activity";

  return (
    <div className="taste-scope space-y-14 pb-6 pt-2 md:space-y-16 md:pt-6">
      {/* ── Focal row: one number that matters + the three things you do ── */}
      <section className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[14px] text-[#71717a]">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </p>
          {isNewShop ? (
            <h1 className="mt-2 max-w-xl text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-[#202020] text-balance sm:text-[40px]">
              Let&apos;s get {activeBusiness?.name ?? "your shop"} stocked.
            </h1>
          ) : (
            <>
              <p className="mt-6 text-[12px] font-medium uppercase tracking-[0.08em] text-[#71717a]">Sold today</p>
              <p className="mt-1 text-[48px] font-semibold leading-none tracking-[-0.04em] text-[#202020] sm:text-[64px]">
                <NumberTicker value={data.todaySales} format={formatINR} duration={0.9} />
              </p>
              <p className="mt-3 flex items-center gap-2 text-[13px] text-[#71717a]">
                {deltaPct !== null ? (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[12px] font-medium tabular-nums ${
                      delta >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {Math.abs(deltaPct).toFixed(0)}%
                  </span>
                ) : null}
                {data.yesterdaySales > 0
                  ? `vs ₹${data.yesterdaySales.toLocaleString("en-IN")} yesterday`
                  : "No sales yesterday to compare with"}
              </p>
            </>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row lg:flex-col lg:items-stretch">
          <button
            type="button"
            onMouseEnter={() => warm("/dashboard/sale")}
            onClick={() => {
              setLaunchingSale(true);
              router.push("/dashboard/sale");
            }}
            className="taste-btn-primary inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center px-4 text-[14px] font-medium transition-transform active:scale-[0.98]"
          >
            <MorphingLabel
              active={launchingSale}
              idle={
                <>
                  <Zap className="h-4 w-4" strokeWidth={1.75} />
                  <span>New sale</span>
                </>
              }
              done={<span>Opening…</span>}
            />
          </button>
          <div className="grid flex-1 grid-cols-2 gap-2">
            <Link
              href="/dashboard/stock/scan"
              onMouseEnter={() => warm("/dashboard/stock/scan")}
              className="taste-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-1.5 px-3 text-[13.5px] font-medium transition-transform active:scale-[0.98]"
            >
              <ScanBarcode className="h-4 w-4 text-[#71717a]" strokeWidth={1.75} /> Scan in
            </Link>
            <Link
              href="/dashboard/inventory/new"
              onMouseEnter={() => warm("/dashboard/inventory/new")}
              className="taste-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-1.5 px-3 text-[13.5px] font-medium transition-transform active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 text-[#71717a]" strokeWidth={1.75} /> Add part
            </Link>
          </div>
        </div>
      </section>

      {isNewShop ? (
        <FirstRunChecklist />
      ) : (
        /* ── Attention + quiet vitals (asymmetric, not a card grid) ── */
        <section className="grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-[15px] font-medium text-[#202020]">Needs attention</h2>
              {data.lowStockItems.length > 0 && (
                <Link href="/dashboard/inventory" className="text-[13px] font-medium text-[#3074fe] underline-offset-4 hover:underline">
                  All products →
                </Link>
              )}
            </div>
            {data.lowStockItems.length === 0 ? (
              <p className="flex items-center gap-2 rounded-[0.75rem] bg-[#f7f7f7] px-4 py-5 text-[13.5px] text-[#71717a]">
                <Check className="h-4 w-4 text-emerald-600" /> Every part is above its reorder level.
              </p>
            ) : (
              <ul className="divide-y divide-black/[0.06]">
                {data.lowStockItems.slice(0, 5).map((item) => (
                  <li key={item.name} className="flex items-center gap-4 py-3">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${item.qty === 0 ? "bg-red-500" : "bg-amber-400"}`} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-[14px] text-[#202020]" title={item.name}>{item.name}</span>
                    <span className={`shrink-0 text-[13px] font-medium tabular-nums ${item.qty === 0 ? "text-red-600" : "text-[#71717a]"}`}>
                      {item.qty === 0 ? "Out of stock" : `${item.qty} left`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {data.lowStockItems.length > 0 && (
              <p className="mt-4 text-[12.5px] text-[#71717a]">
                Delivery arrived?{" "}
                <Link href="/dashboard/stock/scan" className="font-medium text-[#202020] underline-offset-4 hover:underline">
                  Scan it in
                </Link>{" "}
                — use ×5 for boxes.
              </p>
            )}
          </div>

          <dl className="space-y-6 lg:border-l lg:border-black/[0.06] lg:pl-10">
            <Vital label="This month" value={data.monthRevenue} money />
            <Vital label="Stock value at cost" value={data.inventoryValue} money />
            <Vital label="Parts in catalogue" value={data.totalSKUs} />
          </dl>
        </section>
      )}

      {/* ── Progressive disclosure: deeper analytics on demand ── */}
      {!isNewShop && (
        <section>
          <button
            type="button"
            onClick={() => setShowTrends((v) => !v)}
            aria-expanded={showTrends}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 border-t border-black/[0.06] pt-6 text-left"
          >
            <span>
              <span className="block text-[15px] font-medium text-[#202020]">Trends &amp; activity</span>
              <span className="block text-[13px] text-[#71717a]">Revenue curve, top movers, slow stock, yearly heatmap</span>
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f7f7f7] text-[#71717a] transition-colors group-hover:text-[#202020]">
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showTrends ? "rotate-180" : ""}`} />
            </span>
          </button>
          <AnimatePresence initial={false}>
            {showTrends && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                className="overflow-hidden"
              >
                <div className="space-y-6 pt-6">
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
                  {(showSales || showInventory) && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
                      {showSales && (
                        <>
                          <DashboardSection title="Revenue" subtitle="Last 30 days" icon={BarChart3} className="lg:col-span-3" details={<RevenueDetails data={data} />}>
                            <SalesTrendChart data={data.dailySales} total={data.monthRevenue} />
                          </DashboardSection>
                          <DashboardSection title="Top movers" subtitle="By units sold" icon={TrendingUp} className="lg:col-span-2" details={<RankingDetails data={data} />}>
                            <RankedPanel items={data.fastMovers} />
                          </DashboardSection>
                        </>
                      )}
                      {showInventory && (
                        <>
                          <DashboardSection title="Not selling" subtitle="In stock, no sales yet" icon={AlertTriangle} className="lg:col-span-2" details={<InventoryDetails data={data} />}>
                            <RankedPanel items={data.deadStock} />
                          </DashboardSection>
                          <DashboardSection title="Value by category" subtitle="At cost" icon={Layers} className="lg:col-span-3" details={<InventoryDetails data={data} />}>
                            <div className="space-y-2.5">
                              {data.inventoryByCategory.length === 0 && <p className="text-[12.5px] text-[#71717a]">No categories yet.</p>}
                              {data.inventoryByCategory.slice(0, 5).map((cat) => (
                                <div key={cat.name} className="flex items-center justify-between gap-3 border-b border-black/[0.06] py-1.5 text-[12.5px] last:border-0">
                                  <span className="truncate text-[#71717a]">{cat.name}</span>
                                  <span className="shrink-0 font-semibold tabular-nums text-[#202020]">₹{cat.value.toLocaleString("en-IN")}</span>
                                </div>
                              ))}
                            </div>
                          </DashboardSection>
                        </>
                      )}
                    </div>
                  )}
                  {showActivity && (
                    <DashboardSection title="Activity" subtitle="Sales days this year" icon={Zap} className="w-full" details={<ActivityDetails data={data} />}>
                      <StreakHeatmap data={data.dailySalesMap} onDayClick={setSelectedDate} />
                    </DashboardSection>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}

      <DailySalesModal date={selectedDate} onClose={() => setSelectedDate(null)} />
    </div>
  );
}

function Vital({ label, value, money }: { label: string; value: number; money?: boolean }) {
  return (
    <div>
      <dt className="text-[12.5px] text-[#71717a]">{label}</dt>
      <dd className="mt-0.5 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202020]">
        <NumberTicker value={value} format={money ? formatINR : undefined} />
      </dd>
    </div>
  );
}

function FirstRunChecklist() {
  const steps = [
    { icon: PackagePlus, title: "Add your first part", body: "Name and price — that's all it takes.", href: "/dashboard/inventory/new", cta: "Add part" },
    { icon: Printer, title: "Print its barcode", body: "We generate a scannable label for every part.", href: "/dashboard/inventory/new", cta: null },
    { icon: ScanBarcode, title: "Scan stock in", body: "Beep each item, or tap ×5 for a box of five.", href: "/dashboard/stock/scan", cta: "Open scanner" },
    { icon: Zap, title: "Make a sale", body: "Scan at the counter; stock updates itself.", href: "/dashboard/sale", cta: null },
  ];
  return (
    <section aria-labelledby="first-run" className="max-w-3xl">
      <h2 id="first-run" className="mb-6 text-[15px] font-medium text-[#202020]">Four steps to your first sale</h2>
      <ol className="space-y-1">
        {steps.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.2 }}
            className="group flex items-center gap-4 rounded-[0.75rem] px-3 py-3 transition-colors hover:bg-[#f7f7f7]"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[13px] font-semibold text-[#202020] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] tabular-nums">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-medium text-[#202020]">{s.title}</p>
              <p className="text-[13px] text-[#71717a]">{s.body}</p>
            </div>
            {s.cta && (
              <Link
                href={s.href}
                className={`${i === 0 ? "taste-btn-primary" : "taste-btn-secondary"} inline-flex min-h-[36px] shrink-0 items-center px-3 text-[13px] font-medium transition-transform active:scale-[0.97]`}
              >
                {s.cta}
              </Link>
            )}
          </motion.li>
        ))}
      </ol>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-14 pt-6" aria-busy="true" aria-label="Loading overview">
      <div className="grid items-end gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <div className="taste-shimmer h-4 w-32 rounded-full" />
          <div className="taste-shimmer h-14 w-72 rounded-[0.75rem]" />
          <div className="taste-shimmer h-4 w-48 rounded-full" />
        </div>
        <div className="space-y-2">
          <div className="taste-shimmer h-12 rounded-[0.625rem]" />
          <div className="taste-shimmer h-12 rounded-[0.625rem]" />
        </div>
      </div>
      <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="taste-shimmer h-10 rounded-[0.625rem]" />
          ))}
        </div>
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="taste-shimmer h-12 w-40 rounded-[0.625rem]" />
          ))}
        </div>
      </div>
    </div>
  );
}
