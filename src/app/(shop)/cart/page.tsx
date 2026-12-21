
"use client";

import { useCart } from "@/context/cart-context";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, ChevronLeft, Package } from "lucide-react";
import { Button } from "@/components/ui/animated-button";
import Link from "next/link";
import Image from "next/image";

export default function CartPage() {
    const { items: cart, removeItem, updateQuantity, totalPrice: totalAmount, totalItems, clearCart } = useCart();

    const total = totalAmount;

    if (totalItems === 0) {
        return (
            <div className="min-h-screen bg-[#fafafa] flex items-center justify-center p-4 pb-[max(5rem,env(safe-area-inset-bottom))]">
                <div className="text-center space-y-6">
                    <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                        <ShoppingBag className="w-10 h-10 text-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 mb-2">No parts selected</h1>
                        <p className="text-zinc-500 font-medium mb-8">Add genuine spares to get your ride ready.</p>
                        <Link href="/shop" className="inline-block">
                            <Button className="min-h-[44px] h-13 px-8 rounded-xl bg-zinc-900 hover:bg-zinc-800 font-semibold text-base gap-2 shadow-sm active:scale-95 transition-[transform,background-color] ease-house duration-150">
                                Browse parts <ArrowRight className="w-5 h-5" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#fafafa] pt-24 pb-[max(5rem,env(safe-area-inset-bottom))]">
            <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="space-y-2">
                        <Link href="/shop" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-zinc-500 hover:text-orange-600 mb-2 transition-colors ease-house duration-150">
                            <ChevronLeft className="h-4 w-4" /> Select more parts
                        </Link>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-zinc-900 tracking-tight">Selected <span className="text-orange-600">parts</span></h1>
                    </div>
                    <div className="flex flex-col md:text-right gap-1">
                        <span className="text-lg font-bold text-zinc-900 tabular-nums">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    {/* Items List */}
                    <div className="lg:col-span-8 space-y-4">
                        {cart.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-3xl p-4 sm:p-5 border border-zinc-200/80 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 group hover:border-orange-500/30 transition-[border-color,box-shadow] ease-house duration-150 shadow-sm"
                            >
                                <div className="w-24 h-24 sm:w-28 sm:h-28 bg-zinc-50 rounded-2xl flex items-center justify-center shrink-0 border border-zinc-100 overflow-hidden">
                                    {item.image ? (
                                        <Image src={item.image} alt={item.name} width={112} height={112} className="w-full h-full object-cover group-hover:scale-105 transition-transform ease-house duration-300" />
                                    ) : (
                                        <Package className="w-8 h-8 text-zinc-300" />
                                    )}
                                </div>

                                <div className="flex-1 space-y-1 text-center sm:text-left">
                                    <p className="text-xs font-semibold text-orange-600">Genuine part</p>
                                    <h3 className="text-lg sm:text-xl font-bold text-zinc-900 line-clamp-1">{item.name}</h3>
                                    <div className="flex items-center justify-center sm:justify-start gap-4">
                                        <span className="text-lg font-bold text-zinc-900 tabular-nums">₹{item.price.toLocaleString("en-IN")}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex items-center bg-zinc-100 rounded-xl p-1 border border-zinc-200">
                                        <button
                                            onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                                            className="w-11 h-11 rounded-lg hover:bg-white flex items-center justify-center transition-colors ease-house duration-150 text-zinc-600 hover:text-zinc-950"
                                            aria-label="Decrease quantity"
                                        >
                                            <Minus className="w-4 h-4" />
                                        </button>
                                        <span className="w-10 text-center font-bold text-base text-zinc-900 tabular-nums">{item.quantity}</span>
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            className="w-11 h-11 rounded-lg hover:bg-white flex items-center justify-center transition-colors ease-house duration-150 text-zinc-600 hover:text-zinc-950"
                                            aria-label="Increase quantity"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <button
                                        onClick={() => removeItem(item.id)}
                                        className="w-11 h-11 rounded-xl bg-zinc-50 text-zinc-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center transition-colors ease-house duration-150"
                                        aria-label="Remove item"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-4 pt-6">
                            <button onClick={clearCart} className="min-h-[44px] px-3 text-sm font-semibold text-zinc-500 hover:text-red-600 transition-colors ease-house duration-150">
                                Clear all items
                            </button>
                            <p className="text-sm text-zinc-500 font-medium">Items remain selected even if you refresh.</p>
                        </div>
                    </div>

                    {/* Summary Card */}
                    <div className="lg:col-span-4 sticky top-24">
                        <div className="bg-zinc-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
                            <h2 className="text-2xl font-bold tracking-tight mb-6">Summary</h2>

                            <div className="space-y-4 pb-6 border-b border-white/10">
                                <div className="flex justify-between items-center font-medium">
                                    <span className="text-zinc-400 text-sm">Selected parts subtotal</span>
                                    <span className="text-lg font-bold tabular-nums">₹{total.toLocaleString("en-IN")}</span>
                                </div>
                            </div>

                            <div className="pt-6 mb-8">
                                <div className="flex justify-between items-end mb-2">
                                    <span className="text-sm font-semibold text-orange-400">Final amount</span>
                                    <span className="text-3xl font-bold tracking-tight tabular-nums">₹{total.toLocaleString("en-IN")}</span>
                                </div>
                                <p className="text-xs font-medium text-zinc-400 text-right">All taxes included in price</p>
                            </div>

                            <Link href="/checkout">
                                <Button className="w-full min-h-[44px] h-14 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-base gap-3 transition-[background-color,transform] ease-house duration-150 active:scale-95 shadow-sm">
                                    Proceed to booking <ArrowRight className="w-5 h-5" />
                                </Button>
                            </Link>

                            <div className="mt-6 flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/10">
                                <div className="w-9 h-9 rounded-full bg-orange-500/15 flex items-center justify-center shrink-0">
                                    <ShieldCheck className="h-5 w-5 text-orange-400" />
                                </div>
                                <p className="text-xs font-medium text-zinc-300 leading-relaxed">
                                    Genuine <span className="text-white font-semibold">manufacturer parts</span> only.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
