"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { fetchWithRetry } from "@/lib/api-client";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/animated-button";
import { Card, CardContent } from "@/components/ui/animated-card";
import {
    CheckCircle2,
    AlertTriangle,
    XCircle,
    Wrench,
    ShieldCheck,
    Calendar,
    ChevronLeft,
    HelpCircle,
    Check,
    Minus,
    Plus,
    ShoppingCart
} from "lucide-react";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import NextImage from "next/image";
import { Package } from "lucide-react";

type Product = {
    id: string;
    name: string;
    description: string | null;
    selling_price: number;
    stock_quantity?: number;
    image_url: string | null;
    category_id: string | null;
};

export default function ProductDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const { addItem } = useCart();

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const response = await fetchWithRetry(`/api/shop/products/${id}`);
                if (response?.data) {
                    const p = response.data;
                    setProduct({
                        ...p,
                        selling_price: Number(p.selling_price ?? (p.selling_price_minor ? p.selling_price_minor / 100 : 0)),
                        stock_quantity: Number(p.stock_quantity ?? 0),
                    });
                }
            } catch (error) {
                console.error("Failed to fetch product details:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProduct();
    }, [id]);

    const getStockStatus = (qty: number) => {
        if (qty > 5) return { label: "In Stock", color: "text-green-600", light: "bg-green-50", border: "border-green-100", dot: "bg-green-500" };
        if (qty > 0) return { label: "Limited Stock", color: "text-yellow-600", light: "bg-yellow-50", border: "border-yellow-100", dot: "bg-yellow-500" };
        return { label: "Out of Stock", color: "text-red-600", light: "bg-red-50", border: "border-red-100", dot: "bg-red-500" };
    };

    const getDifficulty = (pid: string) => {
        const hash = pid.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        if (hash % 2 === 0) return { label: "Easy", dot: "bg-green-500", desc: "No special tools needed." };
        return { label: "Medium", dot: "bg-amber-500", desc: "Mechanic recommended." };
    };

    if (loading) return <div className="min-h-screen pt-32 text-center font-semibold text-zinc-500">Scanning database...</div>;
    if (!product) return <div className="min-h-screen pt-32 text-center font-medium text-zinc-600">Part not found.</div>;

    const stock = getStockStatus(product.stock_quantity ?? 0);
    const level = getDifficulty(product.id);

    return (
        <div className="min-h-screen bg-white pt-24 pb-[max(5rem,env(safe-area-inset-bottom))]">
            <div className="container mx-auto px-4">
                <Link href="/shop" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-zinc-500 hover:text-orange-600 mb-6 transition-colors ease-house duration-150">
                    <ChevronLeft className="h-4 w-4" /> Back to parts
                </Link>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
                    {/* Left: Product Image */}
                    <div className="space-y-6">
                        <div className="aspect-square bg-zinc-50 rounded-3xl border border-zinc-200/80 flex items-center justify-center p-10 relative group overflow-hidden">
                            {product.image_url ? (
                                <NextImage
                                    src={product.image_url}
                                    alt={product.name}
                                    fill
                                    className="object-contain group-hover:scale-105 transition-transform ease-house duration-300 p-10"
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                />
                            ) : (
                                <Package className="h-20 w-20 text-zinc-300" />
                            )}

                            <div className={`absolute bottom-6 left-6 ${stock.light} ${stock.color} ${stock.border} border px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm`}>
                                <div className={`w-2 h-2 rounded-full ${stock.dot}`} />
                                {stock.label}
                            </div>
                        </div>
                    </div>

                    {/* Right: Info */}
                    <div className="space-y-8">
                        <div className="space-y-3">
                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-zinc-900 tracking-tight leading-tight">{product.name}</h1>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl sm:text-4xl font-bold text-zinc-900 tabular-nums">₹{product.selling_price.toLocaleString("en-IN")}</span>
                                <span className="text-zinc-500 font-medium text-sm">Incl. taxes</span>
                            </div>
                        </div>

                        {/* Fit Check Card */}
                        <div className="bg-zinc-50 rounded-2xl p-5 sm:p-6 border border-zinc-200/80 space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-zinc-200 shadow-sm">
                                    <ShieldCheck className="w-5 h-5 text-green-600" />
                                </div>
                                <p className="font-bold text-zinc-900">Compatibility check</p>
                            </div>
                            <div className="grid grid-cols-1 gap-3">
                                <div className="bg-white p-4 rounded-xl border border-zinc-200/80 flex items-center justify-between gap-4">
                                    <span className="text-xs font-semibold text-zinc-500">Exact model match</span>
                                    <span className="font-semibold text-zinc-900 text-right">{product.description?.split(',')[0] || "Fits all models"}</span>
                                </div>
                                <div className="bg-white p-4 rounded-xl border border-zinc-200/80 flex items-center justify-between gap-4">
                                    <span className="text-xs font-semibold text-zinc-500">Year range</span>
                                    <span className="font-semibold text-zinc-900 tabular-nums">2018–2024</span>
                                </div>
                            </div>
                        </div>

                        {/* Action Box */}
                        <Card className="rounded-3xl border border-orange-200/80 shadow-sm overflow-hidden bg-orange-50/30">
                            <CardContent className="p-5 sm:p-7 space-y-6">
                                <div className="flex items-center gap-3">
                                    <div className={`w-3.5 h-3.5 rounded-full shrink-0 ${level.dot}`} />
                                    <div>
                                        <p className="font-bold text-lg text-zinc-900 leading-snug">Installation: {level.label}</p>
                                        <p className="text-sm font-medium text-zinc-600">{level.desc}</p>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2">
                                    <div className="flex gap-3">
                                        <div className="flex items-center justify-between border border-zinc-200 rounded-xl p-1 bg-white w-36 shrink-0">
                                            <button
                                                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                                className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 hover:bg-orange-50 text-zinc-700 transition-colors ease-house duration-150"
                                                aria-label="Decrease quantity"
                                            >
                                                <Minus className="w-4 h-4" />
                                            </button>
                                            <span className="font-bold text-base w-8 text-center text-zinc-900 tabular-nums">{quantity}</span>
                                            <button
                                                onClick={() => setQuantity(quantity + 1)}
                                                className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 hover:bg-orange-50 text-orange-600 transition-colors ease-house duration-150"
                                                aria-label="Increase quantity"
                                            >
                                                <Plus className="w-4 h-4 text-orange-600" />
                                            </button>
                                        </div>
                                        <Button
                                            onClick={() => {
                                                addItem({
                                                    id: product.id,
                                                    name: product.name,
                                                    price: product.selling_price,
                                                    image: product.image_url || undefined
                                                }, quantity);
                                            }}
                                            className="flex-1 min-h-[44px] h-13 rounded-xl bg-orange-600 hover:bg-orange-500 font-semibold text-base shadow-sm text-white flex items-center justify-center gap-2 transition-colors ease-house duration-150"
                                        >
                                            <ShoppingCart className="w-5 h-5" /> Add to cart
                                        </Button>
                                    </div>
                                    <Link href={`/book?part=${id}`} className="block">
                                        <Button className="w-full min-h-[44px] h-13 rounded-xl bg-zinc-900 hover:bg-zinc-800 font-semibold text-base shadow-sm text-white transition-colors ease-house duration-150">
                                            Book installation only
                                        </Button>
                                    </Link>
                                    <p className="text-center text-xs font-medium text-zinc-500 pt-1 px-4 leading-relaxed">
                                        Select parts and book an appointment for installation.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
