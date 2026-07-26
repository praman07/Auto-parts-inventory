"use client"

import { motion } from "framer-motion"

interface SalesTrendChartProps {
    data: number[]
    total: number
}

export function SalesTrendChart({ data, total }: SalesTrendChartProps) {
    const max = Math.max(...data, 1)

    return (
        <div className="rounded-2xl bg-white/60 dark:bg-white/[0.02] border border-white/80 dark:border-white/[0.05] px-6 py-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-2xl relative overflow-hidden group">
            {/* Ambient Background Glow */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-violet-600/10 dark:bg-violet-600/20 rounded-full blur-[100px] pointer-events-none" />

            <div className="flex items-center justify-between mb-8 relative z-10">
                <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white tracking-tight">
                        Revenue Velocity
                    </h3>
                    <p className="text-[10px] font-medium text-zinc-500 dark:text-white/30 uppercase tracking-[0.1em] mt-1">
                        Last 30 days performance
                    </p>
                </div>
                <div className="text-right">
                    <div className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">
                        ₹{total.toLocaleString("en-IN")}
                    </div>
                </div>
            </div>

            <div className="flex items-end gap-1.5 h-24 relative z-10">
                {data.map((v, i) => (
                    <div key={i} className="flex-1 group/bar relative">
                        <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: v > 0 ? `${Math.max((v / max) * 100, 8)}%` : "6%" }}
                            transition={{
                                type: "spring",
                                stiffness: 200,
                                damping: 18,
                                delay: i * 0.005
                            }}
                            className={`w-full rounded-t-[4px] transition-all relative ${v > 0
                                ? "bg-gradient-to-t from-violet-500 via-fuchsia-400 to-violet-400 dark:to-white shadow-[0_0_20px_rgba(168,85,247,0.3)] dark:shadow-[0_0_20px_rgba(168,85,247,0.5)]"
                                : "bg-black/5 dark:bg-white/5 border-t border-x border-black/10 dark:border-white/10 opacity-40 shadow-none"
                                }`}
                        />
                        {/* Tooltip on hover */}
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-white/90 dark:bg-zinc-950/95 backdrop-blur-xl border border-zinc-200 dark:border-white/20 px-2 py-2 rounded-xl text-[10px] font-black text-zinc-900 dark:text-white opacity-0 group-hover/bar:opacity-100 transition-all scale-75 group-hover:scale-100 whitespace-nowrap z-50 shadow-[0_10px_30px_rgba(0,0,0,0.1)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                            <span className="text-zinc-500 dark:text-white/40 mr-1.5">Day {i + 1}:</span>
                            ₹{v.toLocaleString()}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex justify-between mt-4 px-1 text-[9px] text-zinc-400 dark:text-white/20 font-black uppercase tracking-widest">
                <span>Start</span>
                <span>Mid Period</span>
                <span>Current</span>
            </div>
        </div>
    )
}
