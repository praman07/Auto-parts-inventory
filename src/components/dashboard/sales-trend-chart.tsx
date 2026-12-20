"use client"

interface SalesTrendChartProps {
    data: number[]
    total: number
}

export function SalesTrendChart({ data, total }: SalesTrendChartProps) {
    const max = Math.max(...data, 1)

    return (
        <div className="rounded-xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/[0.08] px-5 py-5 shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-white tracking-tight">
                        Revenue velocity
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Last 30 days performance
                    </p>
                </div>
                <div className="text-right">
                    <div className="text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                        ₹{total.toLocaleString("en-IN")}
                    </div>
                </div>
            </div>

            <div className="flex items-end gap-1.5 h-24">
                {data.map((v, i) => (
                    <div key={i} className="flex-1 group/bar relative h-full flex items-end">
                        <div
                            style={{ height: v > 0 ? `${Math.max((v / max) * 100, 8)}%` : "6%" }}
                            className={`w-full rounded-t-[3px] transition-[height,opacity,background-color] ease-house duration-150 ${v > 0
                                ? "bg-orange-500 hover:bg-orange-400 dark:bg-orange-500 dark:hover:bg-orange-400"
                                : "bg-zinc-200 dark:bg-white/10 opacity-50"
                                }`}
                        />
                        <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 bg-zinc-900 dark:bg-zinc-950 border border-zinc-800 dark:border-white/15 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-white opacity-0 group-hover/bar:opacity-100 transition-[opacity,transform] ease-house duration-150 scale-95 group-hover/bar:scale-100 whitespace-nowrap z-50 shadow-md tabular-nums">
                            <span className="text-zinc-400 mr-1.5">Day {i + 1}:</span>
                            ₹{v.toLocaleString("en-IN")}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-between mt-3 px-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                <span>Start</span>
                <span>Mid period</span>
                <span>Current</span>
            </div>
        </div>
    )
}
