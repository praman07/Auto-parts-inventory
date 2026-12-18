"use client"

import { useState, useMemo, useEffect } from "react"
import { Search, Plus, Minus, Trash2, ShoppingCart, X, Loader2, CheckCircle, ArrowLeft, Camera } from "lucide-react"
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
    const [showScanner, setShowScanner] = useState(false)
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [activeCategory, setActiveCategory] = useState("All")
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

    const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))]

    const filteredProducts = useMemo(() => {
        const filtered = products.filter((product) => {
            const q = searchQuery.toLowerCase().trim()
            if (!q) return activeCategory === "All" || product.category === activeCategory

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
            const matchesCategory = activeCategory === "All" || product.category === activeCategory
            return matchesSearch && matchesCategory
        })

        // Sort out of stock items at the very end of the list
        return [...filtered].sort((a, b) => {
            const aOut = a.stock <= 0 ? 1 : 0
            const bOut = b.stock <= 0 ? 1 : 0
            return aOut - bOut
        })
    }, [searchQuery, activeCategory, products])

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

    // Shared Cart List Component
    const CartList = () => (
        <div className="flex-1 overflow-y-auto">
            {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-zinc-400 dark:text-white/10 gap-2">
                    <ShoppingCart className="h-8 w-8" strokeWidth={1} />
                    <p className="text-[11px] text-zinc-500 dark:text-white/20">Tap a product to add</p>
                </div>
            ) : isProcessing ? (
                <div className="h-full flex flex-col items-center justify-center gap-3">
                    <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/30 p-3">
                        <CheckCircle className="h-8 w-8 text-emerald-500" />
                    </div>
                    <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                        Sale Recorded
                    </p>
                </div>
            ) : (
                <div className="p-2 space-y-1">
                    {cart.map((item, index) => (
                        <div
                            key={`${item.id}-${index}`}
                            className="flex items-center gap-2 p-2 rounded-lg border border-zinc-200 dark:border-white/[0.05] bg-white dark:bg-white/[0.03] group shadow-sm dark:shadow-none"
                        >
                            {/* Info */}
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-medium text-zinc-900 dark:text-white/80 leading-tight truncate mb-0.5">
                                    {item.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-1 text-[9px] text-zinc-500 dark:text-white/40 mb-0.5">
                                    {item.part_number && (
                                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">P/N: {item.part_number}</span>
                                    )}
                                    {item.compatibility.length > 0 && (
                                        <span className="truncate text-zinc-400 dark:text-white/30">
                                            ({item.compatibility.map(c => `${c.brand} ${c.model}${c.year ? ` ${c.year}` : ''}`).join(", ")})
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-0.5">
                                    <span className="font-bold text-orange-600 dark:text-orange-400 bg-orange-500/10 dark:bg-orange-500/20 px-1.5 py-0.5 rounded text-[10px]">
                                        Qty: {item.quantity} {item.quantity === 1 ? "pc" : "pcs"}
                                    </span>
                                    <span className="text-zinc-500 dark:text-white/40 tabular-nums">
                                        (₹{item.price.toLocaleString("en-IN")} each)
                                    </span>
                                </div>
                            </div>

                            {/* Link Total for item */}
                            <div className="text-[11px] font-bold text-zinc-700 dark:text-white/60 tabular-nums w-14 text-right">
                                ₹{(item.price * item.quantity).toLocaleString()}
                            </div>

                            {/* Qty Controls */}
                            <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => updateQuantity(item.id, -1)}
                                    className="p-1 rounded bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white transition-colors"
                                >
                                    <Minus className="h-3 w-3" />
                                </button>
                                <button
                                    onClick={() => updateQuantity(item.id, 1)}
                                    className="p-1 rounded bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white transition-colors"
                                >
                                    <Plus className="h-3 w-3" />
                                </button>
                            </div>

                            {/* Remove */}
                            <button
                                onClick={() => removeFromCart(item.id)}
                                className="p-1.5 text-zinc-400 dark:text-white/10 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded transition-colors"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )

    // Shared Cart Footer Component
    const CartSummaryFooter = () => (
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
        <div className="flex flex-col lg:flex-row h-[calc(100dvh-4rem)] overflow-hidden relative">
            {/* ═══════ LEFT: Product Catalog ═══════ */}
            <div className="flex-1 flex flex-col min-w-0 h-full">
                {/* Search + Categories */}
                <div className="px-3 pt-3 pb-2 space-y-2 border-b border-zinc-200 dark:border-white/[0.06] flex-none">
                    <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400 dark:text-white/25" strokeWidth={1.5} />
                            <input
                                type="text"
                                placeholder="Search by name or SKU..."
                                className="w-full pl-8 pr-4 py-2 md:py-1.5 text-sm md:text-[12px] bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.06] rounded-lg text-zinc-900 dark:text-white/80 placeholder:text-zinc-400 dark:placeholder:text-zinc-400 dark:text-white/20 focus:outline-none focus:ring-1 focus:ring-zinc-300 dark:focus:ring-white/10 transition-colors shadow-sm dark:shadow-none"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-white/25 hover:text-zinc-900 dark:hover:text-white/50 transition-colors"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowScanner((s) => !s)}
                            className="h-9 md:h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-white/[0.08]"
                            title="Toggle Barcode Scanner"
                        >
                            <Camera className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Scan</span>
                        </button>
                    </div>
                    {showScanner && (
                        <BarcodeScannerPanel
                            onDetected={handleBarcodeDetected}
                            onClose={() => setShowScanner(false)}
                        />
                    )}
                    <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-hide">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                className={`px-2.5 py-1.5 md:py-1 rounded-md text-xs md:text-[10px] font-medium whitespace-nowrap transition-colors ${activeCategory === cat
                                    ? "bg-zinc-900 dark:bg-white/[0.1] text-white dark:text-white/80"
                                    : "text-zinc-500 dark:text-white/25 hover:text-zinc-900 dark:hover:text-white/40 hover:bg-zinc-100 dark:hover:bg-white/[0.04]"
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Product Grid */}
                <div className="flex-1 overflow-y-auto p-3 pb-36 lg:pb-3 min-h-0">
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
                                    <button
                                        key={product.id}
                                        onClick={() => addToCart(product)}
                                        disabled={product.stock <= 0}
                                        className={`group text-left rounded-lg border transition-all flex flex-col p-3 h-auto min-h-[100px] relative ${quantityInCart > 0
                                                ? "border-orange-500/80 dark:border-orange-500/80 bg-orange-500/[0.03] ring-1 ring-orange-500/30"
                                                : product.stock <= 0
                                                    ? "bg-zinc-100/50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.02] opacity-40 cursor-not-allowed"
                                                    : "bg-white dark:bg-white/[0.03] border-zinc-200 dark:border-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.06] hover:border-zinc-300 dark:hover:border-white/[0.1] active:scale-[0.98] shadow-sm dark:shadow-none"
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
                                            <div className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 border border-amber-500/20">
                                                {product.stock} left
                                            </div>
                                        )}
                                        {product.stock === 0 && (
                                            <div className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 border border-red-500/20">
                                                Out of Stock
                                            </div>
                                        )}

                                        <div className="flex flex-col h-full pt-4">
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
                                                    <div className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-zinc-100 dark:bg-white/10 text-zinc-400 dark:text-white">
                                                        <Plus className="w-3.5 h-3.5" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ═══════ RIGHT: Cart (Desktop Sidebar) ═══════ */}
            <div className="hidden lg:flex w-72 xl:w-80 border-l border-zinc-200 dark:border-white/[0.06] flex-col bg-zinc-50 dark:bg-zinc-950 flex-none h-full">
                {/* Cart Header */}
                <div className="px-3 py-2.5 border-b border-zinc-200 dark:border-white/[0.06] flex-none">
                    <div className="flex items-center gap-2">
                        <ShoppingCart className="h-3.5 w-3.5 text-zinc-400 dark:text-white/30" strokeWidth={1.5} />
                        <span className="text-[12px] font-semibold text-zinc-700 dark:text-white/60">
                            Current Order
                        </span>
                        {itemCount > 0 && (
                            <span className="ml-auto text-[9px] font-bold bg-zinc-200 dark:bg-white/[0.1] text-zinc-700 dark:text-white/60 rounded-full px-1.5 py-0.5 tabular-nums">
                                {itemCount} Items
                            </span>
                        )}
                    </div>
                </div>

                {/* Cart Items (Desktop) */}
                <CartList />

                {/* Cart Footer (Desktop) */}
                {cart.length > 0 && !isProcessing && (
                    <div className="bg-zinc-50/50 dark:bg-zinc-900/50 flex-none border-t border-zinc-200 dark:border-transparent">
                        <CartSummaryFooter />
                    </div>
                )}
            </div>

            {/* ═══════ MOBILE: Floating Bottom Cart Bar ═══════ */}
            {cart.length > 0 && (
                <div className="lg:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] left-0 right-0 p-4 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-200 dark:border-white/[0.08] z-30 shadow-[0_-8px_30px_rgb(0,0,0,0.06)] dark:shadow-none">
                    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen} modal={false}>
                        <div className="flex items-center gap-3">
                            <div className="flex-1" onClick={() => setIsCartOpen(true)}>
                                <p className="text-xs text-zinc-500 dark:text-white/40">{itemCount} items in cart</p>
                                <p className="text-lg font-bold text-zinc-900 dark:text-white">₹{total.toLocaleString("en-IN")}</p>
                            </div>
                            <SheetTrigger asChild>
                                <button
                                    className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 px-6 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-zinc-200 dark:shadow-white/10 active:scale-95 transition-transform"
                                >
                                    View Cart ({itemCount})
                                </button>
                            </SheetTrigger>
                        </div>
                        <SheetContent side="bottom" className="h-[100dvh] h-full max-h-none w-full inset-0 rounded-none border-0 bg-white dark:bg-zinc-950 p-0 flex flex-col z-50 [&>button]:hidden">
                            <SheetHeader className="px-4 py-3 border-b border-zinc-200 dark:border-white/10 flex flex-row items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
                                <SheetClose asChild>
                                    <button className="flex items-center gap-1 text-zinc-500 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white transition-colors py-1.5 pr-2.5 -ml-1 text-sm font-semibold">
                                        <ArrowLeft className="w-4.5 h-4.5" />
                                        <span>Back to Shop</span>
                                    </button>
                                </SheetClose>
                                <SheetTitle className="text-zinc-900 dark:text-white text-[14px] font-bold flex-1 truncate">Current Order ({itemCount} items)</SheetTitle>
                            </SheetHeader>
                            <CartList />
                            {cart.length > 0 && !isProcessing && (
                                <div className="border-t border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-900/50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] flex-none">
                                    <CartSummaryFooter />
                                </div>
                            )}
                        </SheetContent>
                    </Sheet>
                </div>
            )}
        </div>
    )
}
