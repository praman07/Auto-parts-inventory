"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Save, Plus, Check, Lock, ChevronDown, X, Package } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

/* Compact Searchable Dropdown (Light/Dark mode + Black & White theme) */
function CompactDropdown({
    label,
    value,
    options,
    onChange,
    onCreate,
    placeholder,
}: {
    label: string
    value: string
    options: { id: string; name: string }[]
    onChange: (id: string) => void
    onCreate?: (name: string) => Promise<string | null>
    placeholder?: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState("")
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        function close(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener("mousedown", close)
        return () => document.removeEventListener("mousedown", close)
    }, [])

    const filtered = options.filter((o) =>
        o.name.toLowerCase().includes(search.toLowerCase())
    )
    const selected = options.find((o) => o.id === value)
    const showCreate = onCreate && search.trim() && !filtered.some((f) => f.name.toLowerCase() === search.trim().toLowerCase())

    return (
        <div ref={ref} className="relative">
            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                {label}
            </label>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between h-9 px-3 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white hover:border-zinc-400 dark:hover:border-white/20 transition-colors shadow-sm dark:shadow-none"
            >
                <span className={selected ? "text-zinc-900 dark:text-white font-medium truncate" : "text-zinc-400 dark:text-zinc-500 truncate"}>
                    {selected?.name || placeholder || "Select..."}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="absolute z-50 mt-1 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-lg shadow-xl overflow-hidden">
                    <div className="p-1.5">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search or add..."
                            className="w-full px-2 py-1 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 rounded text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-36 overflow-y-auto px-1 pb-1">
                        {filtered.map((o) => (
                            <button
                                key={o.id}
                                type="button"
                                onClick={() => { onChange(o.id); setOpen(false) }}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded transition-colors ${o.id === value ? "bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white font-bold" : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"}`}
                            >
                                <span className="truncate">{o.name}</span>
                                {o.id === value && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                        ))}
                        {filtered.length === 0 && !showCreate && (
                            <p className="px-2.5 py-1.5 text-xs text-zinc-400 dark:text-zinc-500">No results</p>
                        )}
                        {showCreate && (
                            <button
                                type="button"
                                onClick={async () => {
                                    const newId = await onCreate!(search.trim())
                                    if (newId) { onChange(newId); setOpen(false) }
                                }}
                                className="w-full flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 rounded transition-colors font-semibold"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Add &ldquo;{search.trim()}&rdquo;
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

/* Compact Multi-Select Dropdown (Light/Dark mode) */
function CompactMultiSelect({
    label,
    values,
    options,
    onChange,
    placeholder,
}: {
    label: string
    values: string[]
    options: { id: string; name: string }[]
    onChange: (ids: string[]) => void
    placeholder?: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState("")
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        function close(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
        }
        document.addEventListener("mousedown", close)
        return () => document.removeEventListener("mousedown", close)
    }, [])

    const filtered = options.filter((o) =>
        o.name.toLowerCase().includes(search.toLowerCase())
    )

    const toggle = (id: string) => {
        if (values.includes(id)) {
            onChange(values.filter((v) => v !== id))
        } else {
            onChange([...values, id])
        }
    }

    return (
        <div ref={ref} className="relative">
            <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">{label}</label>
                {values.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onChange([])}
                        className="text-[10px] text-red-500 dark:text-red-400 hover:underline font-semibold"
                    >
                        Clear ({values.length})
                    </button>
                )}
            </div>
            <div
                onClick={() => setOpen(!open)}
                className="w-full flex flex-wrap items-center gap-1 min-h-[36px] px-2.5 py-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 rounded-lg text-xs text-zinc-900 dark:text-white hover:border-zinc-400 dark:hover:border-white/20 transition-colors cursor-pointer shadow-sm dark:shadow-none"
            >
                {values.length === 0 && <span className="text-zinc-400 dark:text-zinc-500">{placeholder || "Select bikes..."}</span>}
                {values.map((id) => (
                    <span
                        key={id}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-zinc-200 dark:bg-white/10 rounded text-[11px] font-medium text-zinc-800 dark:text-zinc-200"
                    >
                        {options.find((o) => o.id === id)?.name}
                        <X
                            className="w-3 h-3 hover:text-red-500 cursor-pointer"
                            onClick={(e) => { e.stopPropagation(); toggle(id) }}
                        />
                    </span>
                ))}
            </div>

            {open && (
                <div className="absolute z-50 mt-1 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-lg shadow-xl overflow-hidden">
                    <div className="p-1.5">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Filter models..."
                            className="w-full px-2 py-1 text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 rounded text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            autoFocus
                        />
                    </div>
                    <div className="max-h-36 overflow-y-auto px-1 pb-1">
                        {filtered.map((o) => (
                            <button
                                key={o.id}
                                type="button"
                                onClick={() => toggle(o.id)}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded transition-colors ${values.includes(o.id) ? "bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white font-bold" : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"}`}
                            >
                                <span className="truncate">{o.name}</span>
                                {values.includes(o.id) && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                        ))}
                        {filtered.length === 0 && <p className="px-2.5 py-1.5 text-xs text-zinc-400 dark:text-zinc-500">No results</p>}
                    </div>
                </div>
            )}
        </div>
    )
}

export default function AddProductPage() {
    const router = useRouter()
    const nameRef = useRef<HTMLInputElement>(null)

    // Data lists
    const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
    const [subcategories, setSubcategories] = useState<{ id: string; name: string; category_id: string }[]>([])
    const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([])
    const [companies, setCompanies] = useState<{ id: string; name: string }[]>([])
    const [bikes, setBikes] = useState<{ id: string; name: string; company_id: string }[]>([])
    const [shopId, setShopId] = useState<string | null>(null)
    const [isAdmin, setIsAdmin] = useState(true)

    // Form fields
    const [name, setName] = useState("")
    const [partNumber, setPartNumber] = useState("")
    const [categoryId, setCategoryId] = useState("")
    const [subcategoryId, setSubcategoryId] = useState("")
    const [supplierId, setSupplierId] = useState("")
    const [sellingPrice, setSellingPrice] = useState("")
    const [costPrice, setCostPrice] = useState("")
    const [stockQuantity, setStockQuantity] = useState("")
    const [lowStockThreshold, setLowStockThreshold] = useState("5")
    const [sku, setSku] = useState("")
    const [isUniversal, setIsUniversal] = useState(false)
    const [selectedCompanyId, setSelectedCompanyId] = useState("")
    const [selectedBikeIds, setSelectedBikeIds] = useState<string[]>([])
    const [imageUrl, setImageUrl] = useState("")
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        async function init() {
            const [{ data: shops }, { data: cats }, { data: subs }, { data: supps }, { data: comps }, { data: bks }, authUserRes] = await Promise.all([
                supabase.from("shops").select("id").limit(1),
                supabase.from("categories").select("id, name").order("name"),
                supabase.from("subcategories").select("id, name, category_id").order("name"),
                supabase.from("suppliers").select("id, name").order("name"),
                supabase.from("companies").select("id, name").order("name"),
                supabase.from("bikes").select("id, model_name, company_id, year_optional").order("model_name"),
                supabase.auth.getUser(),
            ])

            if (authUserRes?.data?.user) {
                const user = authUserRes.data.user
                const metaRole = user.user_metadata?.role
                if (metaRole === "owner" || metaRole === "admin") {
                    setIsAdmin(true)
                } else if (metaRole === "staff" || metaRole === "customer") {
                    setIsAdmin(false)
                } else {
                    const { data: dbUser } = await supabase.from("users").select("role").eq("id", user.id).maybeSingle()
                    if (dbUser) {
                        setIsAdmin(dbUser.role === "owner" || dbUser.role === "admin")
                    } else {
                        setIsAdmin(true)
                    }
                }
            }

            if (shops?.[0]) setShopId(shops[0].id)
            if (cats) setCategories(cats)
            if (subs) setSubcategories(subs)
            if (supps) setSuppliers(supps)
            if (comps) setCompanies(comps)
            if (bks) {
                setBikes(bks.map((b: any) => ({
                    id: b.id,
                    name: `${b.model_name}${b.year_optional ? ` (${b.year_optional})` : ''}`,
                    company_id: b.company_id
                })))
            }
            setTimeout(() => nameRef.current?.focus(), 100)
        }
        init()
    }, [])

    const filteredSubs = subcategories.filter((s) => s.category_id === categoryId)
    const filteredBikes = bikes.filter((b) => b.company_id === selectedCompanyId)

    async function createCategory(catName: string): Promise<string | null> {
        if (!shopId) return null
        const { data, error } = await supabase.from("categories").insert({ shop_id: shopId, name: catName }).select("id").single()
        if (error || !data) { toast.error("Failed to create category"); return null }
        setCategories((prev) => [...prev, { id: data.id, name: catName }])
        toast.success(`Category "${catName}" added`)
        return data.id
    }

    async function createSubcategory(subName: string): Promise<string | null> {
        if (!shopId || !categoryId) return null
        const { data, error } = await supabase.from("subcategories").insert({ shop_id: shopId, category_id: categoryId, name: subName }).select("id").single()
        if (error || !data) { toast.error("Failed to create subcategory"); return null }
        setSubcategories((prev) => [...prev, { id: data.id, name: subName, category_id: categoryId }])
        toast.success(`Subcategory "${subName}" added`)
        return data.id
    }

    async function createSupplier(suppName: string): Promise<string | null> {
        if (!shopId) return null
        const { data, error } = await supabase.from("suppliers").insert({ shop_id: shopId, name: suppName }).select("id").single()
        if (error || !data) { toast.error("Failed to create supplier"); return null }
        setSuppliers((prev) => [...prev, { id: data.id, name: suppName }])
        toast.success(`Supplier "${suppName}" added`)
        return data.id
    }

    function generateSku(): string {
        const catName = categories.find((c) => c.id === categoryId)?.name || "PRD"
        const prefix = catName.substring(0, 3).toUpperCase()
        const num = String(Math.floor(Math.random() * 9000) + 1000)
        return `${prefix}-${num}`
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!name.trim()) { toast.error("Product name is required"); nameRef.current?.focus(); return }
        if (!sellingPrice || parseFloat(sellingPrice) <= 0) { toast.error("Selling price is required"); return }
        if (!shopId) { toast.error("Shop identifier missing"); return }

        if (!isAdmin && partNumber.trim()) {
            toast.error("Only administrators are authorized to assign Part Numbers.")
            return
        }

        setSaving(true)
        try {
            const finalSku = sku.trim() || generateSku()
            const initialQty = parseInt(stockQuantity) || 0

            const { data, error } = await supabase.from("products").insert({
                shop_id: shopId,
                name: name.trim(),
                part_number: partNumber.trim() || null,
                category_id: categoryId || null,
                subcategory_id: subcategoryId || null,
                supplier_id: supplierId || null,
                sku: finalSku,
                cost_price: parseFloat(costPrice) || 0,
                selling_price: parseFloat(sellingPrice) || 0,
                stock_quantity: initialQty,
                low_stock_threshold: parseInt(lowStockThreshold) || 5,
                is_universal: isUniversal,
                image_url: imageUrl.trim() || null,
            }).select("id").single()

            if (error || !data) {
                toast.error("Failed to save product: " + (error?.message || ""))
                return
            }

            // Save bike compatibility
            if (!isUniversal && selectedBikeIds.length > 0) {
                const inserts = selectedBikeIds.map(bikeId => ({
                    product_id: data.id,
                    bike_id: bikeId
                }))
                await supabase.from("product_bikes").insert(inserts)
            }

            // Opening stock movement
            if (initialQty > 0) {
                await supabase.from("stock_movements").insert({
                    shop_id: shopId,
                    product_id: data.id,
                    type: "initial",
                    quantity: initialQty,
                    notes: "Opening stock",
                })
            }

            toast.success(`"${name.trim()}" created successfully!`)
            router.push("/dashboard/inventory")
        } catch (err: any) {
            toast.error(err.message || "An error occurred")
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="min-h-screen bg-zinc-100/80 dark:bg-black text-zinc-900 dark:text-white p-3 sm:p-6 max-w-5xl mx-auto transition-colors">
            {/* Header Navigation */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-300 dark:border-white/10">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors shadow-sm dark:shadow-none"
                        title="Back to Inventory"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h1 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                            <Package className="w-5 h-5 text-zinc-900 dark:text-white" />
                            Add New Product
                        </h1>
                    </div>
                </div>
            </div>

            {/* Compact Structured Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
                {/* SECTION 1: Product Core Info */}
                <div className="bg-white dark:bg-zinc-900/70 border border-zinc-300 dark:border-white/10 rounded-xl p-4 space-y-3 shadow-md dark:shadow-none">
                    <h2 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white border-b border-zinc-200 dark:border-white/5 pb-2">
                        1. Product Identity
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        {/* Product Name */}
                        <div className="sm:col-span-7">
                            <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Product Name *
                            </label>
                            <input
                                ref={nameRef}
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Clutch Wire (2020 Model)"
                                className="w-full h-9 px-3 text-xs bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-white/40 font-semibold shadow-sm"
                                required
                            />
                        </div>

                        {/* Part Number (Admin Only) */}
                        <div className="sm:col-span-5">
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                                    Part Number
                                </label>
                                {!isAdmin ? (
                                    <span className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-bold">
                                        <Lock className="w-2.5 h-2.5" /> Admin Only
                                    </span>
                                ) : (
                                    <span className="text-[10px] text-zinc-900 dark:text-white font-bold">Admin Privileged</span>
                                )}
                            </div>
                            <input
                                type="text"
                                value={partNumber}
                                onChange={(e) => setPartNumber(e.target.value)}
                                disabled={!isAdmin}
                                placeholder={isAdmin ? "e.g. HERO-CW-2020" : "Admin approval required"}
                                className={`w-full h-9 px-3 text-xs rounded-lg font-mono focus:outline-none ${!isAdmin
                                    ? "bg-zinc-100 dark:bg-zinc-950/40 border border-zinc-200 dark:border-white/5 text-zinc-400 dark:text-zinc-500 cursor-not-allowed"
                                    : "bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 text-zinc-900 dark:text-white focus:border-zinc-900 dark:focus:border-white/40 font-bold"
                                    }`}
                            />
                        </div>
                    </div>
                </div>

                {/* SECTION 2: Pricing & Stock */}
                <div className="bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-white/10 rounded-xl p-4 space-y-3 shadow-sm dark:shadow-none">
                    <h2 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-white/5 pb-2">
                        2. Pricing & Stock
                    </h2>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Selling Price (₹) *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={sellingPrice}
                                onChange={(e) => setSellingPrice(e.target.value)}
                                placeholder="0.00"
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white font-bold focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Cost Price (₹)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={costPrice}
                                onChange={(e) => setCostPrice(e.target.value)}
                                placeholder="0.00"
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-800 dark:text-zinc-300 font-medium focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Stock Quantity
                            </label>
                            <input
                                type="number"
                                value={stockQuantity}
                                onChange={(e) => setStockQuantity(e.target.value)}
                                placeholder="0"
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white font-bold focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Low Stock Alert
                            </label>
                            <input
                                type="number"
                                value={lowStockThreshold}
                                onChange={(e) => setLowStockThreshold(e.target.value)}
                                placeholder="5"
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-amber-600 dark:text-amber-400 font-medium focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            />
                        </div>
                    </div>
                </div>

                {/* SECTION 3: Classification & Supplier */}
                <div className="bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-white/10 rounded-xl p-4 space-y-3 shadow-sm dark:shadow-none">
                    <h2 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-white/5 pb-2">
                        3. Classification & Supplier
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <CompactDropdown
                            label="Category"
                            value={categoryId}
                            options={categories}
                            onChange={setCategoryId}
                            onCreate={createCategory}
                            placeholder="Select Category"
                        />

                        <CompactDropdown
                            label="Subcategory"
                            value={subcategoryId}
                            options={filteredSubs}
                            onChange={setSubcategoryId}
                            onCreate={createSubcategory}
                            placeholder={categoryId ? "Select Subcategory" : "Select Category First"}
                        />

                        <CompactDropdown
                            label="Supplier"
                            value={supplierId}
                            options={suppliers}
                            onChange={setSupplierId}
                            onCreate={createSupplier}
                            placeholder="Select Supplier"
                        />
                    </div>
                </div>

                {/* SECTION 4: Bike Fitment & Image URL */}
                <div className="bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-white/10 rounded-xl p-4 space-y-3 shadow-sm dark:shadow-none">
                    <div className="flex items-center justify-between border-b border-zinc-100 dark:border-white/5 pb-2">
                        <h2 className="text-xs font-black uppercase tracking-wider text-zinc-900 dark:text-white">
                            4. Bike Model Compatibility
                        </h2>
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isUniversal}
                                onChange={(e) => setIsUniversal(e.target.checked)}
                                className="w-3.5 h-3.5 accent-zinc-900 dark:accent-white rounded"
                            />
                            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Fits All Bikes (Universal)</span>
                        </label>
                    </div>

                    {!isUniversal && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <CompactDropdown
                                label="Brand / Company"
                                value={selectedCompanyId}
                                options={companies}
                                onChange={setSelectedCompanyId}
                                placeholder="e.g. Hero, Honda, Bajaj"
                            />

                            <CompactMultiSelect
                                label="Select Compatible Bike Models"
                                values={selectedBikeIds}
                                options={filteredBikes}
                                onChange={setSelectedBikeIds}
                                placeholder={selectedCompanyId ? "Select bikes..." : "Select Brand First"}
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                SKU / Code (Optional)
                            </label>
                            <input
                                type="text"
                                value={sku}
                                onChange={(e) => setSku(e.target.value)}
                                placeholder="Auto-generated if left blank"
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white font-mono placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-1">
                                Image URL (Optional)
                            </label>
                            <input
                                type="text"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                                placeholder="https://..."
                                className="w-full h-9 px-3 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-white/10 rounded-lg text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-white/40"
                            />
                        </div>
                    </div>
                </div>

                {/* Form Footer Action */}
                <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => router.push("/dashboard/inventory")}
                        className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                    >
                        Cancel
                    </button>
                    <Button
                        type="submit"
                        disabled={saving}
                        className="bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-900 font-bold text-xs h-9 px-6 rounded-lg flex items-center gap-2 shadow-md dark:shadow-none"
                    >
                        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Save Product to Inventory
                    </Button>
                </div>
            </form>
        </div>
    )
}
