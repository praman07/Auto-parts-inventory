"use client"

import { useState, useEffect } from "react"
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Loader2, Download, AlertTriangle, CheckCircle2, ArrowLeft } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
// import * as XLSX from "xlsx" // Removed due to install issues

interface RestockSheetProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    products: any[] // We'll filter this list
    onOrderGenerated?: () => void
}

interface ProductOrder {
    id: string
    name: string
    part_number: string | null
    sku: string | null
    current_stock: number
    threshold: number
    cost_price: number
    supplier_id: string | null
    supplier_name: string
    to_order: number
    selected: boolean
}

export function RestockSheet({ open, onOpenChange, products, onOrderGenerated }: RestockSheetProps) {
    const [showFormatDialog, setShowFormatDialog] = useState(false)
    const [loading, setLoading] = useState(false)
    const [orderItems, setOrderItems] = useState<ProductOrder[]>([])
    const [selectedSupplier, setSelectedSupplier] = useState<string>("all")
    const [suppliers, setSuppliers] = useState<{ id: string, name: string }[]>([])

    // Initialize list when opened
    useEffect(() => {
        if (open && products.length > 0) {
            const lowStockItems = products
                .filter(p => p.stock_quantity <= p.low_stock_threshold)
                .map(p => ({
                    id: p.id,
                    name: p.name,
                    part_number: p.part_number,
                    sku: p.sku,
                    current_stock: p.stock_quantity,
                    threshold: p.low_stock_threshold,
                    cost_price: p.cost_price,
                    supplier_id: p.supplier_id,
                    supplier_name: p.supplier_name || "Unknown Supplier",
                    // Default logic: Order enough to reach 2x threshold (or at least 10 if threshold is 0)
                    to_order: Math.max(0, (p.low_stock_threshold * 2) - p.stock_quantity) || 10,
                    selected: true
                }))

            setOrderItems(lowStockItems)

            // Extract unique suppliers from these items
            const uniqueSuppliers = Array.from(new Set(lowStockItems.map(p => JSON.stringify({ id: p.supplier_id, name: p.supplier_name }))))
                .map(s => JSON.parse(s))
                .filter(s => s.id) // Only valid suppliers
                .sort((a, b) => a.name.localeCompare(b.name))

            setSuppliers(uniqueSuppliers)
        }
    }, [open, products])

    const filteredItems = selectedSupplier === "all"
        ? orderItems
        : orderItems.filter(item => item.supplier_id === selectedSupplier)

    const selectedCount = filteredItems.filter(i => i.selected).length
    const totalOrderValue = filteredItems
        .filter(i => i.selected)
        .reduce((sum, item) => sum + (item.to_order * item.cost_price), 0)

    const handleGenerateOrderClick = () => {
        if (selectedCount === 0) return
        setShowFormatDialog(true)
    }

    const processOrderGeneration = async (format: 'pdf' | 'excel') => {
        setShowFormatDialog(false)
        setLoading(true)
        try {
            const itemsToOrder = filteredItems.filter(i => i.selected && i.to_order > 0)

            // Group by supplier
            const ordersBySupplier: Record<string, typeof itemsToOrder> = {}
            const itemsWithoutSupplier: typeof itemsToOrder = []

            itemsToOrder.forEach(item => {
                if (item.supplier_id) {
                    if (!ordersBySupplier[item.supplier_id]) ordersBySupplier[item.supplier_id] = []
                    ordersBySupplier[item.supplier_id].push(item)
                } else {
                    itemsWithoutSupplier.push(item)
                }
            })

            if (itemsWithoutSupplier.length > 0) {
                toast.error(`Skipping ${itemsWithoutSupplier.length} items without a valid supplier.`)
            }

            const supplierIds = Object.keys(ordersBySupplier)
            if (supplierIds.length === 0) {
                toast.error("No valid items to order.")
                setLoading(false)
                return
            }

            // Process each supplier order
            for (const supplierId of supplierIds) {
                const supplierItems = ordersBySupplier[supplierId]
                const supplierName = supplierItems[0].supplier_name
                const dateObj = new Date()
                const dateStr = dateObj.toISOString().split('T')[0]
                const timeStr = dateObj.toLocaleTimeString()
                const fullDateTime = `${dateObj.toLocaleDateString()} ${timeStr}`
                const orderNumber = `PO-${dateStr}-${Math.floor(Math.random() * 1000)}`

                // 1. Create DB Record
                const { data: po, error: poError } = await supabase
                    .from("purchase_orders")
                    .insert({
                        supplier_id: supplierId,
                        order_number: orderNumber,
                        status: "pending",
                        notes: `Generated via Restock Sheet from ${supplierItems.length} low stock items.`
                    })
                    .select()
                    .single()

                if (poError) throw poError

                // 2. Create PO Items
                const poItemsData = supplierItems.map(item => ({
                    order_id: po.id,
                    product_id: item.id,
                    quantity_ordered: item.to_order,
                    unit_cost: item.cost_price
                }))

                const { error: itemsError } = await supabase
                    .from("purchase_order_items")
                    .insert(poItemsData)

                if (itemsError) throw itemsError

                // 3. Generate File
                if (format === 'pdf') {
                    const doc = new jsPDF()

                    // Header
                    doc.setFontSize(18)
                    doc.text("PURCHASE ORDER", 14, 20)

                    doc.setFontSize(10)
                    doc.text(`Order #: ${orderNumber}`, 14, 30)
                    doc.text(`Date: ${fullDateTime}`, 14, 35)
                    doc.text(`Supplier: ${supplierName}`, 14, 40)

                    // Table
                    const tableColumn = ["Product Name", "Quantity"]
                    const tableRows = supplierItems.map(item => [
                        item.name,
                        item.to_order
                    ])

                    autoTable(doc, {
                        head: [tableColumn],
                        body: tableRows,
                        startY: 50,
                        theme: 'grid',
                        styles: { fontSize: 10, cellPadding: 2 },
                        headStyles: { fillColor: [22, 163, 74] }, // Emerald header
                    })

                    doc.save(`${supplierName}_${orderNumber}.pdf`)
                } else {
                    // Excel/CSV
                    const headers = ["Part Number", "SKU", "Part Name", "Qty Ordered", "Unit Cost", "Total Cost"]
                    const rows = supplierItems.map(item => [
                        item.part_number || "N/A",
                        item.sku || "N/A",
                        `"${item.name.replace(/"/g, '""')}"`, // Escape quotes
                        item.to_order,
                        item.cost_price,
                        item.to_order * item.cost_price
                    ])

                    const csvContent = [
                        [`PURCHASE ORDER: ${orderNumber}`],
                        [`Date: ${fullDateTime}`],
                        [`Supplier: ${supplierName}`],
                        [],
                        headers,
                        ...rows,
                        [],
                        ["", "", "", "", "GRAND TOTAL", supplierItems.reduce((sum, i) => sum + (i.to_order * i.cost_price), 0)]
                    ].map(e => e.join(",")).join("\n")

                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
                    const link = document.createElement("a")
                    const url = URL.createObjectURL(blob)
                    link.setAttribute("href", url)
                    link.setAttribute("download", `${supplierName}_${orderNumber}.csv`)
                    link.style.visibility = 'hidden'
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                }
            }

            toast.success(`Generated ${supplierIds.length} Purchase Order(s) successfully!`)
            onOpenChange(false)
            if (onOrderGenerated) onOrderGenerated()

        } catch (error: any) {
            console.error("Failed to generate order:", error)
            toast.error("Failed to generate order: " + error.message)
        } finally {
            setLoading(false)
        }
    }

    const toggleSelectAll = (checked: boolean) => {
        setOrderItems(current =>
            current.map(item => {
                if (selectedSupplier === "all" || item.supplier_id === selectedSupplier) {
                    return { ...item, selected: checked }
                }
                return item
            })
        )
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
            <SheetContent className="w-full max-w-full sm:max-w-full flex flex-col h-full bg-white dark:bg-zinc-950 border-zinc-300 dark:border-white/[0.08] text-zinc-900 dark:text-white p-0 gap-0 [&>button]:hidden md:[&>button]:flex">

                {/* Header - Compact Height */}
                <div className="flex items-center px-3 py-2 border-b border-zinc-300 dark:border-white/[0.06] bg-zinc-100 dark:bg-zinc-900/50 gap-2 shrink-0">
                    <button
                        onClick={() => onOpenChange(false)}
                        className="flex items-center gap-1 text-zinc-600 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white transition-colors py-1 pr-2 -ml-1 text-xs font-semibold md:hidden"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                    </button>

                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-500 flex-shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                            <SheetTitle className="text-xs font-bold text-zinc-900 dark:text-white truncate">Restock Low Inventory</SheetTitle>
                            <SheetDescription className="text-[9px] text-zinc-600 dark:text-white/40 truncate">Select items to generate a formal Purchase Order (.pdf / .csv)</SheetDescription>
                        </div>
                    </div>
                </div>

                {/* Filters - Compact Height */}
                <div className="px-3 sm:px-4 py-2 flex flex-row items-center justify-between gap-2 border-b border-zinc-300 dark:border-white/[0.08] bg-white dark:bg-zinc-900/30">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-zinc-700 dark:text-white/60 whitespace-nowrap hidden sm:inline">Supplier:</span>
                        <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                            <SelectTrigger className="w-40 sm:w-52 h-8 text-xs font-medium bg-white dark:bg-white/[0.04] border-zinc-300 dark:border-white/[0.12] px-2.5 shadow-sm">
                                <SelectValue placeholder="All Suppliers" />
                            </SelectTrigger>
                            <SelectContent className="border-zinc-300 dark:border-white/10">
                                <SelectItem value="all">All Suppliers ({suppliers.length})</SelectItem>
                                {suppliers.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono">
                        <span className="text-zinc-600 dark:text-white/40">Sel: <b className="text-zinc-950 dark:text-white font-bold">{selectedCount}</b></span>
                        <span className="text-zinc-600 dark:text-white/40">Total: <b className="text-orange-600 dark:text-orange-400 font-bold">₹{totalOrderValue.toLocaleString()}</b></span>
                    </div>
                </div>

                {/* Grid Container */}
                <div className="flex-1 overflow-auto bg-zinc-100/70 dark:bg-zinc-950/60 p-1.5 md:p-0">
                    {/* Desktop Table View */}
                    <div className="hidden md:block">
                        <Table className="w-full table-auto">
                            <TableHeader className="bg-zinc-100 dark:bg-zinc-900/50 sticky top-0 z-10 border-b border-zinc-300 dark:border-white/[0.08]">
                                <TableRow className="border-b border-zinc-300 dark:border-white/[0.08] hover:bg-transparent">
                                    <TableHead className="w-9">
                                        <Checkbox
                                            checked={selectedCount > 0 && selectedCount === filteredItems.length}
                                            onCheckedChange={toggleSelectAll}
                                            className="border-zinc-400 dark:border-white/20 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                                        />
                                    </TableHead>
                                    <TableHead className="text-zinc-800 dark:text-white/60 text-xs md:text-sm font-bold">Part Details</TableHead>
                                    <TableHead className="text-zinc-800 dark:text-white/60 text-right whitespace-nowrap w-28 text-xs md:text-sm font-bold">Stock/Limit</TableHead>
                                    <TableHead className="text-zinc-800 dark:text-white/60 text-right w-24 whitespace-nowrap text-xs md:text-sm font-bold">Suggest</TableHead>
                                    <TableHead className="text-zinc-800 dark:text-white/60 text-right w-36 text-xs md:text-sm font-bold">Order Qty</TableHead>
                                    <TableHead className="text-zinc-800 dark:text-white/60 text-right w-24 whitespace-nowrap text-xs md:text-sm font-bold">Cost</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-40 text-center text-zinc-500 dark:text-white/30 text-xs">
                                            No low stock items found for this supplier.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredItems.map((item) => (
                                        <TableRow key={item.id} className="border-b border-zinc-300 dark:border-white/[0.04] bg-white dark:bg-white/[0.02] hover:bg-zinc-100/90 dark:hover:bg-white/[0.05]">
                                            <TableCell className="w-9">
                                                <Checkbox
                                                    checked={item.selected}
                                                    onCheckedChange={(checked) => {
                                                        setOrderItems(current => current.map(i => i.id === item.id ? { ...i, selected: !!checked } : i))
                                                    }}
                                                    className="border-zinc-400 dark:border-white/20 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500"
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="font-semibold text-zinc-950 dark:text-white/90 text-xs truncate" title={item.name}>{item.name}</span>
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-700 dark:text-zinc-300 truncate">
                                                        <span className="font-medium">Dealer: {item.supplier_name}</span>
                                                        {item.part_number && <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">• P/N: {item.part_number}</span>}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right font-mono whitespace-nowrap w-28 text-xs md:text-sm">
                                                <span className="text-red-600 dark:text-red-400 font-bold">{item.current_stock}</span>/<span className="text-zinc-600 dark:text-white/30">{item.threshold}</span>
                                            </TableCell>
                                            <TableCell className="text-right font-mono text-zinc-700 dark:text-white/50 w-24 whitespace-nowrap font-semibold">
                                                {Math.max(0, (item.threshold * 2) - item.current_stock) || 10}
                                            </TableCell>
                                            <TableCell className="text-right w-36">
                                                <div className="flex items-center justify-end gap-1.5 ml-auto">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: Math.max(0, i.to_order - 1) } : i))
                                                        }}
                                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-none bg-zinc-200 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-bold shrink-0 select-none border border-zinc-300 dark:border-transparent transition-colors ease-house duration-150"
                                                    >
                                                        -
                                                    </button>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        className="h-7 w-12 text-center bg-white dark:bg-white/[0.04] border border-zinc-300 dark:border-white/[0.1] text-xs px-1 font-bold font-mono text-zinc-900 dark:text-white rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                        value={item.to_order === 0 ? "" : item.to_order}
                                                        onFocus={(e) => e.target.select()}
                                                        onChange={(e) => {
                                                            const raw = e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "")
                                                            const val = raw === "" ? 0 : parseInt(raw, 10)
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: val } : i))
                                                        }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: i.to_order + 1 } : i))
                                                        }}
                                                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-none bg-zinc-200 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-bold shrink-0 select-none border border-zinc-300 dark:border-transparent transition-colors ease-house duration-150"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right text-xs font-mono text-zinc-900 dark:text-white/60 w-24 whitespace-nowrap font-bold">
                                                ₹{(item.to_order * item.cost_price).toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Mobile 2-Column Grid Layout */}
                    <div className="md:hidden">
                        {filteredItems.length === 0 ? (
                            <div className="h-40 flex items-center justify-center text-zinc-500 dark:text-white/30 text-xs text-center p-4">
                                No low stock items found for this supplier.
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-1.5">
                                {filteredItems.map((item) => (
                                    <div
                                        key={item.id}
                                        className={`p-2 rounded-md border flex flex-col justify-between transition-[border-color,background-color] ease-house duration-150 ${
                                            item.selected
                                                ? "bg-white dark:bg-zinc-900 border-orange-500/50 dark:border-orange-500/40 shadow-sm"
                                                : "bg-zinc-100/80 dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.06] opacity-75"
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-start gap-1.5 mb-1">
                                                <Checkbox
                                                    checked={item.selected}
                                                    onCheckedChange={(checked) => {
                                                        setOrderItems(current => current.map(i => i.id === item.id ? { ...i, selected: !!checked } : i))
                                                    }}
                                                    className="border-zinc-400 dark:border-white/20 data-[state=checked]:bg-orange-500 data-[state=checked]:border-orange-500 shrink-0 mt-0.5"
                                                />
                                                <h4 className="text-xs font-bold text-zinc-900 dark:text-white tracking-tight leading-snug line-clamp-2" title={item.name}>
                                                    {item.name}
                                                </h4>
                                            </div>

                                            <div className="flex flex-col gap-0.5 text-xs text-zinc-700 dark:text-zinc-300 font-medium mb-1.5 pl-0.5">
                                                <span className="truncate text-zinc-800 dark:text-zinc-200 font-bold">Dealer: {item.supplier_name}</span>
                                                {item.part_number && (
                                                    <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 font-bold truncate">
                                                        P/N: {item.part_number}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between text-[10px] bg-zinc-100 dark:bg-white/[0.04] px-1.5 py-1 rounded-none mb-1.5">
                                                <span className="text-zinc-500 dark:text-white/50 font-semibold">Stock/Limit:</span>
                                                <span className="font-mono font-bold">
                                                    <span className="text-red-500">{item.current_stock}</span> / <span className="text-zinc-500">{item.threshold}</span>
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-200/80 dark:border-white/[0.06]">
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: Math.max(0, i.to_order - 1) } : i))
                                                        }}
                                                        className="w-7 h-7 flex items-center justify-center rounded-none bg-zinc-200 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-extrabold shrink-0 border border-zinc-300 dark:border-transparent transition-colors"
                                                    >
                                                        -
                                                    </button>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        pattern="[0-9]*"
                                                        className="h-7 w-10 text-center bg-white dark:bg-white/[0.04] border border-zinc-300 dark:border-white/[0.1] text-xs px-0.5 font-bold font-mono text-zinc-900 dark:text-white rounded-none focus:outline-none focus:ring-1 focus:ring-orange-500"
                                                        value={item.to_order === 0 ? "" : item.to_order}
                                                        onFocus={(e) => e.target.select()}
                                                        onChange={(e) => {
                                                            const raw = e.target.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "")
                                                            const val = raw === "" ? 0 : parseInt(raw, 10)
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: val } : i))
                                                        }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setOrderItems(current => current.map(i => i.id === item.id ? { ...i, to_order: i.to_order + 1 } : i))
                                                        }}
                                                        className="w-7 h-7 flex items-center justify-center rounded-none bg-zinc-200 dark:bg-white/10 text-zinc-900 dark:text-white hover:bg-orange-500 hover:text-white active:scale-95 text-sm font-extrabold shrink-0 border border-zinc-300 dark:border-transparent transition-colors"
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                <span className="text-xs font-bold font-mono text-orange-600 dark:text-orange-400">
                                                    ₹{(item.to_order * item.cost_price).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Actions - Compact */}
                <div className="p-2.5 px-3 pb-24 md:pb-2.5 border-t border-zinc-300 dark:border-white/[0.08] flex items-center justify-between gap-3 bg-white dark:bg-zinc-900/90 backdrop-blur-md shrink-0 shadow-lg dark:shadow-none">
                    <div className="flex flex-col items-start">
                        <span className="text-xs text-zinc-500 dark:text-white/40 font-medium">Total order cost</span>
                        <span className="text-xs md:text-sm font-bold font-mono text-orange-600 dark:text-orange-400">
                            ₹{totalOrderValue.toLocaleString()}
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)} className="border-zinc-300 dark:border-white/10 bg-transparent hover:bg-zinc-100 dark:bg-white/5 text-zinc-900 dark:text-white text-xs h-9 px-3">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleGenerateOrderClick}
                            className="min-h-[44px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs px-4 shadow-sm transition-[background-color,transform] ease-house duration-150 active:scale-95"
                        >
                            Generate Order ({selectedCount})
                        </Button>
                    </div>
                </div>
            </SheetContent>

            {/* Format Selection Dialog */}
            <Dialog open={showFormatDialog} onOpenChange={setShowFormatDialog}>
                <DialogContent className="max-w-[320px] sm:max-w-xs p-4 gap-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded-lg shadow-xl">
                    <DialogHeader className="gap-0.5 text-left">
                        <DialogTitle className="text-base font-bold text-zinc-900 dark:text-white">Select Order Format</DialogTitle>
                        <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400">
                            Choose format for supplier order
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2 pt-1">
                        <Button
                            onClick={() => processOrderGeneration('pdf')}
                            className="w-full min-h-[44px] bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-between px-4 rounded-md group shadow-sm transition-[background-color,transform] ease-house duration-150 active:scale-[0.98]"
                        >
                            <div className="flex flex-col items-start leading-tight">
                                <span className="font-bold text-sm text-white">PDF Document</span>
                                <span className="text-[10px] text-orange-100 font-normal">Recommended for Suppliers</span>
                            </div>
                            <Download className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
                        </Button>

                        <Button
                            onClick={() => processOrderGeneration('excel')}
                            className="w-full min-h-[44px] bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white flex items-center justify-between px-4 rounded-md shadow-sm border border-zinc-800 dark:border-zinc-700 transition-[background-color,transform] ease-house duration-150 active:scale-[0.98]"
                        >
                            <div className="flex flex-col items-start leading-tight">
                                <span className="font-bold text-sm text-white">Excel / CSV</span>
                                <span className="text-[10px] text-zinc-300 font-normal">Spreadsheet records</span>
                            </div>
                            <span className="text-xs font-mono font-bold bg-white/20 text-white px-2 py-0.5 rounded">.CSV</span>
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setShowFormatDialog(false)}
                            className="w-full h-8 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white mt-1"
                        >
                            Cancel
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </Sheet>
    )
}
