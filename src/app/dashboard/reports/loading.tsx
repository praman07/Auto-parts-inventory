export default function ReportsLoading() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Header skeleton */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <div className="h-6 w-32 bg-zinc-200 dark:bg-white/10 rounded-lg" />
                    <div className="h-4 w-60 bg-zinc-100 dark:bg-white/5 rounded-md" />
                </div>
                <div className="h-9 w-64 bg-zinc-200 dark:bg-white/10 rounded-xl" />
            </div>

            {/* Top KPI Cards skeleton */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-28 bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.06] rounded-2xl p-4 space-y-3">
                        <div className="h-4 w-24 bg-zinc-200 dark:bg-white/10 rounded" />
                        <div className="h-7 w-28 bg-zinc-200 dark:bg-white/10 rounded-lg" />
                        <div className="h-3 w-16 bg-zinc-100 dark:bg-white/5 rounded" />
                    </div>
                ))}
            </div>

            {/* Main content grid skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 h-72 bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.06] rounded-2xl p-4 space-y-4">
                    <div className="h-5 w-40 bg-zinc-200 dark:bg-white/10 rounded" />
                    <div className="h-48 w-full bg-zinc-100 dark:bg-white/[0.04] rounded-xl" />
                </div>
                <div className="h-72 bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.06] rounded-2xl p-4 space-y-4">
                    <div className="h-5 w-32 bg-zinc-200 dark:bg-white/10 rounded" />
                    <div className="h-48 w-full bg-zinc-100 dark:bg-white/[0.04] rounded-xl" />
                </div>
            </div>
        </div>
    )
}
