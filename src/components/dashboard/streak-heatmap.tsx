"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ChevronLeft, ChevronRight, Calendar, Grid } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
    data: { date: string; count: number }[]
    year?: number
    onDayClick?: (dateStr: string) => void
}

export function StreakHeatmap({ data, year = new Date().getFullYear(), onDayClick }: Props) {
    const scrollRef = useRef<HTMLDivElement>(null)
    const [viewMode, setViewMode] = useState<"year" | "month">("year")
    const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth()) // 0 - 11

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]
    const monthShorts = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

    // Map data for quick lookup
    const dataMap = useMemo(() => {
        return new Map(data.map((d) => [d.date.split("T")[0], d.count]))
    }, [data])

    // Generate all days for the year
    const days = useMemo(() => {
        const result = []
        const startDate = new Date(year, 0, 1)
        const endDate = new Date(year, 11, 31)

        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split("T")[0] // YYYY-MM-DD
            const count = dataMap.get(dateStr) || 0
            const level = count > 0 ? 1 : 0

            result.push({
                date: new Date(d),
                dateStr,
                count,
                level,
            })
        }
        return result
    }, [dataMap, year])

    // Group by weeks for the 1-year grid
    const weeks = useMemo(() => {
        const result = []
        let currentWeek = []

        const firstDay = days[0]?.date.getDay() || 0
        for (let i = 0; i < firstDay; i++) {
            currentWeek.push(null)
        }

        for (const day of days) {
            currentWeek.push(day)
            if (currentWeek.length === 7) {
                result.push(currentWeek)
                currentWeek = []
            }
        }

        if (currentWeek.length > 0) {
            result.push(currentWeek)
        }

        return result
    }, [days])

    // Month labels for year view
    const monthLabels = useMemo(() => {
        const labels: { name: string; weekIndex: number }[] = []
        weeks.forEach((week, i) => {
            const firstDay = week.find((d) => d !== null)
            if (firstDay) {
                const monthName = monthShorts[firstDay.date.getMonth()]
                if (labels.length === 0 || labels[labels.length - 1].name !== monthName) {
                    labels.push({ name: monthName, weekIndex: i })
                }
            }
        })
        return labels
    }, [weeks, monthShorts])

    // Scroll to current month in Year View
    useEffect(() => {
        if (viewMode === "year" && scrollRef.current && monthLabels.length > 0) {
            const currentMonthIndex = new Date().getMonth()
            const currentMonthName = monthShorts[currentMonthIndex]
            const targetMonth = monthLabels.find((m) => m.name === currentMonthName)
            if (targetMonth) {
                const scrollPos = Math.max(0, targetMonth.weekIndex * 13 - 36)
                scrollRef.current.scrollTo({ left: scrollPos, behavior: "smooth" })
            }
        }
    }, [viewMode, monthLabels, monthShorts])

    // Filter days for Month View
    const monthDays = useMemo(() => {
        return days.filter((d) => d.date.getMonth() === selectedMonth)
    }, [days, selectedMonth])

    return (
        <div className="w-full space-y-3">
            {/* Header Controls: Zoom Modes */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-100/80 dark:bg-white/[0.03] p-1.5 rounded-md border border-zinc-200 dark:border-white/[0.06]">
                <div className="flex items-center gap-1">
                    <span className="text-xs font-medium text-zinc-500 dark:text-white/40 px-2">
                        Zoom View:
                    </span>
                    <button
                        onClick={() => setViewMode("year")}
                        className={cn(
                            "px-2.5 py-1.5 min-h-[36px] text-[11px] font-semibold rounded-sm transition-[background-color,color] ease-house duration-150 flex items-center gap-1",
                            viewMode === "year"
                                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                                : "text-zinc-600 dark:text-white/60 hover:bg-zinc-200/60 dark:hover:bg-white/10"
                        )}
                    >
                        <Grid className="w-3.5 h-3.5" /> Year
                    </button>
                    <button
                        onClick={() => setViewMode("month")}
                        className={cn(
                            "px-2.5 py-1.5 min-h-[36px] text-[11px] font-semibold rounded-sm transition-[background-color,color] ease-house duration-150 flex items-center gap-1",
                            viewMode === "month"
                                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm"
                                : "text-zinc-600 dark:text-white/60 hover:bg-zinc-200/60 dark:hover:bg-white/10"
                        )}
                    >
                        <Calendar className="w-3.5 h-3.5" /> Month (Large)
                    </button>
                </div>

                {/* Month Selector for Month View */}
                {viewMode === "month" && (
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setSelectedMonth(prev => Math.max(0, prev - 1))}
                            disabled={selectedMonth === 0}
                            className="p-1 text-zinc-600 dark:text-white/70 hover:bg-zinc-200 dark:hover:bg-white/10 rounded-sm disabled:opacity-30"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-xs font-bold text-zinc-900 dark:text-white min-w-[90px] text-center">
                            {months[selectedMonth]}
                        </span>
                        <button
                            onClick={() => setSelectedMonth(prev => Math.min(11, prev + 1))}
                            disabled={selectedMonth === 11}
                            className="p-1 text-zinc-600 dark:text-white/70 hover:bg-zinc-200 dark:hover:bg-white/10 rounded-sm disabled:opacity-30"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>

            {/* 1. YEAR VIEW (Compact 1-Year Grid) */}
            {viewMode === "year" && (
                <div ref={scrollRef} className="w-full overflow-x-auto pb-1 scrollbar-hide">
                    <div className="flex flex-col gap-1 w-fit mx-auto lg:mx-0">
                        {/* Month labels */}
                        <div className="relative h-4 mb-2" style={{ marginLeft: "36px" }}>
                            {monthLabels.map((m) => (
                                <div
                                    key={`${m.name}-${m.weekIndex}`}
                                    className="absolute text-[10px] text-zinc-500 dark:text-white/40 font-medium"
                                    style={{ left: `${m.weekIndex * 13}px` }}
                                >
                                    {m.name}
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-0 px-1">
                            {/* Day labels */}
                            <div className="flex flex-col justify-between text-[9px] text-zinc-400 dark:text-white/30 pb-2 h-[88px] shrink-0" style={{ width: "32px" }}>
                                <span>Mon</span>
                                <span>Wed</span>
                                <span>Fri</span>
                            </div>

                            {/* The Grid */}
                            <div className="flex gap-[3px]">
                                {weeks.map((week, i) => (
                                    <div key={i} className="flex flex-col gap-[3px]">
                                        {week.map((day, j) => {
                                            if (!day) return <div key={j} className="w-[10px] h-[10px]" />

                                            return (
                                                <TooltipProvider key={day.dateStr}>
                                                    <Tooltip delayDuration={0}>
                                                        <TooltipTrigger asChild>
                                                            <div
                                                                onClick={() => {
                                                                    if (day.level > 0 && onDayClick) {
                                                                        onDayClick(day.dateStr)
                                                                    }
                                                                }}
                                                                className={cn(
                                                                    "w-[10px] h-[10px] rounded-none transition-[background-color,border-color,transform] ease-house duration-150",
                                                                    day.level === 0 ? "bg-zinc-200 dark:bg-white/5" : "bg-emerald-500 cursor-pointer relative"
                                                                )}
                                                            />
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="text-[10px] bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white px-2 py-1 shadow-2xl rounded-sm">
                                                            <p>
                                                                {day.count > 0 ? (
                                                                    <><span className="font-bold text-emerald-400">{day.count} sales</span> on {day.date.toLocaleDateString("en-IN", { month: "short", day: "numeric" })} <br /><span className="text-zinc-500">Click to view/edit</span></>
                                                                ) : (
                                                                    <>No sales on {day.date.toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</>
                                                                )}
                                                            </p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            )
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 2. MONTH VIEW (Large touch-friendly boxy cells) */}
            {viewMode === "month" && (
                <div className="space-y-2">
                    <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-zinc-400 dark:text-white/30">
                        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                        {/* Empty padding days before start of month */}
                        {Array.from({ length: monthDays[0]?.date.getDay() || 0 }).map((_, idx) => (
                            <div key={`empty-${idx}`} className="h-11 sm:h-12 rounded-none bg-transparent" />
                        ))}
                        {monthDays.map((day) => (
                            <button
                                key={day.dateStr}
                                onClick={() => {
                                    if (day.level > 0 && onDayClick) {
                                        onDayClick(day.dateStr)
                                    }
                                }}
                                disabled={day.level === 0}
                                className={cn(
                                    "h-11 sm:h-12 rounded-none border flex flex-col items-center justify-center transition-[background-color,border-color,color] ease-house duration-150 p-1 relative tabular-nums",
                                    day.level > 0
                                        ? "bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20 active:scale-95 cursor-pointer"
                                        : "bg-zinc-100/50 dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.05] text-zinc-400 dark:text-white/20 opacity-60 cursor-default"
                                )}
                            >
                                <span className="text-xs font-bold tabular-nums">{day.date.getDate()}</span>
                                {day.count > 0 ? (
                                    <span className="text-[9px] font-bold bg-black/30 px-1.5 py-0.5 rounded-none mt-0.5 tabular-nums">
                                        {day.count} {day.count === 1 ? "sale" : "sales"}
                                    </span>
                                ) : (
                                    <span className="text-[8px] opacity-40">0</span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Legend */}
            <div className="flex items-center justify-end gap-2 text-[9px] text-zinc-400 dark:text-white/30 pt-1 pr-1 border-t border-zinc-200/40 dark:border-white/[0.04]">
                <div className="flex items-center gap-1.5">
                    <div className="w-[10px] h-[10px] rounded-none bg-zinc-200 dark:bg-white/5" />
                    <span>No Sales</span>
                </div>
                <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    <span className="text-emerald-500/80 font-bold">Active Sales Day (Click to open)</span>
                </div>
            </div>
        </div>
    )
}
