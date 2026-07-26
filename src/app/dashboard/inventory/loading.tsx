export default function InventoryLoading() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Header skeleton */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <div className="h-6 w-48 bg-zinc-200 dark:bg-white/10 rounded-lg" />
                    <div className="h-4 w-72 bg-zinc-100 dark:bg-white/5 rounded-md" />
                </div>
                <div className="flex gap-2">
                    <div className="h-10 w-28 bg-zinc-200 dark:bg-white/10 rounded-xl" />
                    <div className="h-10 w-32 bg-zinc-200 dark:bg-white/10 rounded-xl" />
                </div>
            </div>

            {/* Filter & Search Bar skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="h-11 md:col-span-2 bg-zinc-200 dark:bg-white/5 rounded-2xl" />
                <div className="h-11 bg-zinc-200 dark:bg-white/5 rounded-2xl" />
                <div className="h-11 bg-zinc-200 dark:bg-white/5 rounded-2xl" />
            </div>

            {/* Table skeleton */}
            <div className="bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-white/[0.06] rounded-2xl overflow-hidden p-4 space-y-3">
                <div className="h-8 bg-zinc-100 dark:bg-white/[0.04] rounded-lg w-full" />
                {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="h-12 bg-zinc-50 dark:bg-white/[0.02] rounded-xl w-full flex items-center justify-between px-4">
                        <div className="h-4 w-40 bg-zinc-200 dark:bg-white/10 rounded" />
                        <div className="h-4 w-24 bg-zinc-200 dark:bg-white/10 rounded" />
                        <div className="h-4 w-20 bg-zinc-200 dark:bg-white/10 rounded" />
                        <div className="h-4 w-16 bg-zinc-200 dark:bg-white/10 rounded" />
                    </div>
                ))}
            </div>
        </div>
    )
}
