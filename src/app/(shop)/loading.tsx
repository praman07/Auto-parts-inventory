export default function ShopLoading() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-7xl space-y-6">
            {/* Header skeleton */}
            <div className="flex flex-col gap-2">
                <div className="h-8 w-48 bg-zinc-800 rounded-xl" />
                <div className="h-4 w-72 bg-zinc-800/60 rounded-lg" />
            </div>

            {/* Filter bar skeleton */}
            <div className="h-12 w-full bg-zinc-900 border border-zinc-800 rounded-2xl" />

            {/* Products grid skeleton */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-4">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
                        <div className="h-36 w-full bg-zinc-800/80 rounded-xl" />
                        <div className="h-4 w-3/4 bg-zinc-800 rounded" />
                        <div className="h-3 w-1/2 bg-zinc-800/60 rounded" />
                        <div className="flex justify-between items-center pt-2">
                            <div className="h-5 w-16 bg-orange-500/20 rounded-md" />
                            <div className="h-8 w-8 bg-zinc-800 rounded-xl" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
