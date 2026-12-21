"use client"

import { useState, useRef, useEffect } from "react"
import { X, Loader2, Search, Plus, Minus, Trash2, Package, Clipboard, ArrowLeft, Check } from "lucide-react"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"

interface Product {
    id: string
    name: string
    sku: string | null
    part_number?: string | null
    stock_quantity: number
    supplier_id: string | null
    cost_price: number
}

interface PurchaseOrder {
    id: string
    order_number: string
    created_at: string
    status: string
    item_count: number
    total_value: number
}

interface StockArrivalSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSaved: () => void
    products: Product[]
}

export function StockArrivalSheet({ open, onOpenChange, onSaved, products }: StockArrivalSheetProps) {
    const [search, setSearch] = useState("")
    const [selectedItems, setSelectedItems] = useState<{ id: string; name: string; sku: string | null; current: number; arrived: string; cost: number }[]>([])
    const [saving, setSaving] = useState(false)
    const [orderToDelete, setOrderToDelete] = useState<string | null>(null)

    // PO Logic
    const [suppliers, setSuppliers] = useState<{ id: string, name: string }[]>([])
    const [selectedSupplier, setSelectedSupplier] = useState<string>("none")
    const [pendingOrders, setPendingOrders] = useState<PurchaseOrder[]>([])
    const [selectedOrder, setSelectedOrder] = useState<string>("none")
    const [loadingOrders, setLoadingOrders] = useState(false)

    const searchRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (open) {
            setSearch("")
            setSelectedItems([])
            setSelectedSupplier("none")
            setSelectedOrder("none")
            setPendingOrders([])

            const bizId = typeof window !== "undefined" ? localStorage.getItem("bhogal_active_business_id") : null;
            if (bizId) {
                fetch("/api/v2/catalog", { cache: "no-store", headers: { "x-business-id": bizId } })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((json) => {
                        if (json?.suppliers?.length) setSuppliers(json.suppliers)
                        else setSuppliers([
                            { id: "sup-1", name: "Minda Auto Distributors" },
                            { id: "sup-2", name: "Castrol India Wholesale" },
                            { id: "sup-3", name: "Hero Genuine Spares" },
                        ])
                    })
                    .catch(() => {})
            }
        }
    }, [open])

    // Fetch orders when supplier changes
    useEffect(() => {
        if (selectedSupplier !== "none") {
            setLoadingOrders(true)
            supabase.from("purchase_orders")
                .select("id, order_number, created_at, status, purchase_order_items(quantity_ordered, unit_cost)")
                .eq("supplier_id", selectedSupplier)
                .eq("status", "pending")
                .order("created_at", { ascending: false })
                .then(({ data }: any) => {
                    if (data) {
                        setPendingOrders(data.map((o: any) => {
                            const items = o.purchase_order_items || []
                            const totalValue = items.reduce((sum: number, i: any) => sum + (i.quantity_ordered * (i.unit_cost || 0)), 0)
                            return {
                                id: o.id,
                                order_number: o.order_number,
                                created_at: o.created_at,
                                status: o.status,
                                item_count: items.length,
                                total_value: totalValue
                            }
                        }))
                    }
                    setLoadingOrders(false)
                })
        } else {
            setPendingOrders([])
        }
    }, [selectedSupplier])

    // Load items when order changes
    useEffect(() => {
        if (selectedOrder !== "none") {
            const loadOrderItems = async () => {
                const { data: items } = await supabase
                    .from("purchase_order_items")
                    .select("product_id, quantity_ordered, quantity_received, products(id, name, sku, stock_quantity, cost_price)")
                    .eq("order_id", selectedOrder)

                if (items) {
                    const mappedItems = items.map((i: any) => {
                        const product = Array.isArray(i.products) ? i.products[0] : i.products
                        if (!product) return null

                        return {
                            id: product.id,
                            name: product.name,
                            sku: product.sku,
                            current: product.stock_quantity,
                            arrived: (i.quantity_ordered - (i.quantity_received || 0)).toString(),
                            cost: product.cost_price || 0
                        }
                    }).filter(Boolean) as { id: string; name: string; sku: string | null; current: number; arrived: string; cost: number }[]

                    setSelectedItems(mappedItems)
                }
            }
            loadOrderItems()
        }
    }, [selectedOrder])

    const filtered = products.filter(p => {
        const q = search.toLowerCase().trim()
        if (!q) return false
        return (
            p.name.toLowerCase().includes(q) ||
            (p.sku || "").toLowerCase().includes(q) ||
            (p.part_number || "").toLowerCase().includes(q)
        )
    }).slice(0, 10)

    const addItem = (p: Product) => {
        if (selectedItems.find(item => item.id === p.id)) return
        setSelectedItems([...selectedItems, { id: p.id, name: p.name, sku: p.sku, current: p.stock_quantity, arrived: "1", cost: p.cost_price || 0 }])
        setSearch("")
    }

    const removeItem = (id: string) => {
        setSelectedItems(selectedItems.filter(item => item.id !== id))
    }

    const updateArrived = (id: string, qty: string) => {
        const cleaned = qty.replace(/^0+(?=\d)/, "")
        setSelectedItems(selectedItems.map(item =>
            item.id === id ? { ...item, arrived: cleaned } : item
        ))
    }

    const adjustArrived = (id: string, delta: number) => {
        setSelectedItems(selectedItems.map(item => {
            if (item.id === id) {
                const currentVal = parseInt(item.arrived) || 0
                const newVal = Math.max(0, currentVal + delta)
                return { ...item, arrived: newVal.toString() }
            }
            return item
        }))
    }

    const handleDeleteOrder = (orderId: string) => {
        if (!orderId || orderId === "none") return
        setOrderToDelete(orderId)
    }

    const executeDeleteOrder = async () => {
        if (!orderToDelete) return

        setLoadingOrders(true)
        try {
            const { error: itemsError } = await supabase
                .from("purchase_order_items")
                .delete()
                .eq("order_id", orderToDelete)

            if (itemsError) throw itemsError

            const { error: orderError } = await supabase
                .from("purchase_orders")
                .delete()
                .eq("id", orderToDelete)

            if (orderError) throw orderError

            toast.success("Purchase Order deleted successfully")

            setPendingOrders(current => current.filter(o => o.id !== orderToDelete))
            if (selectedOrder === orderToDelete) {
                setSelectedOrder("none")
                setSelectedItems([])
            }
            setOrderToDelete(null)

        } catch (error: any) {
            console.error(error)
            toast.error("Failed to delete order: " + error.message)
        } finally {
            setLoadingOrders(false)
        }
    }

    async function handleSave() {
        if (selectedItems.length === 0) {
            toast.error("No items selected")
            return
        }

        const validItems = selectedItems.filter(item => parseInt(item.arrived) > 0)
        if (validItems.length === 0) {
            toast.error("Please enter valid quantities for arrived stock")
            return
        }

        setSaving(true)
        try {
            const bizId = typeof window !== "undefined" ? localStorage.getItem("bhogal_active_business_id") : null;
            if (!bizId) throw new Error("No active business selected")

            for (const item of validItems) {
                const addQty = parseInt(item.arrived)
                const res = await fetch("/api/v2/inventory/adjust", {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "x-business-id": bizId },
                    body: JSON.stringify({
                        productId: item.id,
                        quantityDelta: addQty,
                        type: "purchase",
                        notes: `Stock arrival: +${addQty}`,
                        idempotencyKey: crypto.randomUUID(),
                    }),
                });
                if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.error || "Failed to update stock");
                }
            }

            toast.success("Stock inventory updated successfully")
            onSaved()
            onOpenChange(false)
        } catch (err: any) {
            console.error(err)
            toast.error(err.message || "Failed to update stock")
        } finally {
            setSaving(false)
        }
    }

    if (!open) return null

    const totalArrivedPcs = selectedItems.reduce((sum, item) => sum + (parseInt(item.arrived) || 0), 0)

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white animate-in fade-in duration-150 w-full h-full">
            {/* Main Fullscreen Container */}
            <div className="relative w-full h-full flex flex-col">
                {/* Header */}
                <div className="flex items-center px-4 py-3 border-b border-zinc-200 dark:border-white/[0.06] bg-zinc-50/80 dark:bg-zinc-900/80 gap-3 shrink-0">
                    <button
                        onClick={() => onOpenChange(false)}
                        className="flex items-center gap-1 text-zinc-500 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white transition-colors py-1 pr-2 text-xs font-bold md:hidden"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                    </button>

                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-500 shrink-0 font-bold">
                            <Plus className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-sm font-bold text-zinc-900 dark:text-white truncate">Stock Arrival</h2>
                            <p className="text-[10px] text-zinc-500 dark:text-white/40 truncate">Receive shipment & add quantity to inventory</p>
                        </div>
                    </div>

                    <button
                        onClick={() => onOpenChange(false)}
                        className="hidden md:flex p-1.5 text-zinc-400 dark:text-white/30 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] rounded-lg transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4 custom-scrollbar">
                    {/* Optional PO Import Strip */}
                    <div className="p-3 rounded-md bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.06] space-y-2.5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                                <Clipboard className="w-3.5 h-3.5 text-orange-500" />
                                <h3 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Import Purchase Order (Optional)</h3>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* Supplier Select */}
                            <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                                <SelectTrigger className="h-8 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-white/10 text-xs font-medium">
                                    <SelectValue placeholder="Select Supplier" />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white">
                                    <SelectItem value="none">Manual Entry (No Supplier)</SelectItem>
                                    {suppliers.map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Order Select */}
                            <Select
                                value={selectedOrder}
                                onValueChange={setSelectedOrder}
                                disabled={selectedSupplier === "none"}
                            >
                                <SelectTrigger className="h-8 bg-white dark:bg-zinc-900 border-zinc-300 dark:border-white/10 text-xs font-medium disabled:opacity-50">
                                    <SelectValue placeholder={loadingOrders ? "Loading POs..." : "Select PO Order"} />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white">
                                    <SelectItem value="none">No Order Selected</SelectItem>
                                    {pendingOrders.map(o => {
                                        const date = new Date(o.created_at)
                                        const dateStr = date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
                                        const displayStr = `${o.order_number.replace('PO-', '#')} • ${dateStr} • ₹${o.total_value.toLocaleString()}`

                                        return (
                                            <SelectItem key={o.id} value={o.id} className="group [&>span]:w-full">
                                                <div className="flex items-center justify-between w-full gap-2">
                                                    <span>{displayStr}</span>
                                                    <div
                                                        role="button"
                                                        onPointerDown={(e) => {
                                                            e.preventDefault()
                                                            e.stopPropagation()
                                                            handleDeleteOrder(o.id)
                                                        }}
                                                        className="order-delete-btn relative z-50 p-1 rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </div>
                                                </div>
                                            </SelectItem>
                                        )
                                    })}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Part Search Box */}
                    <div className="relative group">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-white/30 group-focus-within:text-orange-500 transition-colors" />
                        <input
                            ref={searchRef}
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search part name, SKU or Part Number..."
                            className="w-full h-10 pl-9 pr-4 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 rounded-md text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-orange-500 transition-all font-medium"
                        />

                        {search.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-md shadow-2xl z-30 overflow-hidden max-h-56 overflow-y-auto">
                                {filtered.length > 0 ? (
                                    filtered.map(p => (
                                        <button
                                            key={p.id}
                                            onClick={() => addItem(p)}
                                            className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-orange-500/10 dark:hover:bg-orange-500/20 transition-colors border-b border-zinc-100 dark:border-white/[0.04] last:border-0 text-left"
                                        >
                                            <div>
                                                <p className="text-xs font-bold text-zinc-900 dark:text-white">{p.name}</p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-[10px] text-zinc-500 font-mono">{p.sku || "No SKU"}</span>
                                                    {p.part_number && (
                                                        <span className="text-[9px] font-mono font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 px-1 rounded">P/N: {p.part_number}</span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0 pl-2">
                                                <span className="text-[10px] text-zinc-400 block font-medium">Stock</span>
                                                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{p.stock_quantity} pcs</span>
                                            </div>
                                        </button>
                                    ))
                                ) : (
                                    <div className="p-3.5 text-center">
                                        <p className="text-xs text-zinc-400">No matching parts found</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Arrived Items List */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-white/40">Shipment Items ({selectedItems.length})</span>
                            {totalArrivedPcs > 0 && (
                                <span className="text-xs font-bold font-mono text-orange-600 dark:text-orange-400">+{totalArrivedPcs} Total Pcs</span>
                            )}
                        </div>

                        {selectedItems.length === 0 ? (
                            <div className="py-10 flex flex-col items-center justify-center text-zinc-400 dark:text-white/20 border border-dashed border-zinc-300 dark:border-white/10 rounded-md bg-zinc-50/50 dark:bg-white/[0.01]">
                                <Package className="w-8 h-8 mb-1.5 opacity-40" strokeWidth={1.5} />
                                <p className="text-xs font-medium">Search parts above to add stock</p>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                {selectedItems.map(item => (
                                    <div key={item.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-md p-2.5 flex items-center justify-between gap-3 shadow-xs">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">{item.name}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className="text-[10px] font-mono text-zinc-500 dark:text-white/40">Stock: {item.current}</span>
                                                {item.sku && <span className="text-[10px] font-mono text-zinc-400">SKU: {item.sku}</span>}
                                            </div>
                                        </div>

                                        {/* Stepper + Input */}
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => adjustArrived(item.id, -1)}
                                                className="w-7 h-7 flex items-center justify-center rounded-none bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-bold border border-zinc-200 dark:border-transparent transition-colors"
                                            >
                                                <Minus className="w-3.5 h-3.5" />
                                            </button>
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]*"
                                                value={item.arrived === "0" ? "" : item.arrived}
                                                onFocus={(e) => e.target.select()}
                                                onChange={(e) => updateArrived(item.id, e.target.value.replace(/[^0-9]/g, ""))}
                                                placeholder="0"
                                                className="w-12 h-7 bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-white/10 rounded-none text-zinc-950 dark:text-white font-extrabold text-xs text-center focus:outline-none focus:ring-1 focus:ring-orange-500 tabular-nums"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => adjustArrived(item.id, 1)}
                                                className="w-7 h-7 flex items-center justify-center rounded-none bg-zinc-100 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-bold border border-zinc-200 dark:border-transparent transition-colors"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={() => removeItem(item.id)}
                                                className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors ml-1"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Permanent Footer - Visible for Manual & PO Arrivals */}
                <div className="p-3 pb-24 md:pb-3 border-t border-zinc-200 dark:border-white/10 flex items-center justify-between gap-3 bg-white dark:bg-zinc-900 shrink-0 shadow-lg">
                    <div className="flex flex-col">
                        <span className="text-[9px] uppercase tracking-wider text-zinc-500 dark:text-white/40 font-semibold">Total Stock to Add</span>
                        <span className="text-xs font-bold font-mono text-orange-600 dark:text-orange-400">
                            +{totalArrivedPcs} Units
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="border-zinc-300 dark:border-white/10 bg-transparent hover:bg-zinc-100 text-zinc-900 dark:text-white text-xs h-9 px-3"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={saving || selectedItems.length === 0}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs h-9 px-4 shadow-md transition-all active:scale-95"
                        >
                            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                            {saving ? "Updating..." : `Update Stock (${selectedItems.length})`}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Delete Order Confirm Dialog */}
            <Dialog open={!!orderToDelete} onOpenChange={(open) => !open && setOrderToDelete(null)}>
                <DialogContent className="max-w-[320px] sm:max-w-xs p-4 gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded-lg shadow-xl">
                    <DialogHeader className="gap-0.5 text-left">
                        <DialogTitle className="text-base font-bold text-zinc-900 dark:text-white">Delete Purchase Order</DialogTitle>
                        <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                            Are you sure? This cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-row gap-2 justify-end pt-2">
                        <Button
                            variant="outline"
                            onClick={() => setOrderToDelete(null)}
                            className="h-9 text-xs bg-transparent border-zinc-300 dark:border-white/10 text-zinc-900 dark:text-white"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={executeDeleteOrder}
                            disabled={loadingOrders}
                            className="h-9 text-xs bg-red-600 hover:bg-red-700 text-white font-bold"
                        >
                            {loadingOrders ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Delete Order"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

