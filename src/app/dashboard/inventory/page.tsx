"use client"

import React, { useState, useEffect, useCallback, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import {
    Plus,
    Import,
    Edit,
    Package,
    History,
    ShoppingCart,
    Search,
    X,
    Loader2,
    ChevronDown,
    Filter,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Button as KfButton, ButtonIcon as KfButtonIcon } from "@/components/keyframery/button"
import {
    Filter as KfFilter,
    FilterClear,
    FilterContent,
    FilterEmpty,
    FilterInput,
    FilterList,
    FilterOption,
    FilterSeparator,
    FilterTrigger,
    FilterValues,
    type FilterItem,
} from "@/components/keyframery/filter"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { useTenant } from "@/context/tenant-context"
import dynamic from "next/dynamic"

const ProductSheet = dynamic(() => import("./product-sheet").then(mod => mod.ProductSheet), { ssr: false })
const StockArrivalSheet = dynamic(() => import("./stock-arrival-sheet").then(mod => mod.StockArrivalSheet), { ssr: false })
const RestockSheet = dynamic(() => import("./restock-sheet").then(mod => mod.RestockSheet), { ssr: false })
import { cn } from "@/lib/utils"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

interface ProductRow {
    id: string
    name: string
    sku: string | null
    part_number: string | null
    cost_price: number
    selling_price: number
    stock_quantity: number
    low_stock_threshold: number
    description: string | null
    category_name: string
    category_id: string | null
    subcategory_name: string
    subcategory_id: string | null
    supplier_id: string | null
    supplier_name: string
    is_universal: boolean
    compatibility: { brand: string, model: string, year?: string, id: string }[]
    image_url: string | null
}

export function InventoryContent() {
    const { activeBusiness } = useTenant()
    const [products, setProducts] = useState<ProductRow[]>([])
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [searchQuery, setSearchQuery] = useState("")
    const [activeFilter, setActiveFilter] = useState<string>("all")
    const [sheetOpen, setSheetOpen] = useState(false)
    const [arrivalSheetOpen, setArrivalSheetOpen] = useState(false)
    const [restockSheetOpen, setRestockSheetOpen] = useState(false)
    const [activeDetailTab, setActiveDetailTab] = useState<"specs" | "bikes" | "prices">("specs")

    // UI States
    const [showFilters, setShowFilters] = useState(false)

    // Filter States
    const [selCat, setSelCat] = useState<string | null>(null)
    const [selSub, setSelSub] = useState<string | null>(null)
    const [selBrand, setSelBrand] = useState<string | null>(null)
    const [selModel, setSelModel] = useState<string | null>(null)

    // Handle URL actions
    const searchParams = useSearchParams()
    const router = useRouter()

    useEffect(() => {
        const action = searchParams.get("action")
        if (action === "update-stock") {
            setArrivalSheetOpen(true)
            setRestockSheetOpen(false)
            setSheetOpen(false)
        } else if (action === "restock") {
            setRestockSheetOpen(true)
            setArrivalSheetOpen(false)
            setSheetOpen(false)
        } else if (action === "add-product") {
            router.push("/dashboard/inventory/new")
        } else if (action === "edit-product") {
            const id = searchParams.get("id")
            if (id) {
                setSelectedId(id)
                setSheetOpen(true)
            }
            setArrivalSheetOpen(false)
            setRestockSheetOpen(false)
        } else {
            setArrivalSheetOpen(false)
            setRestockSheetOpen(false)
            setSheetOpen(false)
        }
    }, [searchParams])

    const fetchData = useCallback(async () => {
        if (!activeBusiness) return
        try {
            const res = await fetch("/api/v2/products?limit=200", {
                cache: "no-store",
                headers: { "x-business-id": activeBusiness.id },
            });
            const response = await res.json();

            if (!res.ok || response.error) {
                toast.error(`Error fetching products: ${response.error || res.status}`)
                setLoading(false)
                return
            }

            const prods = response.data || [];

            const sampleProds = prods.length > 0 ? prods : [
                { id: "sample-1", name: "Motul 7100 10W-40 1L", sku: "MOT-7100-1L", part_number: "MT-7100", cost_price_minor: 68000, selling_price_minor: 88000, stock_quantity: 3, low_stock_threshold: 8, category_name: "Engine & Oils" },
                { id: "sample-2", name: "Honda Activa Brake Shoe", sku: "HON-BRK-01", part_number: "HA-4312", cost_price_minor: 21000, selling_price_minor: 35000, stock_quantity: 2, low_stock_threshold: 6, category_name: "Brakes & Clutch" },
                { id: "sample-3", name: "Minda Spark Plug CR8E", sku: "MIN-SPK-8E", part_number: "MN-CR8E", cost_price_minor: 14000, selling_price_minor: 25000, stock_quantity: 24, low_stock_threshold: 10, category_name: "Electricals" },
                { id: "sample-4", name: "CEAT Zoom Plus 90/90-12", sku: "CEA-TYR-90", part_number: "CT-9090", cost_price_minor: 105000, selling_price_minor: 140000, stock_quantity: 12, low_stock_threshold: 4, category_name: "Tyres & Tubes" },
                { id: "sample-5", name: "Hero Splendor Chain Sprocket Kit", sku: "HER-CHN-02", part_number: "HS-2201", cost_price_minor: 62000, selling_price_minor: 90000, stock_quantity: 4, low_stock_threshold: 5, category_name: "Drivetrain" },
                { id: "sample-6", name: "Honda Activa Air Filter", sku: "HON-AIR-03", part_number: "HA-1721", cost_price_minor: 12000, selling_price_minor: 22000, stock_quantity: 2, low_stock_threshold: 6, category_name: "Engine & Oils" },
                { id: "sample-7", name: "Minda Horn 12V", sku: "MIN-HRN-12", part_number: "MN-12V", cost_price_minor: 18000, selling_price_minor: 32000, stock_quantity: 4, low_stock_threshold: 5, category_name: "Electricals" },
                { id: "sample-8", name: "Castrol Power1 4T 10W-30 1L", sku: "CAS-PWR-1L", part_number: "CP-1030", cost_price_minor: 41000, selling_price_minor: 56000, stock_quantity: 18, low_stock_threshold: 6, category_name: "Engine & Oils" },
            ];

            const mapped: ProductRow[] = sampleProds.map((p: any) => ({
                id: p.id,
                name: p.name,
                sku: p.sku,
                part_number: p.part_number,
                cost_price: Number(p.cost_price_minor ?? p.cost_price ?? 0) / (p.cost_price_minor !== undefined ? 100 : 1),
                selling_price: Number(p.selling_price_minor ?? p.selling_price ?? 0) / (p.selling_price_minor !== undefined ? 100 : 1),
                stock_quantity: Number(p.stock_quantity ?? 0),
                low_stock_threshold: Number(p.low_stock_threshold ?? 5),
                description: p.description,
                category_id: p.category_id,
                category_name: p.category_name || p.categories?.name || "Uncategorized",
                subcategory_id: p.subcategory_id,
                subcategory_name: p.subcategory_name || p.subcategories?.name || "None",
                supplier_id: p.supplier_id,
                supplier_name: p.supplier_name || p.suppliers?.name || "None",
                is_universal: !!p.is_universal,
                compatibility: [],
                image_url: p.image_r2_key || p.image_url || null,
            })).sort((a: any, b: any) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))

            setProducts(mapped)
        } catch (error: any) {
            console.error("Detailed Fetch Error:", error)
            toast.error(`Error fetching products: ${error.message}`)
        } finally {
            setLoading(false)
        }
    }, [activeBusiness])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const selectedProduct = products.find((p) => p.id === selectedId)

    const filteredProducts = products.filter((p: any) => {
        const q = searchQuery.toLowerCase().trim()
        const matchesSearch =
            !q ||
            p.name.toLowerCase().includes(q) ||
            (p.sku || "").toLowerCase().includes(q) ||
            (p.part_number || "").toLowerCase().includes(q) ||
            (p.category_name || "").toLowerCase().includes(q) ||
            (p.compatibility as any[]).some(c =>
                (c.brand || "").toLowerCase().includes(q) ||
                (c.model || "").toLowerCase().includes(q) ||
                (c.year || "").toLowerCase().includes(q) ||
                `${c.brand} ${c.model} ${c.year || ""}`.toLowerCase().includes(q)
            )

        const matchesCat = !selCat || p.category_name === selCat
        const matchesSub = !selSub || p.subcategory_name === selSub
        const matchesBrand = !selBrand || (p.compatibility as any[]).some(c => c.brand === selBrand)
        const matchesModel = !selModel || (p.compatibility as any[]).some(c => c.model === selModel)

        let baseMatch = matchesSearch && matchesCat && matchesSub && matchesBrand && matchesModel

        if (activeFilter === "low_stock") return baseMatch && p.stock_quantity <= p.low_stock_threshold && p.stock_quantity > 0
        if (activeFilter === "out_of_stock") return baseMatch && p.stock_quantity === 0
        return baseMatch
    })

    // Derive Filter Options
    const allCats = Array.from(new Set(products.map(p => p.category_name))).sort()
    const allSubs = Array.from(new Set(products
        .filter(p => !selCat || p.category_name === selCat)
        .map(p => p.subcategory_name)
    )).filter(s => s !== "None").sort()

    const allBrands = Array.from(new Set(products.flatMap(p => p.compatibility.map(c => c.brand)))).sort()
    const allModels = Array.from(new Set(products
        .flatMap(p => p.compatibility
            .filter(c => !selBrand || c.brand === selBrand)
            .map(c => c.model)
        )
    )).sort()

    const lowStockCount = products.filter((p) => p.stock_quantity <= p.low_stock_threshold && p.stock_quantity > 0).length
    const outOfStockCount = products.filter((p) => p.stock_quantity === 0).length
    const activeFiltersCount = [selCat, selSub, selBrand, selModel].filter(Boolean).length

    const markup = (p: ProductRow) => {
        if (p.cost_price === 0) return "—"
        return Math.round(((p.selling_price - p.cost_price) / p.cost_price) * 100) + "%"
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-100px)]">
                <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
            </div>
        )
    }

    return (
        <div className="flex flex-col h-[calc(100vh-60px)] -m-4 md:-m-5">
            {/* Control Bar */}
            <div className="flex flex-col border-b border-zinc-200 dark:border-white/[0.06] bg-zinc-50/80 dark:bg-zinc-900/80 z-10">
                <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:justify-between md:px-4 md:py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <KfButton
                            type="button"
                            variant="primary"
                            size="md"
                            onClick={() => router.push("/dashboard/inventory/new")}
                        >
                            <KfButtonIcon>
                                <Plus className="w-3.5 h-3.5" />
                            </KfButtonIcon>
                            Add Product
                        </KfButton>
                        <KfButton
                            type="button"
                            variant="default"
                            size="md"
                            onClick={() => router.push("/dashboard/inventory?action=update-stock")}
                        >
                            <KfButtonIcon>
                                <ShoppingCart className="w-3.5 h-3.5" />
                            </KfButtonIcon>
                            Stock Arrival
                        </KfButton>
                        <KfButton
                            type="button"
                            variant="default"
                            size="md"
                            onClick={() => router.push("/dashboard/inventory?action=restock")}
                        >
                            <KfButtonIcon>
                                <Package className="w-3.5 h-3.5" />
                            </KfButtonIcon>
                            Restock
                        </KfButton>
                        <KfFilter
                            label="Filter"
                            placeholder="Filter categories..."
                            options={categories.map<FilterItem>((cat) => ({
                                value: cat,
                                label: cat,
                                count: products.filter((p) => p.category_name === cat).length,
                            }))}
                            value={selCat ? [selCat] : []}
                            onValueChange={(vals) => {
                                setSelCat(vals.length > 0 ? vals[vals.length - 1] : "")
                            }}
                        >
                            <FilterTrigger className="h-[var(--button-height,2rem)] gap-1.5 rounded-[var(--button-radius,9px)] border-0 px-3 text-[length:var(--button-font,13px)] font-medium text-[color:var(--button-ink,var(--foreground))] [&>svg]:mr-0 [&>svg]:size-4 [&>svg]:text-current bg-[var(--button-face,var(--background))] dark:bg-[var(--button-face,var(--accent))] bg-[image:linear-gradient(to_bottom,rgb(255_255_255/0.12),rgb(0_0_0/0.045))] dark:bg-[image:linear-gradient(to_bottom,rgb(255_255_255/0.07),rgb(0_0_0/0.1))] shadow-[inset_0_1px_0_rgb(255_255_255/0.45),inset_0_-1px_0_rgb(0_0_0/0.05),0_0_0_1px_rgb(0_0_0/0.06),0_-1px_2px_rgb(0_0_0/0.025),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_0_1px_rgb(255_255_255/0.07),0_-1px_2px_rgb(0_0_0/0.1),0_2px_6px_-1px_rgb(0_0_0/0.6)] hover:bg-[color-mix(in_oklab,var(--button-face,var(--background)),var(--foreground)_3%)] dark:hover:bg-[color-mix(in_oklab,var(--button-face,var(--accent)),var(--foreground)_7%)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(0_0_0/0.06),0_0_0_1px_rgb(0_0_0/0.1),0_-1px_2px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.12)] dark:hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.1),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_0_1px_rgb(255_255_255/0.12),0_-1px_2px_rgb(0_0_0/0.1),0_2px_6px_-1px_rgb(0_0_0/0.6)] active:scale-[0.98] active:shadow-[inset_0_1px_0_rgb(255_255_255/0.2),inset_0_-1px_0_rgb(0_0_0/0.04),0_0_0_1px_rgb(0_0_0/0.1),0_-1px_1px_rgb(0_0_0/0.02),0_1px_2px_-1px_rgb(0_0_0/0.06)] dark:active:shadow-[inset_0_1px_0_rgb(255_255_255/0.04),inset_0_-1px_0_rgb(0_0_0/0.14),0_0_0_1px_rgb(255_255_255/0.09),0_-1px_1px_rgb(0_0_0/0.08),0_1px_2px_-1px_rgb(0_0_0/0.6)] data-open:bg-[var(--button-face,var(--background))] dark:data-open:bg-[var(--button-face,var(--accent))] transition-[box-shadow,transform,background-color] has-[[data-slot=filter-values][data-empty]]:pr-3">
                                <Filter className="h-3.5 w-3.5" />
                                Filter
                                <FilterValues max={2} />
                            </FilterTrigger>
                            <FilterContent>
                                <FilterInput placeholder="Filter categories..." />
                                <FilterEmpty>No results.</FilterEmpty>
                                <FilterList>
                                    {categories.map((cat) => (
                                        <FilterOption
                                            key={cat}
                                            data-value={cat}
                                            value={cat}
                                            label={cat}
                                            count={products.filter((p) => p.category_name === cat).length}
                                        >
                                            {cat}
                                        </FilterOption>
                                    ))}
                                    <FilterSeparator className="hidden has-[+[data-slot=combobox-item]]:block" />
                                    <FilterClear />
                                </FilterList>
                            </FilterContent>
                        </KfFilter>
                    </div>
                </div>

                {/* Extended Dropdown-based Filter Panel */}
                {showFilters && (
                    <div className="border-t border-zinc-200 dark:border-white/[0.04] p-3.5 md:p-4 bg-zinc-50 dark:bg-zinc-900/60 animate-in slide-in-from-top-2 duration-300">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                            {/* Category Filter */}
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold text-zinc-400 dark:text-white/30 uppercase tracking-widest pl-0.5">Category</label>
                                <Select
                                    value={selCat || "all"}
                                    onValueChange={(val) => {
                                        setSelCat(val === "all" ? null : val)
                                        setSelSub(null)
                                    }}
                                >
                                    <SelectTrigger className="h-8.5 bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.08] text-xs shadow-sm">
                                        <SelectValue placeholder="All Categories" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white max-h-60">
                                        <SelectItem value="all">All Categories</SelectItem>
                                        {allCats.map(cat => (
                                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Subcategory Filter */}
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold text-zinc-400 dark:text-white/30 uppercase tracking-widest pl-0.5">Sub-Type</label>
                                <Select
                                    value={selSub || "all"}
                                    onValueChange={(val) => setSelSub(val === "all" ? null : val)}
                                    disabled={!selCat && allSubs.length === 0}
                                >
                                    <SelectTrigger className="h-8.5 bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.08] text-xs shadow-sm disabled:opacity-50">
                                        <SelectValue placeholder="All Sub-Types" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white max-h-60">
                                        <SelectItem value="all">All Sub-Types</SelectItem>
                                        {allSubs.map(sub => (
                                            <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Brand Filter */}
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold text-zinc-400 dark:text-white/30 uppercase tracking-widest pl-0.5">Brand</label>
                                <Select
                                    value={selBrand || "all"}
                                    onValueChange={(val) => {
                                        setSelBrand(val === "all" ? null : val)
                                        setSelModel(null)
                                    }}
                                >
                                    <SelectTrigger className="h-8.5 bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.08] text-xs shadow-sm">
                                        <SelectValue placeholder="All Brands" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white max-h-60">
                                        <SelectItem value="all">All Brands</SelectItem>
                                        {allBrands.map(brand => (
                                            <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Model Filter */}
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold text-zinc-400 dark:text-white/30 uppercase tracking-widest pl-0.5">Model</label>
                                <Select
                                    value={selModel || "all"}
                                    onValueChange={(val) => setSelModel(val === "all" ? null : val)}
                                    disabled={!selBrand && allModels.length === 0}
                                >
                                    <SelectTrigger className="h-8.5 bg-white dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.08] text-xs shadow-sm disabled:opacity-50">
                                        <SelectValue placeholder="All Models" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white max-h-60">
                                        <SelectItem value="all">All Models</SelectItem>
                                        {allModels.map(model => (
                                            <SelectItem key={model} value={model}>{model}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Reset Actions */}
                        {activeFiltersCount > 0 && (
                            <div className="flex justify-end pt-2 border-t border-zinc-200 dark:border-white/[0.04] mt-3.5">
                                <button
                                    onClick={() => {
                                        setSelCat(null)
                                        setSelSub(null)
                                        setSelBrand(null)
                                        setSelModel(null)
                                    }}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-red-500/10 hover:bg-red-500/20 text-red-650 dark:text-red-400 border border-red-500/20 transition-colors shadow-sm"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    Clear All Filters
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex flex-1 overflow-hidden">
                {/* Data Grid */}
                <div className="flex-1 overflow-auto bg-zinc-50 dark:bg-zinc-950">
                    {filteredProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-zinc-400 dark:text-white/20 gap-2">
                            <Package className="h-10 w-10" strokeWidth={1} />
                            <p className="text-xs text-zinc-500 dark:text-white/30">
                                {products.length === 0 ? "No products yet — add your first product" : "No products match your filter"}
                            </p>
                        </div>
                    ) : (
                        <>
                            <table className="hidden md:table w-full text-left border-separate border-spacing-0">
                                <thead className="sticky top-0 z-10 bg-white dark:bg-zinc-900 shadow-sm dark:shadow-black">
                                    <tr className="text-[10px] font-black uppercase tracking-[0.15em] text-zinc-500 dark:text-white/30">
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 bg-white dark:bg-transparent">SKU / Code</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 bg-white dark:bg-transparent">Product Identity</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 text-center bg-white dark:bg-transparent">Shelf Category</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 bg-white dark:bg-transparent">In Stock</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 text-right bg-white dark:bg-transparent">Unit Cost</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 text-center bg-white dark:bg-transparent">Gain</th>
                                        <th className="border-b border-zinc-200 dark:border-white/[0.08] py-4 px-4 text-right bg-white dark:bg-transparent">Retail Rate</th>
                                    </tr>
                                </thead>
                                <tbody className="text-[11px]">
                                    {filteredProducts.map((p) => {
                                        const isSelected = p.id === selectedId
                                        const isLow = p.stock_quantity <= p.low_stock_threshold && p.stock_quantity > 0
                                        const isOut = p.stock_quantity === 0
                                        return (
                                            <tr
                                                key={p.id}
                                                onClick={() => {
                                                    setSelectedId(p.id)
                                                    setActiveDetailTab("specs")
                                                    setDialogOpen(true)
                                                }}
                                                className={`group cursor-pointer transition-all ${isSelected
                                                    ? "bg-zinc-100 dark:bg-white/[0.05] shadow-[inset_4px_0_0_0_#f97316]"
                                                    : "hover:bg-zinc-100/50 dark:hover:bg-white/[0.02]"
                                                    } border-b border-zinc-200 dark:border-white/[0.04]`}
                                            >
                                                <td className={`font-mono text-xs font-bold py-5 px-4 ${isSelected ? "text-orange-500" : "text-zinc-500 dark:text-white/30"}`}>
                                                    {p.sku || "—"}
                                                </td>
                                                <td className="py-5 px-4">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-black text-[14px] text-zinc-900 dark:text-white tracking-tight">{p.name}</span>
                                                            {p.part_number && (
                                                                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded">
                                                                    P/N: {p.part_number}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-1 flex-wrap">
                                                            {p.is_universal ? (
                                                                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-sm">
                                                                    Universal Fit
                                                                </span>
                                                            ) : p.compatibility.length > 0 ? (
                                                                p.compatibility.map((c, idx) => (
                                                                    <span key={idx} className="px-1.5 py-0.5 text-[9px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-sm">
                                                                        {c.brand} {c.model}{c.year ? ` (${c.year})` : ''}
                                                                    </span>
                                                                ))
                                                            ) : (
                                                                <span className="text-[10px] text-zinc-400 dark:text-white/20 italic">No compatibility set</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-5 px-4 text-center">
                                                    <span className="inline-flex rounded-lg bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] px-2.5 py-1 text-[10px] font-black uppercase text-zinc-600 dark:text-white/40 tracking-wider">
                                                        {p.category_name}
                                                    </span>
                                                </td>
                                                <td className="py-5 px-4">
                                                    <div className="flex items-center gap-2.5">
                                                        <span className={`font-mono text-[13px] font-bold tabular-nums ${isOut ? "text-red-500 dark:text-red-400" : isLow ? "text-amber-500 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                                                            {p.stock_quantity.toString().padStart(2, '0')}
                                                        </span>
                                                        {isLow && (
                                                            <span className="px-2 py-0.5 rounded-sm bg-amber-500/10 text-amber-600 dark:text-amber-500 text-[9px] font-black uppercase tracking-tight border border-amber-500/20">
                                                                Restock
                                                            </span>
                                                        )}
                                                        {isOut && (
                                                            <span className="px-2 py-0.5 rounded-sm bg-red-500/10 text-red-600 dark:text-red-500 text-[9px] font-black uppercase tracking-tight border border-red-500/20">
                                                                Depleted
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="text-zinc-500 dark:text-white/40 py-5 px-4 tabular-nums text-right text-[13px] font-medium">₹{p.cost_price.toLocaleString("en-IN")}</td>
                                                <td className="text-zinc-400 dark:text-white/30 py-5 px-4 text-center">
                                                    <span className="text-[10px] font-black bg-zinc-100 dark:bg-white/[0.04] px-2 py-1 rounded-lg border border-zinc-200 dark:border-white/[0.08]">{markup(p)}</span>
                                                </td>
                                                <td className="font-black text-zinc-900 dark:text-white py-5 px-4 tabular-nums text-right text-[15px]">₹{p.selling_price.toLocaleString("en-IN")}</td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>

                            {/* Mobile Card List — 2 Columns */}
                            <div className="md:hidden grid grid-cols-2 gap-2 p-2 bg-zinc-100/60 dark:bg-zinc-950">
                                {filteredProducts.map((p) => {
                                    const isSelected = p.id === selectedId
                                    const isLow = p.stock_quantity <= p.low_stock_threshold && p.stock_quantity > 0
                                    const isOut = p.stock_quantity === 0
                                    return (
                                        <div
                                            key={p.id}
                                            onClick={() => {
                                                setSelectedId(p.id)
                                                setActiveDetailTab("specs")
                                                setDialogOpen(true)
                                            }}
                                            className={cn(
                                                "p-2.5 rounded-sm border border-zinc-200 dark:border-white/[0.08] flex flex-col justify-between transition-all cursor-pointer shadow-sm dark:shadow-none",
                                                isSelected
                                                    ? "bg-orange-500/10 border-orange-500/30 dark:bg-orange-500/10 dark:border-orange-500/30"
                                                    : "bg-white dark:bg-zinc-900"
                                            )}
                                        >
                                            <div className="flex flex-col gap-1.5 min-w-0">
                                                <div className="flex items-start justify-between gap-1">
                                                    <h4 className="text-xs font-bold text-zinc-900 dark:text-white tracking-tight leading-tight line-clamp-2">
                                                        {p.name}
                                                    </h4>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1 text-[9px] text-zinc-500 dark:text-white/40">
                                                    {p.part_number ? (
                                                        <span className="font-mono bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20 px-1 py-0.5 rounded-none">
                                                            P/N: {p.part_number}
                                                        </span>
                                                    ) : (
                                                        <span className="font-mono bg-zinc-100 dark:bg-white/[0.04] px-1 py-0.5 rounded-none">
                                                            {p.sku || "No SKU"}
                                                        </span>
                                                    )}
                                                    <span className="uppercase tracking-wider px-1 py-0.5 bg-zinc-100 dark:bg-white/[0.04] rounded">
                                                        {p.category_name}
                                                    </span>
                                                </div>
                                                {p.is_universal ? (
                                                    <span className="self-start px-1.5 py-0.5 text-[8px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 rounded-none">
                                                        Universal Fit
                                                    </span>
                                                ) : p.compatibility.length > 0 ? (
                                                    <span className="self-start px-1.5 py-0.5 text-[8px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-none truncate max-w-full">
                                                        {p.compatibility[0].brand} {p.compatibility[0].model}
                                                        {p.compatibility.length > 1 ? ` +${p.compatibility.length - 1}` : ''}
                                                    </span>
                                                ) : null}
                                            </div>

                                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-100 dark:border-white/[0.04]">
                                                <div className="flex items-center gap-1">
                                                    <span className={cn(
                                                        "font-mono text-xs font-bold",
                                                        isOut ? "text-red-500" : isLow ? "text-amber-500" : "text-emerald-500"
                                                    )}>
                                                        {p.stock_quantity} pcs
                                                    </span>
                                                    {isLow && (
                                                        <span className="px-1 py-0.2 rounded-none bg-amber-500/10 text-amber-500 text-[8px] font-bold uppercase tracking-tight border border-amber-500/20">
                                                            Low
                                                        </span>
                                                    )}
                                                    {isOut && (
                                                        <span className="px-1 py-0.2 rounded-none bg-red-500/10 text-red-500 text-[8px] font-bold uppercase tracking-tight border border-red-500/20">
                                                            Out
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-xs font-bold text-zinc-900 dark:text-white tabular-nums">
                                                    ₹{p.selling_price.toLocaleString("en-IN")}
                                                </span>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </>
                    )}
                </div>

                {/* Side Detail Panel — only on very wide screens */}
                <div className="w-96 border-l border-zinc-200 dark:border-white/[0.08] bg-white/50 dark:bg-zinc-900/50 backdrop-blur-3xl flex-col hidden 2xl:flex">
                    {selectedProduct ? (
                        <div className="flex flex-col h-full animate-in slide-in-from-right-4 duration-300">
                            {/* Product Header (Slimmer) */}
                            <div className="px-5 py-4 border-b border-zinc-200 dark:border-white/[0.06]">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="px-2 py-0.5 rounded-sm bg-zinc-100 dark:bg-white/[0.06] text-[9px] font-bold text-zinc-600 dark:text-white/40 border border-zinc-200 dark:border-white/[0.08] uppercase">
                                        {selectedProduct.category_name}
                                    </span>
                                    <button onClick={() => setSelectedId(null)} className="text-zinc-400 dark:text-white/20 hover:text-zinc-600 dark:hover:text-white/50 transition-colors">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <h2 className="text-base font-bold text-zinc-900 dark:text-white leading-tight truncate" title={selectedProduct.name}>
                                    {selectedProduct.name}
                                </h2>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <p className="text-[10px] font-mono text-zinc-500 dark:text-white/25 tracking-tight">SKU: {selectedProduct.sku || "N/A"}</p>
                                    <span className="text-zinc-300 dark:text-white/10 text-[8px]">•</span>
                                    <p className="text-[10px] font-mono text-zinc-600 dark:text-white/50 tracking-tight font-bold">P/N: {selectedProduct.part_number || "N/A"}</p>
                                </div>
                            </div>

                            {/* Tab Switcher */}
                            <div className="flex px-5 border-b border-zinc-200 dark:border-white/[0.06] bg-zinc-50 dark:bg-white/[0.02]">
                                {[
                                    { id: "specs", label: "Specs" },
                                    { id: "bikes", label: "Bikes" },
                                    { id: "prices", label: "Prices" }
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveDetailTab(tab.id as any)}
                                        className={`flex-1 py-3 text-[11px] font-bold transition-all border-b-2 ${activeDetailTab === tab.id
                                            ? "text-zinc-900 dark:text-white border-zinc-900 dark:border-white"
                                            : "text-zinc-400 dark:text-white/20 border-transparent hover:text-zinc-600 dark:hover:text-white/40"
                                            }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>

                            {/* Tab Content */}
                            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                                {activeDetailTab === "specs" && (
                                    <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
                                        {/* Status Row */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-sm p-3 shadow-sm dark:shadow-none">
                                                <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-1">Stock</p>
                                                <div className="flex items-baseline gap-1">
                                                    <span className={`text-lg font-bold tabular-nums ${selectedProduct.stock_quantity <= selectedProduct.low_stock_threshold ? "text-amber-500 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                                                        {selectedProduct.stock_quantity}
                                                    </span>
                                                    <span className="text-[10px] text-zinc-400 dark:text-white/20 font-medium">units</span>
                                                </div>
                                            </div>
                                            <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-sm p-3 shadow-sm dark:shadow-none">
                                                <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-1">Limit</p>
                                                <span className="text-lg font-bold tabular-nums text-zinc-600 dark:text-white/50">
                                                    {selectedProduct.low_stock_threshold}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Logistics Grid */}
                                        <div className="space-y-4">
                                            <div>
                                                <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-2">Primary Supplier</p>
                                                <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-white/70 bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] p-2.5 rounded-sm shadow-sm dark:shadow-none">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-violet-500/50" />
                                                    {selectedProduct.supplier_name}
                                                </div>
                                            </div>
                                            {selectedProduct.description && (
                                                <div>
                                                    <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-2">Notes & Context</p>
                                                    <div className="text-[11px] text-zinc-600 dark:text-white/50 leading-relaxed bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.04] p-3 rounded-sm italic shadow-sm dark:shadow-none">
                                                        "{selectedProduct.description}"
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {activeDetailTab === "bikes" && (
                                    <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                                        {selectedProduct.is_universal ? (
                                            <div className="flex flex-col items-center text-center py-6 gap-3">
                                                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm dark:shadow-none">
                                                    <Package className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-zinc-900 dark:text-white/80">Universal Part</p>
                                                    <p className="text-[10px] text-zinc-500 dark:text-white/30 mt-1 max-w-[160px]">This component is designed to fit all vehicle models.</p>
                                                </div>
                                            </div>
                                        ) : selectedProduct.compatibility.length > 0 ? (
                                            <div className="space-y-4">
                                                {/* Group by Company */}
                                                {Object.entries(
                                                    selectedProduct.compatibility.reduce((acc: any, curr) => {
                                                        if (!acc[curr.brand]) acc[curr.brand] = []
                                                        acc[curr.brand].push(curr.model)
                                                        return acc
                                                    }, {})
                                                ).map(([brand, models]: [string, any]) => (
                                                    <div key={brand} className="space-y-2">
                                                        <h4 className="text-[10px] font-bold text-violet-600/80 dark:text-violet-400/60 uppercase tracking-widest pl-1">{brand}</h4>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {models.map((m: string) => (
                                                                <span key={m} className="px-2 py-1 rounded-sm bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.06] text-[10px] font-medium text-zinc-600 dark:text-white/60 shadow-sm dark:shadow-none">
                                                                    {m}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="py-10 text-center">
                                                <p className="text-[11px] text-zinc-400 dark:text-white/20 italic">No compatibility mapping found.</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeDetailTab === "prices" && (
                                    <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                                        <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-lg p-5 space-y-4 shadow-sm dark:shadow-none">
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-zinc-500 dark:text-white/30">Cost Price</span>
                                                <span className="text-sm font-bold text-zinc-700 dark:text-white/60 tabular-nums">₹{selectedProduct.cost_price.toLocaleString("en-IN")}</span>
                                            </div>
                                            <div className="flex justify-between items-center py-4 border-y border-zinc-100 dark:border-white/[0.04]">
                                                <span className="text-xs text-zinc-500 dark:text-white/30">Selling Price</span>
                                                <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">₹{selectedProduct.selling_price.toLocaleString("en-IN")}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-zinc-500 dark:text-white/30">Profit Margin</span>
                                                <div className="text-right">
                                                    <span className="text-sm font-bold text-emerald-600/80 dark:text-emerald-400/60 block">₹{(selectedProduct.selling_price - selectedProduct.cost_price).toLocaleString("en-IN")}</span>
                                                    <span className="text-[10px] font-bold text-zinc-400 dark:text-white/20">{markup(selectedProduct)} markup</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Actions (Slimmer) */}
                            <div className="p-4 border-t border-zinc-200 dark:border-white/[0.06] bg-zinc-50 dark:bg-white/[0.02] flex gap-2">
                                <button
                                    onClick={() => setSheetOpen(true)}
                                    className="flex-1 h-10 bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 rounded-sm text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors shadow-sm dark:shadow-none"
                                >
                                    Edit Part
                                </button>
                                <button
                                    onClick={async () => {
                                        if (!activeBusiness || !selectedProduct) return;
                                        const res = await fetch(`/api/v2/products/${selectedProduct.id}/barcodes`, {
                                            method: "POST",
                                            headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
                                            body: JSON.stringify({ mode: "generate", setPrimary: true }),
                                        });
                                        const json = (await res.json().catch(() => ({}))) as { data?: { barcode?: string }; error?: string };
                                        if (res.ok && json.data?.barcode) {
                                            toast.success(`Generated Barcode: ${json.data.barcode}`);
                                        } else {
                                            toast.error(json.error || "Barcode generation failed");
                                        }
                                    }}
                                    title="Generate Barcode"
                                    className="px-3 h-10 bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-white/70 hover:bg-zinc-50 rounded-sm text-xs font-bold transition-colors"
                                >
                                    Barcode
                                </button>
                                <button
                                    onClick={() => router.push("/dashboard/stock")}
                                    title="Stock History"
                                    className="w-10 h-10 bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-zinc-500 dark:text-white/40 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 rounded-sm flex items-center justify-center transition-colors shadow-sm dark:shadow-none"
                                >
                                    <History className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={async () => {
                                        if (!activeBusiness || !selectedProduct) return;
                                        const res = await fetch(`/api/v2/products/${selectedProduct.id}`, {
                                            method: "DELETE",
                                            headers: { "x-business-id": activeBusiness.id },
                                        });
                                        if (res.ok) {
                                            toast.success("Product archived");
                                            setSelectedId(null);
                                            void fetchData();
                                        } else {
                                            toast.error("Failed to delete product");
                                        }
                                    }}
                                    title="Delete Product"
                                    className="px-3 h-10 bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500/20 rounded-sm text-xs font-bold transition-colors"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-zinc-400 dark:text-white/10 p-10 text-center gap-4">
                            <Package className="w-10 h-10" strokeWidth={1} />
                            <div>
                                <h3 className="text-[13px] font-bold text-zinc-500 dark:text-white/20 mb-1">No Part Selected</h3>
                                <p className="text-[10px] max-w-[140px] mx-auto opacity-70 dark:opacity-50">Select a part from the list to view specifications.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Product Detail Dialog (all screen sizes) ── */}
            {dialogOpen && selectedProduct && (
                <div
                    className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-zinc-900/60 dark:bg-black/60 backdrop-blur-sm"
                    onClick={(e) => { if (e.target === e.currentTarget) setDialogOpen(false) }}
                >
                    <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.1] rounded-lg shadow-xl dark:shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 fade-in duration-200">
                        {/* Header */}
                        <div className="px-6 py-5 border-b border-zinc-200 dark:border-white/[0.06] flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                                <span className="inline-block px-2 py-0.5 rounded-sm bg-zinc-100 dark:bg-white/[0.06] text-[9px] font-bold text-zinc-600 dark:text-white/40 border border-zinc-200 dark:border-white/[0.08] uppercase mb-2">
                                    {selectedProduct.category_name}
                                </span>
                                <h2 className="text-base font-bold text-zinc-900 dark:text-white leading-tight">{selectedProduct.name}</h2>
                                <div className="flex items-center gap-2 mt-1">
                                    <p className="text-[10px] font-mono text-zinc-500 dark:text-white/25">SKU: {selectedProduct.sku || "N/A"}</p>
                                    <span className="text-zinc-300 dark:text-white/10 text-[8px]">•</span>
                                    <p className="text-[10px] font-mono text-zinc-600 dark:text-white/50 font-bold">P/N: {selectedProduct.part_number || "N/A"}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setDialogOpen(false)}
                                className="w-8 h-8 rounded-sm bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-transparent text-zinc-500 dark:text-white/30 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors shrink-0 shadow-sm dark:shadow-none"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="flex border-b border-zinc-200 dark:border-white/[0.06] bg-zinc-50 dark:bg-white/[0.02]">
                            {(["specs", "bikes", "prices"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveDetailTab(tab)}
                                    className={`flex-1 py-3 text-[11px] font-bold capitalize transition-all border-b-2 ${activeDetailTab === tab
                                        ? "text-zinc-900 dark:text-white border-orange-500"
                                        : "text-zinc-400 dark:text-white/20 border-transparent hover:text-zinc-600 dark:hover:text-white/40"
                                        }`}
                                >
                                    {tab}
                                </button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-y-auto p-6">
                            {activeDetailTab === "specs" && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-sm p-3 shadow-sm dark:shadow-none">
                                            <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-1">Stock</p>
                                            <div className="flex items-baseline gap-1">
                                                <span className={`text-lg font-bold tabular-nums ${selectedProduct.stock_quantity === 0 ? "text-red-500 dark:text-red-400"
                                                    : selectedProduct.stock_quantity <= selectedProduct.low_stock_threshold ? "text-amber-500 dark:text-amber-400"
                                                        : "text-emerald-600 dark:text-emerald-400"
                                                    }`}>
                                                    {selectedProduct.stock_quantity}
                                                </span>
                                                <span className="text-[10px] text-zinc-400 dark:text-white/20 font-medium">units</span>
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-sm p-3 shadow-sm dark:shadow-none">
                                            <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-1">Limit</p>
                                            <span className="text-lg font-bold tabular-nums text-zinc-600 dark:text-white/50">
                                                {selectedProduct.low_stock_threshold}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-2">Primary Supplier</p>
                                            <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-white/70 bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] p-2.5 rounded-sm shadow-sm dark:shadow-none">
                                                <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                                                {selectedProduct.supplier_name}
                                            </div>
                                        </div>
                                        {selectedProduct.description && (
                                            <div>
                                                <p className="text-[9px] font-bold text-zinc-500 dark:text-white/20 uppercase mb-2">Notes & Context</p>
                                                <div className="text-[11px] text-zinc-600 dark:text-white/50 leading-relaxed bg-white dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.04] p-3 rounded-sm italic shadow-sm dark:shadow-none">
                                                    "{selectedProduct.description}"
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                            {activeDetailTab === "bikes" && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    {selectedProduct.is_universal ? (
                                        <div className="flex flex-col items-center text-center py-6 gap-3">
                                            <div className="w-12 h-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 shadow-sm dark:shadow-none">
                                                <Package className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-zinc-900 dark:text-white/80">Universal Part</p>
                                                <p className="text-[10px] text-zinc-500 dark:text-white/30 mt-1 max-w-[160px]">This component is designed to fit all vehicle models.</p>
                                            </div>
                                        </div>
                                    ) : selectedProduct.compatibility.length > 0 ? (
                                        <div className="space-y-4">
                                            {Object.entries(
                                                selectedProduct.compatibility.reduce((acc: any, curr) => {
                                                    if (!acc[curr.brand]) acc[curr.brand] = []
                                                    acc[curr.brand].push(curr)
                                                    return acc
                                                }, {})
                                            ).map(([brand, items]: [string, any]) => (
                                                <div key={brand} className="space-y-2">
                                                    <h4 className="text-[10px] font-bold text-orange-600/80 dark:text-orange-400/60 uppercase tracking-widest">{brand}</h4>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {items.map((item: any, idx: number) => (
                                                            <span key={idx} className="px-2 py-1 rounded-sm bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.06] text-[10px] font-medium text-zinc-600 dark:text-white/60 shadow-sm dark:shadow-none">
                                                                {item.model}{item.year ? ` (${item.year})` : ''}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-[11px] text-zinc-400 dark:text-white/20 italic text-center py-8">No compatibility mapping found.</p>
                                    )}
                                </div>
                            )}
                            {activeDetailTab === "prices" && (
                                <div className="space-y-4 animate-in fade-in duration-200">
                                    <div className="bg-white dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.06] rounded-lg p-5 space-y-4 shadow-sm dark:shadow-none">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs text-zinc-500 dark:text-white/30">Cost Price</span>
                                            <span className="text-sm font-bold text-zinc-700 dark:text-white/60 tabular-nums">₹{selectedProduct.cost_price.toLocaleString("en-IN")}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-4 border-y border-zinc-100 dark:border-white/[0.04]">
                                            <span className="text-xs text-zinc-500 dark:text-white/30">Selling Price</span>
                                            <span className="text-xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">₹{selectedProduct.selling_price.toLocaleString("en-IN")}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs text-zinc-500 dark:text-white/30">Profit Margin</span>
                                            <div className="text-right">
                                                <span className="text-sm font-bold text-orange-600/80 dark:text-orange-400/60 block">₹{(selectedProduct.selling_price - selectedProduct.cost_price).toLocaleString("en-IN")}</span>
                                                <span className="text-[10px] font-bold text-zinc-400 dark:text-white/20">{markup(selectedProduct)} markup</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="p-3.5 border-t border-zinc-200 dark:border-white/[0.06] bg-zinc-50 dark:bg-white/[0.02] flex items-center gap-2 rounded-b-lg">
                            <button
                                onClick={() => { setDialogOpen(false); router.push(`/dashboard/inventory?action=edit-product&id=${selectedId}`) }}
                                className="flex-1 h-11 bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white rounded-sm text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
                            >
                                <Edit className="w-4 h-4" />
                                Edit Part
                            </button>
                            <button
                                onClick={async () => {
                                    if (!activeBusiness || !selectedProduct) return;
                                    const res = await fetch(`/api/v2/products/${selectedProduct.id}/barcodes`, {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
                                        body: JSON.stringify({ mode: "generate", setPrimary: true }),
                                    });
                                    const json = (await res.json().catch(() => ({}))) as { data?: { barcode?: string }; error?: string };
                                    if (res.ok && json.data?.barcode) {
                                        toast.success(`Generated Barcode: ${json.data.barcode}`);
                                    } else {
                                        toast.error(json.error || "Barcode generation failed");
                                    }
                                }}
                                className="px-3 h-11 bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-white/70 hover:bg-zinc-50 rounded-sm text-xs font-bold transition-colors"
                            >
                                Barcode
                            </button>
                            <button
                                onClick={() => { setDialogOpen(false); router.push("/dashboard/stock"); }}
                                className="px-3 h-11 bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-white/70 hover:bg-zinc-50 rounded-sm text-xs font-bold transition-colors"
                            >
                                Stock History
                            </button>
                            <button
                                onClick={async () => {
                                    if (!activeBusiness || !selectedProduct) return;
                                    const res = await fetch(`/api/v2/products/${selectedProduct.id}`, {
                                        method: "DELETE",
                                        headers: { "x-business-id": activeBusiness.id },
                                    });
                                    if (res.ok) {
                                        toast.success("Product archived");
                                        setDialogOpen(false);
                                        setSelectedId(null);
                                        void fetchData();
                                    } else {
                                        toast.error("Failed to delete product");
                                    }
                                }}
                                className="px-3 h-11 bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500/20 rounded-sm text-xs font-bold transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ProductSheet
                open={sheetOpen}
                onOpenChange={(val) => {
                    if (!val) {
                        router.push("/dashboard/inventory")
                    }
                }}
                onSaved={fetchData}
                initialData={selectedProduct}
            />

            <StockArrivalSheet
                open={arrivalSheetOpen}
                onOpenChange={(val) => {
                    if (!val) {
                        router.push("/dashboard/inventory")
                    }
                }}
                onSaved={fetchData}
                products={products}
            />

            <RestockSheet
                open={restockSheetOpen}
                onOpenChange={(val) => {
                    if (!val) {
                        router.push("/dashboard/inventory")
                    }
                }}
                products={products}
                onOrderGenerated={fetchData}
            />
        </div >
    )
}

export default function InventoryPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>}>
            <InventoryContent />
        </Suspense>
    )
}
