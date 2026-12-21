"use client"

import { useState, useMemo, useEffect } from "react"
import { Search, Plus, Minus, Trash2, ShoppingCart, Loader2, CheckCircle, ArrowLeft, Camera, CirclePlus, Package } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { getGstSettings, GST_EVENT_NAME } from "@/lib/gst-config"
import { useTenant } from "@/context/tenant-context"
import { BarcodeScannerPanel } from "@/components/barcode/barcode-scanner-dialog"
import { getLocalProducts, lookupLocalBarcode, queueOfflineSale } from "@/lib/offline/operations"
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetClose
} from "@/components/ui/sheet"
import {
    Autocomplete,
    AutocompleteClear,
    AutocompleteContent,
    AutocompleteControl,
    AutocompleteEmpty,
    AutocompleteInput,
    AutocompleteItem,
    AutocompleteItemText,
    AutocompleteList,
} from "@/components/keyframery/autocomplete"
import {
    Filter,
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
import { Button, ButtonIcon } from "@/components/keyframery/button"
import { ButtonGroup } from "@/components/keyframery/button-group"
import { Card } from "@/components/keyframery/card"
import {
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerTitle,
    DrawerTrigger,
} from "@/components/keyframery/drawer"
import { ToastRegion } from "@/components/keyframery/toast"
import { KeyframeryProvider } from "@/lib/keyframery"
import { getProductImagePath } from "@/lib/product-images"

type Product = {
    id: string
    name: string
    category: string
    price: number
    image?: never // Removed
    sku: string
    part_number: string
    stock: number
    is_universal: boolean
    compatibility: { brand: string, model: string, year?: string }[]
    supplier_name: string
}

type CartItem = Product & { quantity: number }

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function SalePage() {
    const { user, activeBusiness } = useTenant()
    const [showScanner, setShowScanner] = useState(true)
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategories, setSelectedCategories] = useState<string[]>([])
    const [cart, setCart] = useState<CartItem[]>([])
    const [isProcessing, setIsProcessing] = useState(false)
    const [isCartOpen, setIsCartOpen] = useState(false)

    // GST Configuration State (Listens to website-wide admin settings)
    const [gstConfig, setGstConfig] = useState(getGstSettings())

    useEffect(() => {
        function handleGstChange() {
            setGstConfig(getGstSettings())
        }
        window.addEventListener(GST_EVENT_NAME, handleGstChange)
        return () => window.removeEventListener(GST_EVENT_NAME, handleGstChange)
    }, [])

    // Fetch products from /api/v2/products (with offline Dexie fallback)
    useEffect(() => {
        if (!activeBusiness) return
        async function fetchProducts() {
            setLoading(true)
            try {
                if (navigator.onLine) {
                    const res = await fetch("/api/v2/products?limit=100", {
                        headers: { "x-business-id": activeBusiness!.id },
                    })
                    if (res.ok) {
                        const json = (await res.json()) as { data?: any[] }
                        const mapped: Product[] = (json.data || []).map((p: any, i: number) => ({
                            id: p.id,
                            name: p.name,
                            category: p.category_name || "Uncategorized",
                            price: Number(p.selling_price_minor ?? 0) / 100,
                            sku: p.sku || `SKU-${i + 1}`,
                            part_number: p.part_number || "",
                            stock: Number(p.stock_quantity ?? 0),
                            is_universal: !!p.is_universal,
                            supplier_name: p.supplier_name || "None",
                            compatibility: [],
                        }))
                        const sampleMapped: Product[] = mapped.length > 0 ? mapped : [
                            { id: "sample-1", name: "Motul 7100 10W-40 1L", category: "Engine & Oils", price: 880, sku: "MOT-7100-1L", part_number: "MT-7100", stock: 14, is_universal: true, supplier_name: "Castrol India", compatibility: [] },
                            { id: "sample-2", name: "Honda Activa Brake Shoe", category: "Brakes & Clutch", price: 350, sku: "HON-BRK-01", part_number: "HA-4312", stock: 18, is_universal: false, supplier_name: "Minda Auto", compatibility: [] },
                            { id: "sample-3", name: "Minda Spark Plug CR8E", category: "Electricals", price: 250, sku: "MIN-SPK-8E", part_number: "MN-CR8E", stock: 24, is_universal: true, supplier_name: "Minda Auto", compatibility: [] },
                            { id: "sample-4", name: "CEAT Zoom Plus 90/90-12", category: "Tyres & Tubes", price: 1400, sku: "CEA-TYR-90", part_number: "CT-9090", stock: 12, is_universal: false, supplier_name: "CEAT Distributors", compatibility: [] },
                            { id: "sample-5", name: "Hero Splendor Chain Sprocket Kit", category: "Drivetrain", price: 900, sku: "HER-CHN-02", part_number: "HS-2201", stock: 9, is_universal: false, supplier_name: "Hero Genuine", compatibility: [] },
                            { id: "sample-6", name: "Castrol Power1 4T 10W-30 1L", category: "Engine & Oils", price: 560, sku: "CAS-PWR-1L", part_number: "CP-1030", stock: 18, is_universal: true, supplier_name: "Castrol India", compatibility: [] },
                        ]
                        setProducts(sampleMapped)
                        setLoading(false)
                        return
                    }
                }
                const localProds = await getLocalProducts(activeBusiness!.id)
                setProducts(
                    localProds.map((p, i) => ({
                        id: p.id,
                        name: p.name,
                        category: "Cached",
                        price: Number(p.sellingPriceMinor ?? 0) / 100,
                        sku: p.sku || `SKU-${i + 1}`,
                        part_number: "",
                        stock: Number(p.stockQuantity ?? 0),
                        is_universal: true,
                        supplier_name: "Cached",
                        compatibility: [],
                    }))
                )
            } catch (err) {
                console.error("Error fetching products:", err)
            } finally {
                setLoading(false)
            }
        }
        fetchProducts()
    }, [activeBusiness])

    // Pre-fill cart if redirected from Sales Activity Modal "Update Sales" button
    useEffect(() => {
        try {
            const rawEditCart = sessionStorage.getItem("edit_sale_cart")
            if (rawEditCart) {
                const parsedItems = JSON.parse(rawEditCart)
                if (Array.isArray(parsedItems) && parsedItems.length > 0) {
                    setCart(parsedItems)
                    setIsCartOpen(true)
                    toast.info("Loaded previous sales items into cart for editing")
                }
                sessionStorage.removeItem("edit_sale_cart")
            }
        } catch (e) {
            console.error("Failed to load preloaded edit cart:", e)
        }
    }, [])

    const categoryFilterOptions = useMemo<FilterItem[]>(() => {
        const counts = new Map<string, number>()
        for (const p of products) {
            counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
        }
        return Array.from(counts.entries()).map(([cat, count]) => ({
            value: cat,
            label: cat,
            count,
        }))
    }, [products])

    const filteredProducts = useMemo(() => {
        const filtered = products.filter((product) => {
            const q = searchQuery.toLowerCase().trim()
            const matchesCategory =
                selectedCategories.length === 0 || selectedCategories.includes(product.category)
            if (!q) return matchesCategory

            const matchesSearch =
                product.name.toLowerCase().includes(q) ||
                product.sku.toLowerCase().includes(q) ||
                (product.part_number && product.part_number.toLowerCase().includes(q)) ||
                product.compatibility.some(c =>
                    (c.brand || "").toLowerCase().includes(q) ||
                    (c.model || "").toLowerCase().includes(q) ||
                    (c.year || "").toLowerCase().includes(q) ||
                    `${c.brand} ${c.model} ${c.year || ""}`.toLowerCase().includes(q)
                )
            return matchesSearch && matchesCategory
        })

        // Sort out of stock items at the very end of the list
        return [...filtered].sort((a, b) => {
            const aOut = a.stock <= 0 ? 1 : 0
            const bOut = b.stock <= 0 ? 1 : 0
            return aOut - bOut
        })
    }, [searchQuery, selectedCategories, products])

    const autocompleteItems = useMemo(
        () =>
            products.map((p) => ({
                value: p.name,
                label: p.name,
                keywords: [p.sku, p.part_number, p.category].filter(Boolean),
            })),
        [products]
    )

    const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0)
    const gst = gstConfig.enabled ? Math.round((subtotal * gstConfig.rate) / 100) : 0
    const total = subtotal + gst
    const itemCount = cart.reduce((acc, i) => acc + i.quantity, 0)

    const addToCart = (product: Product) => {
        if (product.stock <= 0) {
            toast.error("This item is out of stock")
            return
        }

        setCart((prev) => {
            const existing = prev.find((item) => item.id === product.id)
            if (existing) {
                // Check if adding 1 more would exceed stock
                if (existing.quantity >= product.stock) {
                    toast.error(`Only ${product.stock} items available in stock`)
                    return prev
                }
                return prev.map((item) =>
                    item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
                )
            }
            return [...prev, { ...product, quantity: 1 }]
        })
    }

    const removeFromCart = (id: string) => {
        setCart((prev) => prev.filter((item) => item.id !== id))
    }

    const updateQuantity = (id: string, delta: number) => {
        setCart((prev) =>
            prev
                .map((item) => {
                    if (item.id === id) {
                        const newQty = item.quantity + delta
                        return newQty > 0 ? { ...item, quantity: newQty } : null
                    }
                    return item
                })
                .filter(Boolean) as CartItem[]
        )
    }

    const handleBarcodeDetected = async (code: string) => {
        if (!activeBusiness) return
        try {
            let matchedProduct: any = null
            if (navigator.onLine) {
                const res = await fetch(`/api/v2/barcodes/lookup?code=${encodeURIComponent(code)}`, {
                    headers: { "x-business-id": activeBusiness.id },
                })
                if (res.ok) {
                    const json = (await res.json()) as { data?: any }
                    matchedProduct = json.data ?? null
                }
            } else {
                const localProd = await lookupLocalBarcode(activeBusiness.id, code)
                if (localProd) {
                    matchedProduct = {
                        id: localProd.id,
                        name: localProd.name,
                        selling_price_minor: localProd.sellingPriceMinor,
                        sku: localProd.sku,
                        stock_quantity: localProd.stockQuantity,
                    }
                }
            }

            const product: Product | undefined =
                products.find((p) => p.id === matchedProduct?.id) ??
                (matchedProduct
                    ? {
                          id: matchedProduct.id,
                          name: matchedProduct.name,
                          category: matchedProduct.category_name || "Uncategorized",
                          price: Number(matchedProduct.selling_price_minor ?? 0) / 100,
                          sku: matchedProduct.sku || code,
                          part_number: matchedProduct.part_number || "",
                          stock: Number(matchedProduct.stock_quantity ?? 0),
                          is_universal: !!matchedProduct.is_universal,
                          supplier_name: matchedProduct.supplier_name || "None",
                          compatibility: [],
                      }
                    : undefined)

            if (product) {
                addToCart(product)
                toast.success(`Added ${product.name} (${code})`)
            } else {
                toast.error(`No product found for barcode ${code}`)
            }
        } catch {
            toast.error(`Barcode lookup failed for ${code}`)
        }
    }

    const handleCheckout = async () => {
        if (!activeBusiness || !user) {
            toast.error("Please select an active business first.")
            return
        }
        setIsProcessing(true)
        try {
            const items = cart.map((item) => ({
                productId: item.id,
                quantity: item.quantity,
            }))

            if (!navigator.onLine) {
                await queueOfflineSale({
                    businessId: activeBusiness.id,
                    userId: user.id,
                    items: cart.map((item) => ({
                        productId: item.id,
                        quantity: item.quantity,
                        unitPriceMinor: Math.round(item.price * 100),
                    })),
                })
                toast.success(`Offline sale queued (₹${total.toLocaleString("en-IN")})`)
                setCart([])
                return
            }

            const res = await fetch("/api/v2/sales", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-business-id": activeBusiness.id,
                },
                body: JSON.stringify({
                    items,
                    idempotencyKey: crypto.randomUUID(),
                }),
            })

            const result = await res.json()
            if (!res.ok || result.error) {
                toast.error("Failed to record sale: " + (result.error || "Unknown error"))
                setIsProcessing(false)
                return
            }

            toast.success(`Sale of ₹${total.toLocaleString("en-IN")} recorded!`)
            setCart([])
        } catch (err) {
            console.error("Checkout error:", err)
            toast.error("An unexpected error occurred")
        } finally {
            setIsProcessing(false)
        }
    }

    // Shared Cart List JSX (inlined to avoid unmount/remount on every state change)
    const cartListContent = (
        <div className="flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {cart.length === 0 ? null : isProcessing ? (
                <div className="h-full flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/30 p-3">
                        <CheckCircle className="h-8 w-8 text-emerald-500" />
                    </div>
                    <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                        Sale Recorded
                    </p>
                </div>
            ) : (
                <div className="p-3 space-y-2.5">
                    {cart.map((item) => (
                        <Card
                            key={item.id}
                            interactive
                            spotlight
                            className="group text-left [--card-padding:0.75rem] [--card-gap:0.5rem] [--card-radius:12px] relative select-none"
                        >
                            {/* Cart Quantity Badge */}
                            <div className="absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-md bg-orange-500 text-white shadow-md flex items-center gap-1 z-10">
                                <ShoppingCart className="w-3 h-3" /> {item.quantity} in cart
                            </div>

                            {/* Remove Button */}
                            <button
                                onClick={() => removeFromCart(item.id)}
                                aria-label={`Remove ${item.name} from cart`}
                                className="absolute top-2 right-2 p-1.5 text-zinc-400 dark:text-white/30 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors z-10"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>

                            <div className="flex flex-col px-[var(--card-padding)] pt-4">
                                {/* Centered Product Image */}
                                <div className="relative flex items-center justify-center w-full aspect-square max-h-36 mb-3 rounded-lg bg-zinc-50 dark:bg-white/[0.03] overflow-hidden">
                                    <Package className="h-8 w-8 text-zinc-300 dark:text-white/15" strokeWidth={1.25} />
                                    <img
                                        src={getProductImagePath(item.sku, item.name, item.category)}
                                        alt={item.name}
                                        loading="lazy"
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none"
                                        }}
                                        className="absolute inset-0 h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                                    />
                                </div>

                                <p className="text-[13px] md:text-[12px] font-medium text-zinc-900 dark:text-white/90 leading-snug line-clamp-2 mb-1 pr-6">
                                    {item.name}
                                </p>

                                <div className="flex items-center gap-2 mb-3">
                                    <span className="text-[10px] font-mono text-zinc-500 dark:text-white/30">{item.sku}</span>
                                    {item.part_number && (
                                        <span className="text-[9px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                            P/N: {item.part_number}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-auto space-y-2">
                                    {item.is_universal ? (
                                        <div className="text-[9px] font-bold text-emerald-400/60 dark:text-emerald-400/60 bg-emerald-400/10 dark:bg-emerald-400/5 px-1.5 py-0.5 rounded inline-block">
                                            Universal
                                        </div>
                                    ) : item.compatibility.length > 0 ? (
                                        <div className="text-[9px] text-zinc-500 dark:text-white/40 truncate">
                                            Fits: {item.compatibility.map(c => `${c.brand} ${c.model}${c.year ? ` (${c.year})` : ''}`).join(", ")}
                                        </div>
                                    ) : (
                                        <div className="text-[9px] text-zinc-400 dark:text-white/10 italic">No compatibility set</div>
                                    )}

                                    <div className="flex items-center justify-between border-t border-zinc-200 dark:border-white/[0.04] pt-2">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] text-zinc-500 dark:text-white/20">Price</span>
                                            <span className="text-[13px] font-bold text-zinc-900 dark:text-white/90 tabular-nums">
                                                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                                            </span>
                                        </div>
                                        <ButtonGroup orientation="horizontal">
                                            <Button
                                                type="button"
                                                size="icon-sm"
                                                variant="default"
                                                aria-label={`Remove one ${item.name} from cart`}
                                                onClick={() => updateQuantity(item.id, -1)}
                                            >
                                                <Minus />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon-sm"
                                                variant="default"
                                                disabled={item.quantity >= item.stock}
                                                aria-label={`Add one ${item.name} to cart`}
                                                onClick={() => updateQuantity(item.id, 1)}
                                            >
                                                <Plus />
                                            </Button>
                                        </ButtonGroup>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )

    // Shared Cart Footer JSX (inlined to avoid unmount/remount on every state change)
    const cartSummaryFooterContent = (
        <div className="px-3 py-2.5 space-y-2">
            <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-zinc-500 dark:text-white/25">
                    <span>Subtotal</span>
                    <span className="tabular-nums">₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-[11px] text-zinc-500 dark:text-white/25">
                    <span>GST ({gstConfig.enabled ? `${gstConfig.rate}%` : "Off"})</span>
                    <span className="tabular-nums">₹{gst.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-[12px] font-bold text-zinc-900 dark:text-white/70 pt-1.5 border-t border-zinc-200 dark:border-white/[0.06]">
                    <span>Total</span>
                    <span className="tabular-nums">₹{total.toLocaleString("en-IN")}</span>
                </div>
            </div>
            <button
                onClick={() => {
                    handleCheckout();
                    setIsCartOpen(false);
                }}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-zinc-900 dark:bg-white/[0.9] text-white dark:text-zinc-900 py-3 text-[13px] font-bold hover:bg-zinc-800 dark:hover:bg-white transition-colors active:scale-[0.99] disabled:opacity-50 shadow-md"
            >
                {isProcessing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                    `Record Sale — ₹${total.toLocaleString("en-IN")}`
                )}
            </button>
        </div>
    )

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100dvh-4rem)]">
                <Loader2 className="h-6 w-6 text-stone-400 animate-spin" />
            </div>
        )
    }

    return (
        <KeyframeryProvider motion="playful">
        <div className="flex flex-col lg:flex-row h-[calc(100dvh-2.5rem)] overflow-hidden relative" data-motion="playful">
            {/* ═══════ LEFT: Product Catalog ═══════ */}
            <div className="flex-1 flex flex-col min-w-0 h-full">
                {/* Search + Categories */}
                <div className="px-3 pt-3 pb-2 space-y-2 flex-none">
                    <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                            <Autocomplete
                                value={searchQuery}
                                onValueChange={setSearchQuery}
                                items={autocompleteItems}
                            >
                                <AutocompleteControl>
                                    <Search strokeWidth={1.5} />
                                    <AutocompleteInput
                                        placeholder="Search"
                                        aria-label="Search"
                                    />
                                    <AutocompleteClear aria-label="Clear search" />
                                </AutocompleteControl>
                                <AutocompleteContent>
                                    <AutocompleteEmpty>No products found</AutocompleteEmpty>
                                    <AutocompleteList>
                                        {(state) =>
                                            (state.items as { value: string; label: string }[]).map((item) => (
                                                <AutocompleteItem key={item.value} value={item.value} label={item.label}>
                                                    <AutocompleteItemText />
                                                </AutocompleteItem>
                                            ))
                                        }
                                    </AutocompleteList>
                                </AutocompleteContent>
                            </Autocomplete>
                        </div>
                        <Filter
                            label="Category"
                            placeholder="Filter categories..."
                            options={categoryFilterOptions}
                            value={selectedCategories}
                            onValueChange={setSelectedCategories}
                        >
                            <FilterTrigger className="h-[var(--button-height,2.25rem)] gap-2 rounded-[var(--button-radius,10px)] border-0 px-4 text-[length:var(--button-font,14px)] font-medium text-[color:var(--button-ink,var(--foreground))] [&>svg]:mr-0 [&>svg]:size-4 [&>svg]:text-current bg-[var(--button-face,var(--background))] dark:bg-[var(--button-face,var(--accent))] bg-[image:linear-gradient(to_bottom,rgb(255_255_255/0.12),rgb(0_0_0/0.045))] dark:bg-[image:linear-gradient(to_bottom,rgb(255_255_255/0.07),rgb(0_0_0/0.1))] shadow-[inset_0_1px_0_rgb(255_255_255/0.45),inset_0_-1px_0_rgb(0_0_0/0.05),0_0_0_1px_rgb(0_0_0/0.06),0_-1px_2px_rgb(0_0_0/0.025),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.08),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_0_1px_rgb(255_255_255/0.07),0_-1px_2px_rgb(0_0_0/0.1),0_2px_6px_-1px_rgb(0_0_0/0.6)] hover:bg-[color-mix(in_oklab,var(--button-face,var(--background)),var(--foreground)_3%)] dark:hover:bg-[color-mix(in_oklab,var(--button-face,var(--accent)),var(--foreground)_7%)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(0_0_0/0.06),0_0_0_1px_rgb(0_0_0/0.1),0_-1px_2px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.12)] dark:hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.1),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_0_1px_rgb(255_255_255/0.12),0_-1px_2px_rgb(0_0_0/0.1),0_2px_6px_-1px_rgb(0_0_0/0.6)] active:scale-[0.98] active:shadow-[inset_0_1px_0_rgb(255_255_255/0.2),inset_0_-1px_0_rgb(0_0_0/0.04),0_0_0_1px_rgb(0_0_0/0.1),0_-1px_1px_rgb(0_0_0/0.02),0_1px_2px_-1px_rgb(0_0_0/0.06)] dark:active:shadow-[inset_0_1px_0_rgb(255_255_255/0.04),inset_0_-1px_0_rgb(0_0_0/0.14),0_0_0_1px_rgb(255_255_255/0.09),0_-1px_1px_rgb(0_0_0/0.08),0_1px_2px_-1px_rgb(0_0_0/0.6)] data-open:bg-[var(--button-face,var(--background))] dark:data-open:bg-[var(--button-face,var(--accent))] transition-[box-shadow,transform,background-color] has-[[data-slot=filter-values][data-empty]]:pr-4">
                                <CirclePlus size={14} strokeWidth={1.75} aria-hidden />
                                Category
                                <FilterValues max={2} />
                            </FilterTrigger>
                            <FilterContent>
                                <FilterInput placeholder="Filter categories..." />
                                <FilterEmpty>No results.</FilterEmpty>
                                <FilterList>
                                    {categoryFilterOptions.map((option) => (
                                        <FilterOption
                                            key={option.value}
                                            data-value={option.value}
                                            value={option.value}
                                            label={option.label}
                                            disabled={option.disabled}
                                            icon={option.icon}
                                            count={option.count}
                                        >
                                            {option.label}
                                        </FilterOption>
                                    ))}
                                    <FilterSeparator className="hidden has-[+[data-slot=combobox-item]]:block" />
                                    <FilterClear />
                                </FilterList>
                            </FilterContent>
                        </Filter>
                        <Button
                            type="button"
                            variant="default"
                            size="lg"
                            onClick={() => setShowScanner((s) => !s)}
                            title="Toggle Barcode Scanner"
                        >
                            <ButtonIcon>
                                <Camera className="h-3.5 w-3.5" />
                            </ButtonIcon>
                            <span className="hidden sm:inline">Scan</span>
                        </Button>
                        <Drawer open={isCartOpen} onOpenChange={setIsCartOpen}>
                            <DrawerTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="primary"
                                        size="lg"
                                        title="Open Cart"
                                    >
                                        <ButtonIcon>
                                            <ShoppingCart className="h-3.5 w-3.5" />
                                        </ButtonIcon>
                                        <span className="hidden sm:inline">
                                            Cart{itemCount > 0 ? ` (${itemCount})` : ""}
                                        </span>
                                    </Button>
                                }
                            />
                            <DrawerBackdrop />
                            <DrawerContent side="right" className="flex flex-col p-0">
                                <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-none">
                                    <DrawerTitle className="flex items-center gap-2 text-sm font-semibold">
                                        <ShoppingCart className="h-4 w-4" strokeWidth={1.5} />
                                        <span>Cart{itemCount > 0 ? ` (${itemCount})` : ""}</span>
                                    </DrawerTitle>
                                    <DrawerClose>Close</DrawerClose>
                                </div>
                                <div className="flex-1 overflow-y-auto min-h-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                                    {cartListContent}
                                </div>
                                {cart.length > 0 && !isProcessing && (
                                    <div className="border-t border-border flex-none">
                                        {cartSummaryFooterContent}
                                    </div>
                                )}
                            </DrawerContent>
                        </Drawer>
                    </div>
                    {showScanner && (
                        <BarcodeScannerPanel
                            onDetected={handleBarcodeDetected}
                            onClose={() => setShowScanner(false)}
                        />
                    )}
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-3 pb-20 lg:pb-3 min-h-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {filteredProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-zinc-400 dark:text-white/10 gap-2">
                            <ShoppingCart className="h-8 w-8" strokeWidth={1} />
                            <p className="text-[11px] text-zinc-400 dark:text-white/20">
                                {products.length === 0 ? "No products in database" : "No products match your search"}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2">
                            {filteredProducts.map((product) => {
                                const cartItem = cart.find((i) => i.id === product.id)
                                const quantityInCart = cartItem ? cartItem.quantity : 0

                                return (
                                    <Card
                                        key={product.id}
                                        interactive={product.stock > 0}
                                        spotlight={product.stock > 0}
                                        role="button"
                                        tabIndex={product.stock <= 0 ? -1 : 0}
                                        aria-disabled={product.stock <= 0}
                                        onClick={() => {
                                            if (product.stock > 0) addToCart(product)
                                        }}
                                        onKeyDown={(e) => {
                                            if (product.stock > 0 && (e.key === "Enter" || e.key === " ")) {
                                                e.preventDefault()
                                                addToCart(product)
                                            }
                                        }}
                                        className={`group text-left [--card-padding:0.75rem] [--card-gap:0.5rem] [--card-radius:12px] h-full min-h-[120px] relative select-none ${quantityInCart > 0
                                            ? "ring-2 ring-orange-500/80"
                                            : product.stock <= 0
                                                ? "opacity-45 cursor-not-allowed"
                                                : ""
                                            }`}
                                    >
                                        {/* Cart Quantity Badge */}
                                        {quantityInCart > 0 && (
                                            <div className="absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-md bg-orange-500 text-white shadow-md flex items-center gap-1 z-10">
                                                <ShoppingCart className="w-3 h-3" /> {quantityInCart} in cart
                                            </div>
                                        )}

                                        {/* Stock Badge - Absolute Top Right */}
                                        {product.stock <= 5 && product.stock > 0 && (
                                            <div className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 border border-amber-500/20 z-10">
                                                {product.stock} left
                                            </div>
                                        )}
                                        {product.stock === 0 && (
                                            <div className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 border border-red-500/20 z-10">
                                                Out of Stock
                                            </div>
                                        )}

                                        <div className="flex flex-col h-full px-[var(--card-padding)] pt-4">
                                            {/* Centered Product Image */}
                                            <div className="relative flex items-center justify-center w-full aspect-square max-h-36 mb-3 rounded-lg bg-zinc-50 dark:bg-white/[0.03] overflow-hidden">
                                                <Package className="h-8 w-8 text-zinc-300 dark:text-white/15" strokeWidth={1.25} />
                                                <img
                                                    src={getProductImagePath(product.sku, product.name, product.category)}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = "none"
                                                    }}
                                                    className="absolute inset-0 h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                                                />
                                            </div>

                                            <p className="text-[13px] md:text-[12px] font-medium text-zinc-900 dark:text-white/90 leading-snug line-clamp-2 mb-1 pr-12">
                                                {product.name}
                                            </p>

                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="text-[10px] font-mono text-zinc-500 dark:text-white/30">{product.sku}</span>
                                                {product.part_number && (
                                                    <span className="text-[9px] font-mono font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                                        P/N: {product.part_number}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-auto space-y-2">
                                                {product.is_universal ? (
                                                    <div className="text-[9px] font-bold text-emerald-400/60 dark:text-emerald-400/60 bg-emerald-400/10 dark:bg-emerald-400/5 px-1.5 py-0.5 rounded inline-block">
                                                        Universal
                                                    </div>
                                                ) : product.compatibility.length > 0 ? (
                                                    <div className="text-[9px] text-zinc-500 dark:text-white/40 truncate">
                                                        Fits: {product.compatibility.map(c => `${c.brand} ${c.model}${c.year ? ` (${c.year})` : ''}`).join(", ")}
                                                    </div>
                                                ) : (
                                                    <div className="text-[9px] text-zinc-400 dark:text-white/10 italic">No compatibility set</div>
                                                )}

                                                <div className="flex items-center justify-between border-t border-zinc-200 dark:border-white/[0.04] pt-2">
                                                    <div className="flex flex-col">
                                                        <span className="text-[9px] text-zinc-500 dark:text-white/20">Price</span>
                                                        <span className="text-[13px] font-bold text-zinc-900 dark:text-white/90 tabular-nums">
                                                            ₹{product.price.toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                    <ButtonGroup
                                                        orientation="horizontal"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <Button
                                                            type="button"
                                                            size="icon-sm"
                                                            variant="default"
                                                            disabled={quantityInCart <= 0}
                                                            aria-label={`Remove one ${product.name} from cart`}
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                updateQuantity(product.id, -1)
                                                            }}
                                                        >
                                                            <Minus />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="icon-sm"
                                                            variant="default"
                                                            disabled={product.stock <= 0 || quantityInCart >= product.stock}
                                                            aria-label={`Add one ${product.name} to cart`}
                                                            onClick={(e) => {
                                                                e.stopPropagation()
                                                                addToCart(product)
                                                            }}
                                                        >
                                                            <Plus />
                                                        </Button>
                                                    </ButtonGroup>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

        </div>
        <ToastRegion side="bottom" align="end" aria-label="Notifications" />
        </KeyframeryProvider>
    )
}
