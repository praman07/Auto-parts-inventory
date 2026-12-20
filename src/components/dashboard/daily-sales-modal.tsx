"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Loader2, Minus, Plus, RefreshCw, Trash2, Edit2, Check, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

interface SaleItem {
    id: string;
    sale_id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    products: { name: string; sku: string; part_number: string };
    sales: { created_at: string };
}

interface DailySalesModalProps {
    date: string | null;
    onClose: () => void;
}

export function DailySalesModal({ date, onClose }: DailySalesModalProps) {
    const router = useRouter();
    const [items, setItems] = useState<SaleItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [updating, setUpdating] = useState<string | null>(null);
    const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
    const [editingPriceValue, setEditingPriceValue] = useState<string>("");

    useEffect(() => {
        if (!date) return;
        setLoading(true);
        fetch(`/api/dashboard/sales?date=${date}`, { cache: "no-store" })
            .then(res => res.json())
            .then(res => setItems(res.data || []))
            .catch(err => {
                console.error(err);
                toast.error("Failed to load daily sales data.");
            })
            .finally(() => setLoading(false));
    }, [date]);

    // Redirect to Quick Sale page with existing sales items pre-loaded into cart
    const handleRedirectToQuickSale = () => {
        const cartMap = new Map<string, any>();
        items.forEach(item => {
            const pid = item.product_id;
            if (cartMap.has(pid)) {
                const existing = cartMap.get(pid);
                existing.quantity += item.quantity;
            } else {
                cartMap.set(pid, {
                    id: item.product_id,
                    name: item.products?.name || "Product",
                    sku: item.products?.sku || "",
                    part_number: item.products?.part_number || "",
                    price: Number(item.unit_price),
                    stock: 999,
                    quantity: item.quantity,
                    category: "Sales",
                    is_universal: true,
                    supplier_name: "",
                    compatibility: []
                });
            }
        });

        const cartItems = Array.from(cartMap.values());
        sessionStorage.setItem("edit_sale_cart", JSON.stringify(cartItems));
        sessionStorage.setItem("edit_sale_date", date || "");
        toast.success("Loaded items into Quick Sale cart");
        router.push("/dashboard/sale?mode=update");
        onClose();
    };

    const handleUpdateQuantity = async (item: SaleItem, delta: number) => {
        const newQuantity = Math.max(0, item.quantity + delta);
        if (newQuantity === item.quantity) return;

        if (newQuantity === 0) {
            handleDeleteItem(item);
            return;
        }

        setUpdating(item.id);

        try {
            const res = await fetch("/api/dashboard/sales", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    itemId: item.id,
                    newQuantity,
                    oldQuantity: item.quantity,
                    productId: item.product_id,
                    saleId: item.sale_id,
                    unitPrice: item.unit_price
                })
            });

            const data = await res.json();
            if (data.success) {
                toast.success(`Quantity updated to ${newQuantity}`);
                setItems(items.map(i => i.id === item.id ? { ...i, quantity: newQuantity, subtotal: newQuantity * i.unit_price } : i));
            } else {
                toast.error(data.error || "Failed to update quantity");
            }
        } catch (e) {
            toast.error("Network error updating sale");
        } finally {
            setUpdating(null);
        }
    };

    const handleSavePrice = async (item: SaleItem) => {
        const newPrice = parseFloat(editingPriceValue);
        if (isNaN(newPrice) || newPrice < 0) {
            toast.error("Invalid price value");
            return;
        }

        setUpdating(item.id);

        try {
            const res = await fetch("/api/dashboard/sales", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    itemId: item.id,
                    newQuantity: item.quantity,
                    oldQuantity: item.quantity,
                    productId: item.product_id,
                    saleId: item.sale_id,
                    unitPrice: item.unit_price,
                    newUnitPrice: newPrice
                })
            });

            const data = await res.json();
            if (data.success) {
                toast.success(`Unit price updated to ₹${newPrice}`);
                setItems(items.map(i => i.id === item.id ? { ...i, unit_price: newPrice, subtotal: item.quantity * newPrice } : i));
                setEditingPriceId(null);
            } else {
                toast.error(data.error || "Failed to update price");
            }
        } catch (e) {
            toast.error("Network error updating price");
        } finally {
            setUpdating(null);
        }
    };

    const handleDeleteItem = async (item: SaleItem) => {
        if (!confirm(`Are you sure you want to delete "${item.products?.name || 'this item'}" from recorded sales? This will restore ${item.quantity} units to inventory.`)) {
            return;
        }

        setUpdating(item.id);

        try {
            const res = await fetch(`/api/dashboard/sales?itemId=${item.id}`, {
                method: "DELETE"
            });

            const data = await res.json();
            if (data.success) {
                toast.success(`Item deleted & ${item.quantity} units restored to stock`);
                setItems(items.filter(i => i.id !== item.id));
            } else {
                toast.error(data.error || "Failed to delete sale item");
            }
        } catch (e) {
            toast.error("Network error deleting sale item");
        } finally {
            setUpdating(null);
        }
    };

    if (!date) return null;

    const totalDayRevenue = items.reduce((acc, i) => acc + (i.subtotal || 0), 0);
    const totalDayItems = items.reduce((acc, i) => acc + (i.quantity || 0), 0);

    return (
        <Dialog open={!!date} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-2xl bg-white dark:bg-zinc-950 border-2 border-zinc-300 dark:border-white/10 text-zinc-900 dark:text-white p-0 overflow-hidden shadow-2xl transition-colors">
                <DialogHeader className="p-4 sm:p-5 pr-12 sm:pr-14 border-b border-zinc-300 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900/60 flex flex-row items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <DialogTitle className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-white tracking-tight">
                            Sales Activity & Edit
                        </DialogTitle>
                        <DialogDescription className="text-zinc-600 dark:text-zinc-400 font-medium text-xs mt-0.5 truncate">
                            {new Date(date).toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </DialogDescription>
                    </div>

                    <button
                        type="button"
                        onClick={handleRedirectToQuickSale}
                        className="min-h-[44px] bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-[background-color,transform] ease-house duration-150 shadow-sm shrink-0 active:scale-95 border border-zinc-900 dark:border-white"
                    >
                        <ShoppingBag className="w-4 h-4" />
                        <span>Update Sales</span>
                    </button>
                </DialogHeader>

                <div className="p-4 sm:p-5 max-h-[60vh] overflow-y-auto space-y-3.5">
                    {loading ? (
                        <div className="flex flex-col justify-center items-center h-36 gap-3">
                            <RefreshCw className="w-7 h-7 text-zinc-700 dark:text-zinc-300 animate-spin" />
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">Fetching sales details...</p>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="text-center py-10 space-y-3">
                            <p className="text-zinc-600 dark:text-zinc-400 text-sm font-bold italic">No sales recorded for this date.</p>
                            <button
                                onClick={handleRedirectToQuickSale}
                                className="inline-flex items-center gap-2 text-xs font-bold bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-2 rounded-xl shadow-xs"
                            >
                                <ShoppingBag className="w-4 h-4" />
                                Add Sales via Quick Sale Page
                            </button>
                        </div>
                    ) : (
                        items.map((item, index) => (
                            <div
                                key={`${item.id}-${index}`}
                                className="bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-300 dark:border-white/10 hover:border-zinc-400 dark:hover:border-white/20 p-3.5 sm:p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-[border-color,background-color] ease-house duration-150 shadow-xs"
                            >
                                <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="text-sm font-bold text-zinc-950 dark:text-white truncate">{item.products?.name || "Unknown Product"}</p>
                                        {item.products?.part_number && (
                                            <span className="text-[10px] bg-zinc-200 dark:bg-white/10 text-zinc-800 dark:text-zinc-200 font-mono px-1.5 py-0.5 rounded shrink-0 font-bold border border-zinc-300 dark:border-transparent">
                                                PN: {item.products.part_number}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium tabular-nums">
                                        SKU: {item.products?.sku || 'N/A'} • TIME: {new Date(item.sales?.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-0 border-zinc-200 dark:border-white/5">
                                    {/* Unit Price & Editable */}
                                    <div className="text-left sm:text-right min-w-[90px]">
                                        <p className="text-sm font-bold text-zinc-950 dark:text-white font-mono tabular-nums">
                                            ₹{item.subtotal.toLocaleString("en-IN")}
                                        </p>
                                        {editingPriceId === item.id ? (
                                            <div className="flex items-center gap-1 mt-1">
                                                <input
                                                    type="number"
                                                    value={editingPriceValue}
                                                    onChange={(e) => setEditingPriceValue(e.target.value)}
                                                    className="w-16 bg-white dark:bg-zinc-800 border border-zinc-400 text-zinc-950 dark:text-white text-xs px-1.5 py-0.5 rounded focus:outline-none font-mono font-bold"
                                                    autoFocus
                                                />
                                                <button
                                                    onClick={() => handleSavePrice(item)}
                                                    className="p-1 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 rounded text-white dark:text-zinc-950"
                                                    title="Save price"
                                                >
                                                    <Check className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    setEditingPriceId(item.id);
                                                    setEditingPriceValue(item.unit_price.toString());
                                                }}
                                                className="text-[10px] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1 sm:justify-end transition-colors font-bold"
                                                title="Click to edit unit price"
                                            >
                                                ₹{item.unit_price}/ea
                                                <Edit2 className="w-2.5 h-2.5 opacity-60" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Quantity Controls */}
                                    <div className="flex items-center gap-1 bg-zinc-200/90 dark:bg-black/60 p-1 rounded-lg border border-zinc-300 dark:border-white/10">
                                        <button
                                            disabled={updating === item.id}
                                            onClick={() => handleUpdateQuantity(item, -1)}
                                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-300 dark:hover:bg-white/10 text-zinc-800 dark:text-zinc-200 disabled:opacity-50 transition-colors font-bold"
                                            title="Reduce quantity"
                                        >
                                            <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="w-6 text-center text-xs font-bold font-mono text-zinc-950 dark:text-white relative">
                                            {updating === item.id ? (
                                                <Loader2 className="w-3 h-3 animate-spin absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-zinc-700 dark:text-zinc-300" />
                                            ) : (
                                                item.quantity
                                            )}
                                        </span>
                                        <button
                                            disabled={updating === item.id}
                                            onClick={() => handleUpdateQuantity(item, 1)}
                                            className="w-6 h-6 flex items-center justify-center rounded hover:bg-zinc-300 dark:hover:bg-white/10 text-zinc-950 dark:text-white disabled:opacity-50 transition-colors font-bold"
                                            title="Increase quantity"
                                        >
                                            <Plus className="w-3 h-3" />
                                        </button>
                                    </div>

                                    {/* Delete Product Button */}
                                    <button
                                        disabled={updating === item.id}
                                        onClick={() => handleDeleteItem(item)}
                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-[background-color,color] ease-house duration-150 border border-transparent"
                                        title="Delete product from sales record"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer summary */}
                {!loading && items.length > 0 && (
                    <div className="p-4 bg-zinc-100 dark:bg-zinc-900/90 border-t border-zinc-300 dark:border-white/10 flex items-center justify-between text-xs">
                        <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                            Total: <strong className="text-zinc-950 dark:text-white">{totalDayItems} items</strong>
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-zinc-700 dark:text-zinc-300 font-medium">Day Revenue:</span>
                            <span className="text-base font-bold text-zinc-950 dark:text-white font-mono tabular-nums">₹{totalDayRevenue.toLocaleString("en-IN")}</span>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
