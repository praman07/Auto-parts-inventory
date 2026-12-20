"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import {
    DollarSign,
    TrendingUp,
    Package,
    AlertTriangle,
    Zap,
    Plus,
    ShoppingCart,
    ArrowUpRight,
    ArrowDownRight,
    ChevronRight,
    Loader2,
    BarChart3,
    Layers,
    Truck,
} from "lucide-react"

// ─── Types ──────────────────────────────────────────────────────────────────────
interface DashboardData {
    todaySales: number
    yesterdaySales: number
    monthRevenue: number
    inventoryValue: number
    totalSKUs: number
    lowStockCount: number
    fastMovers: { name: string; detail: string; value: string }[]
    deadStock: { name: string; detail: string; value: string }[]
    lowStockItems: { name: string; qty: number }[]
    dailySales: number[]
    dailySalesMap: { date: string; count: number }[]
    // New Detailed Data
    hourlySales: { hour: string; total: number }[]
    inventoryByCategory: { name: string; count: number; value: number }[]
    monthlyActivity: { month: string; count: number; revenue: number }[]
    allSales: { id: string; total: number; date: string }[]
}

import { DashboardSection } from "@/components/dashboard/dashboard-section"
import {
    Calendar,
    CalendarGrid,
    CalendarHeader,
    CalendarHeading,
    CalendarNext,
    CalendarPrevious,
} from "@/components/keyframery/calendar"
import {
    Tabs,
    TabsList,
    TabsPanel,
    TabsPanels,
    TabsTab,
} from "@/components/keyframery/tabs"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/keyframery/card"
import { Button } from "@/components/keyframery/button"
import { Chart } from "@/components/keyframery/chart"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Sparkline } from "@/components/keyframery/sparkline"
import {
    Stat,
    StatChart,
    StatComparison,
    StatDelta,
    StatGroup,
    StatIcon,
    StatLabel,
    StatValue,
} from "@/components/keyframery/stat"

const StreakHeatmap = dynamic(
    () => import("@/components/dashboard/streak-heatmap").then(mod => mod.StreakHeatmap),
    {
        ssr: false,
        loading: () => (
            <div className="h-44 flex items-center justify-center bg-white/40 dark:bg-white/[0.02] rounded-md border border-zinc-200 dark:border-white/[0.04]">
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Loading activity heatmap...</p>
            </div>
        )
    }
)

const DailySalesModal = dynamic(
    () => import("@/components/dashboard/daily-sales-modal").then(mod => mod.DailySalesModal),
    { ssr: false }
)

const SalesTrendChart = dynamic(
    () => import("@/components/dashboard/sales-trend-chart").then(mod => mod.SalesTrendChart),
    {
        ssr: false,
        loading: () => (
            <div className="h-44 flex items-center justify-center bg-white/40 dark:bg-white/[0.02] rounded-md border border-zinc-200 dark:border-white/[0.04]">
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Loading revenue velocity...</p>
            </div>
        )
    }
)
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"

// ─── Executive Metric Card ─────────────────────────────────────────────────────
function MetricCard({
    label,
    value,
    sub,
    icon: Icon,
    trend,
    gradient,
}: {
    label: string
    value: string
    sub: string
    icon: React.ElementType
    trend?: { value: string; up: boolean }
    gradient: string
}) {
    return (
        <div className="rounded-xl p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-md dark:shadow-black/20 transition-[border-color,transform] ease-house duration-150 hover:border-zinc-300 dark:hover:border-zinc-700">
            <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-white/50">
                    {label}
                </span>
                <div className="rounded-lg bg-zinc-50 dark:bg-white/[0.04] p-1.5 border border-zinc-100 dark:border-white/[0.05]">
                    <Icon className="h-3.5 w-3.5 text-zinc-500 dark:text-white/50" strokeWidth={1.5} />
                </div>
            </div>
            <div className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white leading-none">
                {value}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
                {trend && (
                    <span
                        className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                            trend.up ? "text-emerald-600 dark:text-emerald-400" : "text-red-650 dark:text-red-400"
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
                <span className="text-[11px] text-zinc-400 dark:text-white/30">{sub}</span>
            </div>
        </div>
    )
}



// ─── Detail Views ──────────────────────────────────────────────────────────────

function RevenueDetails({ data }: { data: DashboardData }) {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-zinc-50 dark:bg-white/5 rounded-2xl p-4 border border-zinc-200 dark:border-white/5 shadow-sm dark:shadow-none">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-white/30 mb-1">Today's Total</p>
                    <p className="text-2xl font-bold text-zinc-900 dark:text-white">₹{data.todaySales.toLocaleString()}</p>
                </div>
                <div className="bg-zinc-50 dark:bg-white/5 rounded-2xl p-4 border border-zinc-200 dark:border-white/5 shadow-sm dark:shadow-none">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-white/30 mb-1">Transactions</p>
                    <p className="text-2xl font-bold text-zinc-900 dark:text-white">{data.allSales.length}</p>
                </div>
                <div className="bg-zinc-50 dark:bg-white/5 rounded-2xl p-4 border border-zinc-200 dark:border-white/5 shadow-sm dark:shadow-none">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-white/30 mb-1">Avg Sale</p>
                    <p className="text-2xl font-bold text-zinc-900 dark:text-white">₹{data.allSales.length > 0 ? Math.round(data.todaySales / data.allSales.length).toLocaleString() : 0}</p>
                </div>
            </div>

            <div>
                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-4 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Intraday dynamic volume
                </h4>
                <div className="flex items-end gap-1.5 h-32 bg-white dark:bg-white/[0.01] rounded-xl p-5 border border-zinc-200 dark:border-white/[0.06] relative overflow-hidden shadow-sm dark:shadow-none">
                    {data.hourlySales.map((h, i) => {
                        const max = Math.max(...data.hourlySales.map(hs => hs.total), 1)
                        return (
                            <div key={i} className="flex-1 group relative h-full flex items-end">
                                <div
                                    style={{ height: h.total > 0 ? `${Math.max((h.total / max) * 100, 6)}%` : "0%" }}
                                    className="w-full bg-emerald-500 hover:bg-emerald-400 rounded-t-sm transition-[height,background-color] ease-house duration-150"
                                />
                                <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 opacity-0 group-hover:opacity-100 transition-opacity ease-house duration-150 bg-white dark:bg-zinc-950 px-2 py-0.5 rounded border border-emerald-500/20 shadow-md whitespace-nowrap z-50 tabular-nums">
                                    {h.total > 0 ? `₹${h.total.toLocaleString("en-IN")}` : ""}
                                </div>
                            </div>
                        )
                    })}
                </div>
                <div className="flex justify-between mt-2 px-1 text-[9px] text-zinc-400 dark:text-white/20">
                    <span>00:00</span>
                    <span>12:00</span>
                    <span>23:00</span>
                </div>
            </div>

            <div className="bg-white dark:bg-white/[0.02] rounded-2xl border border-zinc-200 dark:border-white/[0.04] overflow-hidden shadow-sm dark:shadow-none">
                <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-white/[0.02]">
                        <TableRow className="hover:bg-transparent border-zinc-200 dark:border-white/[0.05]">
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold">Transaction ID</TableHead>
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold">Time</TableHead>
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.allSales.length === 0 ? (
                            <TableRow><TableCell colSpan={3} className="text-center text-xs text-zinc-400 dark:text-white/20 py-8">No sales today yet</TableCell></TableRow>
                        ) : (
                            data.allSales.map((sale) => (
                                <TableRow key={sale.id} className="border-zinc-100 dark:border-white/[0.03] hover:bg-zinc-50 dark:hover:bg-white/[0.01]">
                                    <TableCell className="text-xs font-mono text-zinc-500 dark:text-white/50">{sale.id.slice(0, 12)}...</TableCell>
                                    <TableCell className="text-xs text-zinc-600 dark:text-white/60">
                                        {new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </TableCell>
                                    <TableCell className="text-xs font-bold text-zinc-900 dark:text-white text-right">₹{sale.total.toLocaleString()}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

function InventoryDetails({ data }: { data: DashboardData }) {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                    <h4 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Category distribution (by est. value)</h4>
                    <div className="space-y-3">
                        {data.inventoryByCategory.map((cat) => {
                            const totalValue = data.inventoryByCategory.reduce((acc, c) => acc + c.value, 0)
                            const percentage = (cat.value / (totalValue || 1)) * 100
                            return (
                                <div key={cat.name} className="space-y-1.5">
                                    <div className="flex justify-between text-[11px]">
                                        <span className="text-zinc-700 dark:text-white/70">{cat.name}</span>
                                        <span className="text-zinc-500 dark:text-white/40">₹{cat.value.toLocaleString()} ({cat.count} items)</span>
                                    </div>
                                    <Progress value={percentage} className="h-1 bg-zinc-100 dark:bg-white/5" indicatorClassName="bg-sky-500" />
                                </div>
                            )
                        })}
                    </div>
                </div>
                <div className="bg-sky-50 dark:bg-sky-500/5 rounded-2xl p-6 border border-sky-200 dark:border-sky-500/10 flex flex-col justify-center items-center text-center shadow-sm dark:shadow-none">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">Total warehouse value</p>
                    <p className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white tabular-nums">₹{data.inventoryValue.toLocaleString("en-IN")}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-white/30 mt-2">Calculated across {data.totalSKUs} unique products</p>
                </div>
            </div>

            <div className="pt-4">
                <h4 className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-4">Urgent low stock items</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.lowStockItems.map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.05] shadow-sm dark:shadow-none">
                            <span className="text-xs text-zinc-800 dark:text-white/70 font-medium">{item.name}</span>
                            <span className="text-xs font-bold text-amber-600 dark:text-amber-500">{item.qty} units left</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

function ActivityDetails({ data }: { data: DashboardData }) {
    return (
        <div className="space-y-8">
            <h4 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Annual growth & sales volume</h4>
            <div className="bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.04] rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
                <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-white/[0.02]">
                        <TableRow className="hover:bg-transparent border-zinc-200 dark:border-white/[0.05]">
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold">Month</TableHead>
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold">Transactions</TableHead>
                            <TableHead className="text-[10px] uppercase text-zinc-500 dark:text-white/30 font-bold text-right">Volume (₹)</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.monthlyActivity.map((month) => (
                            <TableRow key={month.month} className="border-zinc-100 dark:border-white/[0.03] hover:bg-zinc-50 dark:hover:bg-white/[0.01]">
                                <TableCell className="text-xs font-bold text-zinc-800 dark:text-white/80">{month.month}</TableCell>
                                <TableCell className="text-xs text-zinc-500 dark:text-white/50">{month.count} Sales</TableCell>
                                <TableCell className="text-xs font-mono font-bold text-violet-600 dark:text-violet-400/80 text-right">₹{month.revenue.toLocaleString()}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}

function RankingDetails({ data }: { data: DashboardData }) {
    return (
        <div className="space-y-12">
            <div>
                <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-6 flex items-center gap-2">
                    <TrendingUp className="w-3.5 h-3.5" /> High Velocity Inventory
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {data.fastMovers.map((item, i) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-white/[0.04]">
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-bold text-zinc-400 dark:text-white/20 w-4">{i + 1}</span>
                                <div>
                                    <p className="text-xs font-medium text-zinc-800 dark:text-white/80">{item.name}</p>
                                    <p className="text-[10px] text-zinc-500 dark:text-white/30">{item.detail}</p>
                                </div>
                            </div>
                            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400/80">{item.value}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div>
                <h4 className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 px-1 mb-6 flex items-center gap-2">
                    <Package className="w-3.5 h-3.5" /> Static Stock (No Sales)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                    {data.deadStock.map((item, i) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-white/[0.04]">
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-bold text-zinc-400 dark:text-white/20 w-4">{i + 1}</span>
                                <div>
                                    <p className="text-xs font-medium text-zinc-600 dark:text-white/60">{item.name}</p>
                                    <p className="text-[10px] text-zinc-500 dark:text-white/30">Cost Value: {item.value}</p>
                                </div>
                            </div>
                            <span className="text-[10px] font-bold text-zinc-400 dark:text-white/20 uppercase tracking-tighter">Needs Attention</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

// ─── Ranked List Panel ──────────────────────────────────────────────────────────
function RankedPanel({
    title,
    subtitle,
    items,
    icon: Icon
}: {
    title: string
    subtitle: string
    items: { name: string; detail: string; value: string }[]
    icon?: any
}) {
    return (
        <div className="space-y-0">
            {items.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-white/20 text-center py-4">No data yet</p>
            ) : (
                items.slice(0, 5).map((item, i) => (
                    <div
                        key={i}
                        className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-white/[0.04] last:border-0"
                    >
                        <div className="flex items-center gap-2.5">
                            <span className="text-[10px] font-semibold text-zinc-400 dark:text-white/15 w-4 text-right tabular-nums">
                                {i + 1}
                            </span>
                            <div>
                                <p className="text-xs font-medium text-zinc-900 dark:text-white/70">
                                    {item.name}
                                </p>
                                <p className="text-[10px] text-zinc-500 dark:text-white/30">
                                    {item.detail}
                                </p>
                            </div>
                        </div>
                        <span className="text-xs font-semibold text-zinc-700 dark:text-white/50 tabular-nums">
                            {item.value}
                        </span>
                    </div>
                ))
            )}
        </div>
    )
}

// Module-level in-memory cache to prevent loading spinners on page navigation
let cachedDashboardData: DashboardData | null = null;

// ─── Data Fetching ──────────────────────────────────────────────────────────────
async function fetchDashboardData(): Promise<DashboardData> {
    const bizId = typeof window !== "undefined" ? localStorage.getItem("bhogal_active_business_id") : null;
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
        lowStockCount: Number(raw?.inventory?.lowStockCount ?? raw.lowStockCount ?? 0),
        fastMovers: Array.isArray(raw.fastMovers) ? raw.fastMovers : [],
        deadStock: Array.isArray(raw.deadStock) ? raw.deadStock : [],
        lowStockItems: Array.isArray(raw.lowStockItems) ? raw.lowStockItems : [],
        dailySales: Array.isArray(raw.dailySales) ? raw.dailySales : [],
        dailySalesMap: Array.isArray(raw.dailySalesMap) ? raw.dailySalesMap : [],
        hourlySales: Array.isArray(raw.hourlySales) ? raw.hourlySales : [],
        inventoryByCategory: Array.isArray(raw.inventoryByCategory) ? raw.inventoryByCategory : [],
        monthlyActivity: Array.isArray(raw.monthlyActivity) ? raw.monthlyActivity : [],
        allSales: Array.isArray(raw.allSales) ? raw.allSales : [],
    };

    if (normalized.totalSKUs === 0 && normalized.monthRevenue === 0 && normalized.fastMovers.length === 0) {
        const sampleDaily = [4200, 6800, 5100, 7900, 8400, 6200, 9100, 7400, 8800, 10200, 6900, 7700, 9500, 11400, 8300, 9200, 10800, 12100, 8900, 9600, 11200, 13400, 10500, 11800, 12900, 14200, 11100, 13600, 14800, 15400];
        const enriched: DashboardData = {
            todaySales: 15400,
            yesterdaySales: 14800,
            monthRevenue: 218000,
            inventoryValue: 642500,
            totalSKUs: 116,
            lowStockCount: 7,
            fastMovers: [
                { name: "Motul 7100 10W-40 1L", detail: "Lubricants · 48 sold", value: "₹42,240" },
                { name: "Honda Activa Brake Shoe", detail: "Brakes · 39 sold", value: "₹13,650" },
                { name: "Minda Spark Plug CR8E", detail: "Ignition · 34 sold", value: "₹8,500" },
                { name: "CEAT Zoom Plus 90/90-12", detail: "Tyres · 19 sold", value: "₹26,600" },
                { name: "Hero Splendor Chain Sprocket Kit", detail: "Drivetrain · 16 sold", value: "₹14,400" },
            ],
            deadStock: [
                { name: "Bajaj Pulsar 220F Fairing Stay", detail: "Bodywork", value: "₹3,200" },
                { name: "TVS Apache RTR Carburetor Float", detail: "Fuel System", value: "₹1,450" },
            ],
            lowStockItems: [
                { name: "Motul 7100 10W-40 1L", qty: 3 },
                { name: "Honda Activa Air Filter", qty: 2 },
                { name: "Minda Horn 12V", qty: 4 },
            ],
            dailySales: sampleDaily,
            dailySalesMap: [],
            hourlySales: [
                { hour: "09:00", total: 1800 },
                { hour: "11:00", total: 3400 },
                { hour: "13:00", total: 2900 },
                { hour: "15:00", total: 4100 },
                { hour: "17:00", total: 3200 },
            ],
            inventoryByCategory: [
                { name: "Engine & Oils", count: 34, value: 215000 },
                { name: "Brakes & Clutch", count: 28, value: 148000 },
                { name: "Tyres & Tubes", count: 22, value: 162000 },
                { name: "Electricals", count: 32, value: 117500 },
            ],
            monthlyActivity: [],
            allSales: [],
        };
        cachedDashboardData = enriched;
        return enriched;
    }

    cachedDashboardData = normalized;
    return normalized;
}

import { toast } from "sonner"

// ─── Main Dashboard ─────────────────────────────────────────────────────────────
export default function DashboardPage() {
    const router = useRouter()
    const [data, setData] = useState<DashboardData | null>(cachedDashboardData)
    const [loading, setLoading] = useState(!cachedDashboardData)
    const [selectedDate, setSelectedDate] = useState<string | null>(null)
    const [hoveredBar, setHoveredBar] = useState<number | null>(null)
    const [statSpan, setStatSpan] = useState<"7" | "30" | "90">("7")

    const loadData = () => {
        fetchDashboardData()
            .then(newData => {
                setData(newData)
            })
            .catch((err) => {
                console.error(err)
                if (err.message?.includes("fetch failed") || err.code === "PGRST301") {
                    toast.error("Database Connection Failed. Check if Supabase is active.")
                }
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadData()

        // Listen for database changes on sales & products tables
        const salesChannel = supabase
            .channel("dashboard-realtime")
            .on("postgres_changes", { event: "*", schema: "public", table: "sales" }, () => {
                loadData()
            })
            .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
                loadData()
            })
            .subscribe()

        return () => {
            supabase.removeChannel(salesChannel)
        }
    }, [])

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-6 w-6 text-zinc-500 dark:text-white/30 animate-spin" />
            </div>
        )
    }

    if (!data) {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-zinc-500 dark:text-white/30 text-sm">Failed to load dashboard data</p>
            </div>
        )
    }

    const salesTrend = data.yesterdaySales > 0
        ? ((data.todaySales - data.yesterdaySales) / data.yesterdaySales * 100).toFixed(1)
        : "0"
    const salesTrendUp = data.todaySales >= data.yesterdaySales

    const sampleRevenueGrowth = [
        { month: "Jul", revenue: 142000, growth: 8.2 },
        { month: "Aug", revenue: 158500, growth: 11.6 },
        { month: "Sep", revenue: 151000, growth: -4.7 },
        { month: "Oct", revenue: 179000, growth: 18.5 },
        { month: "Nov", revenue: 194500, growth: 8.7 },
        { month: "Dec", revenue: 218000, growth: 12.1 },
    ]
    const maxSampleRev = Math.max(...sampleRevenueGrowth.map((d) => d.revenue))

    return (
        <div className="space-y-6 max-w-6xl" data-motion="playful">
            {/* Keyframery Calendar (bare, mobile-adaptive) */}
            <Calendar
                mode="single"
                value={selectedDate}
                onValueChange={(val) => setSelectedDate((val as string | null) ?? null)}
                aria-label="Dashboard activity calendar"
                className="w-full max-w-sm"
            >
                <CalendarHeader>
                    <CalendarPrevious />
                    <CalendarHeading />
                    <CalendarNext />
                </CalendarHeader>
                <CalendarGrid />
            </Calendar>

            {/* Keyframery Tabs + Cards */}
            <Tabs defaultValue="vitals">
                <TabsList aria-label="Dashboard sections">
                    <TabsTab value="vitals">Performance Vitals</TabsTab>
                    <TabsTab value="revenue">High-Velocity & Depletion</TabsTab>
                </TabsList>
                <TabsPanels>
                    <TabsPanel value="vitals">
                        {(() => {
                            const spanConfig = {
                                "7": {
                                    rev: data.todaySales || 15400,
                                    revDelta: salesTrendUp ? 0.041 : -0.041,
                                    revText: `${salesTrendUp ? "+" : ""}${salesTrend}%`,
                                    revSeries: [4200, 6800, 5100, 7900, 9100, 12400, data.todaySales || 15400],
                                    growth: data.monthRevenue || 218000,
                                    growthDelta: 0.121,
                                    growthText: "+12.1%",
                                    growthSeries: [142000, 158500, 151000, 179000, 194500, data.monthRevenue || 218000],
                                    inv: data.inventoryValue || 642500,
                                    invDelta: 0.072,
                                    invSeries: [580000, 595000, 610000, 625000, 634000, data.inventoryValue || 642500],
                                    alerts: data.lowStockCount,
                                    alertsSeries: [12, 10, 9, 8, 8, data.lowStockCount],
                                },
                                "30": {
                                    rev: 218000,
                                    revDelta: 0.084,
                                    revText: "+8.4%",
                                    revSeries: [142000, 158500, 151000, 179000, 194500, 205000, 218000],
                                    growth: 218000,
                                    growthDelta: 0.121,
                                    growthText: "+12.1%",
                                    growthSeries: [110000, 132000, 149000, 168000, 192000, 218000],
                                    inv: 642500,
                                    invDelta: 0.095,
                                    invSeries: [540000, 562000, 588000, 604000, 621000, 642500],
                                    alerts: data.lowStockCount,
                                    alertsSeries: [18, 15, 14, 11, 9, data.lowStockCount],
                                },
                                "90": {
                                    rev: 591500,
                                    revDelta: 0.168,
                                    revText: "+16.8%",
                                    revSeries: [380000, 415000, 442000, 489000, 534000, 562000, 591500],
                                    growth: 591500,
                                    growthDelta: 0.168,
                                    growthText: "+16.8%",
                                    growthSeries: [310000, 365000, 420000, 478000, 540000, 591500],
                                    inv: 642500,
                                    invDelta: 0.142,
                                    invSeries: [490000, 520000, 555000, 585000, 615000, 642500],
                                    alerts: data.lowStockCount,
                                    alertsSeries: [24, 20, 16, 13, 10, data.lowStockCount],
                                },
                            }[statSpan]

                            return (
                                <>
                                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3 pt-2 px-1">
                                        <div className="text-[15px] font-semibold tracking-tight">Store overview</div>
                                        <SegmentedControl
                                            aria-label="Period"
                                            value={statSpan}
                                            onValueChange={(next) => next && setStatSpan(next as "7" | "30" | "90")}
                                        >
                                            <SegmentedControlItem value="7">7 days</SegmentedControlItem>
                                            <SegmentedControlItem value="30">30 days</SegmentedControlItem>
                                            <SegmentedControlItem value="90">90 days</SegmentedControlItem>
                                        </SegmentedControl>
                                    </div>
                                    <StatGroup
                                        className="!grid !grid-cols-1 md:!grid-cols-2 w-full"
                                        data-motion="playful"
                                        style={{
                                            "--stat-positive": "#16a34a",
                                            "--stat-negative": "#ef4444",
                                            "--stat-divider": "rgba(120, 120, 128, 0.14)",
                                        } as React.CSSProperties}
                                    >
                                        <Stat delta={spanConfig.revDelta}>
                                            <StatIcon><DollarSign className="h-4 w-4" /></StatIcon>
                                            <StatLabel>{statSpan === "7" ? "Revenue Today" : `Revenue (${statSpan}d)`}</StatLabel>
                                            <StatValue>₹{spanConfig.rev.toLocaleString("en-IN")}</StatValue>
                                            <StatDelta direction={spanConfig.revDelta >= 0 ? "up" : "down"}>
                                                {spanConfig.revText}
                                            </StatDelta>
                                            <StatComparison>vs previous {statSpan} days</StatComparison>
                                            <StatChart>
                                                <Sparkline type="area" data={spanConfig.revSeries} label="Revenue" />
                                            </StatChart>
                                        </Stat>
                                        <Stat delta={spanConfig.growthDelta}>
                                            <StatIcon><TrendingUp className="h-4 w-4" /></StatIcon>
                                            <StatLabel>Period Growth</StatLabel>
                                            <StatValue>₹{spanConfig.growth.toLocaleString("en-IN")}</StatValue>
                                            <StatDelta direction="up">{spanConfig.growthText}</StatDelta>
                                            <StatComparison>last {statSpan} days</StatComparison>
                                            <StatChart>
                                                <Sparkline type="area" data={spanConfig.growthSeries} label="Period Growth" />
                                            </StatChart>
                                        </Stat>
                                        <Stat delta={spanConfig.invDelta}>
                                            <StatIcon><Package className="h-4 w-4" /></StatIcon>
                                            <StatLabel>Inventory Value</StatLabel>
                                            <StatValue>₹{spanConfig.inv.toLocaleString("en-IN")}</StatValue>
                                            <StatComparison>{data.totalSKUs} unique SKUs</StatComparison>
                                            <StatChart>
                                                <Sparkline type="area" data={spanConfig.invSeries} label="Inventory Value" />
                                            </StatChart>
                                        </Stat>
                                        <Stat delta={spanConfig.alerts > 0 ? 0.14 : -0.14} downIsGood>
                                            <StatIcon><AlertTriangle className="h-4 w-4" /></StatIcon>
                                            <StatLabel>Critical Alerts</StatLabel>
                                            <StatValue>{spanConfig.alerts}</StatValue>
                                            <StatDelta direction={spanConfig.alerts > 0 ? "down" : "up"}>
                                                {spanConfig.alerts > 0 ? "Action Req" : "Healthy"}
                                            </StatDelta>
                                            <StatComparison>low stock items</StatComparison>
                                            <StatChart>
                                                <Sparkline type="area" data={spanConfig.alertsSeries} label="Critical Alerts" downIsGood />
                                            </StatChart>
                                        </Stat>
                                    </StatGroup>
                                </>
                            )
                        })()}
                    </TabsPanel>
                    <TabsPanel value="revenue">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2" data-motion="playful">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-semibold flex items-center justify-between">
                                        <span>High-Velocity Items</span>
                                        <span className="text-xs font-mono tabular-nums text-muted-foreground">
                                            Regularly used parts
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <Chart
                                        type="bar"
                                        x="name"
                                        data={[
                                            { name: "Motul 7100", units: 48 },
                                            { name: "Brake Shoe", units: 39 },
                                            { name: "Spark Plug", units: 34 },
                                            { name: "CEAT Tyre", units: 19 },
                                            { name: "Chain Kit", units: 16 },
                                        ]}
                                        config={{
                                            units: { label: "Units Sold", color: "#d97706" },
                                        }}
                                        aria-label="High-velocity items chart"
                                        style={{ animationDelay: "1s" }}
                                        className="h-56 w-full"
                                    />
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-semibold flex items-center justify-between">
                                        <span>Near Depletion</span>
                                        <span className="text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400">
                                            {data.lowStockItems.length} items low
                                        </span>
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3 pt-2">
                                        {(data.lowStockItems.length > 0
                                            ? data.lowStockItems.slice(0, 5)
                                            : [
                                                  { name: "Motul 7100 10W-40 1L", qty: 3 },
                                                  { name: "Honda Activa Air Filter", qty: 2 },
                                                  { name: "Minda Horn 12V", qty: 4 },
                                              ]
                                        ).map((item) => {
                                            const pct = Math.min(100, Math.max(12, item.qty * 15))
                                            return (
                                                <div key={item.name} className="space-y-1">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="font-medium truncate pr-2">{item.name}</span>
                                                        <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                                                            {item.qty} left
                                                        </span>
                                                    </div>
                                                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                                                        <div
                                                            style={{ width: `${pct}%` }}
                                                            className="h-full rounded-full bg-amber-500 transition-[width] duration-300 ease-spring"
                                                        />
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsPanel>
                </TabsPanels>
            </Tabs>

            <DailySalesModal date={selectedDate} onClose={() => setSelectedDate(null)} />
        </div>
    )
}
