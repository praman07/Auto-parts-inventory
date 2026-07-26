export default function SuppliersLoading() {
    return (
        <div className="space-y-6 animate-pulse">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                    <div className="h-6 w-36 bg-zinc-200 dark:bg-white/10 rounded-lg" />
                    <div className="h-4 w-64 bg-zinc-100 dark:bg-white/5 rounded-md" />
                </div>
                <div className="h-10 w-36 bg-zinc-200 dark:bg-white/10 rounded-xl" />
            </div>

            {/* Search bar */}
            <div className="h-11 w-full bg-zinc-200 dark:bg-white/5 rounded-2xl" />

            {/* Vendor List skeleton */}
            <div className="bg-white dark:bg-zinc-900/30 border border-zinc-200 dark:border-white/[0.06] rounded-2xl p-4 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-14 bg-zinc-50 dark:bg-white/[0.02] rounded-xl flex items-center justify-between px-4">
                        <div className="space-y-1">
                            <div className="h-4 w-32 bg-zinc-200 dark:bg-white/10 rounded" />
                            <div className="h-3 w-24 bg-zinc-100 dark:bg-white/5 rounded" />
                        </div>
                        <div className="h-4 w-28 bg-zinc-200 dark:bg-white/10 rounded" />
                        <div className="h-4 w-16 bg-zinc-200 dark:bg-white/10 rounded" />
                    </div>
                ))}
            </div>
        </div>
    )
}
