
"use client";

import { useState, useEffect } from "react";
import { Search, Loader2, Package, Minus, Plus } from "lucide-react";
import { fetchWithRetry } from "@/lib/api-client";
import { Button } from "@/components/ui/animated-button";
import { useCart } from "@/context/cart-context";
import NextImage from "next/image";

type Product = {
    id: string;
    name: string;
    selling_price: number;
    image_url: string | null;
    category_name: string;
    sku: string;
};

export default function ShopListingPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState("All");
    const { items: cartItems, addItem, updateQuantity, removeItem } = useCart();

    useEffect(() => {
        async function fetchProducts() {
            setLoading(true);
            try {
                const response = await fetchWithRetry("/api/shop/products");
                if (response?.data) {
                    setProducts(response.data.map((p: any) => ({
                        ...p,
                        selling_price: Number(p.selling_price ?? (p.selling_price_minor ? p.selling_price_minor / 100 : 0)),
                        sku: p.sku || "",
                        category_name: p.category_name || p.categories?.name || "Part",
                    })));
                }
            } catch (error) {
                console.error("Failed to fetch products via API", error);
            } finally {
                setLoading(false);
            }
        }
        fetchProducts();
    }, []);

    const categories = ["All", ...Array.from(new Set(products.map(p => p.category_name)))];

    const filtered = products.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = activeCategory === "All" || p.category_name === activeCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="min-h-screen bg-[#fafafa] pt-24 pb-[max(5rem,env(safe-area-inset-bottom))]">
            <div className="container mx-auto px-4">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="space-y-2 text-center md:text-left">
                        <span className="text-xs font-semibold text-orange-600 tracking-wide">Genuine inventory</span>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-zinc-900 tracking-tight">Browse <span className="text-orange-600">spares</span></h1>
                        <p className="text-zinc-500 font-medium text-base sm:text-lg">Find the exact part your motorcycle needs.</p>
                    </div>

                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                        <input
                            type="text"
                            placeholder="Find by name or SKU..."
                            className="w-full min-h-[44px] h-12 pl-12 pr-4 rounded-xl bg-white border border-zinc-200 text-base text-zinc-900 font-medium placeholder:text-zinc-400 focus:outline-none focus:border-orange-500 transition-[border-color,background-color] ease-house duration-150 shadow-sm"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                {/* Categories */}
                <div className="flex gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setActiveCategory(cat)}
                            className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-[background-color,color,border-color] ease-house duration-150 border ${activeCategory === cat
                                ? "bg-zinc-900 border-zinc-900 text-white shadow-sm"
                                : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Grid */}
                {loading ? (
                    <div className="h-96 flex flex-col items-center justify-center text-zinc-400 gap-4">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <p className="font-medium text-sm">Scanning inventory...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="h-96 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-dashed border-zinc-200 p-10">
                        <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-5">
                            <Package className="h-8 w-8 text-zinc-300" />
                        </div>
                        <h3 className="text-xl font-bold text-zinc-900 mb-2">No parts found</h3>
                        <p className="text-zinc-500 font-medium mb-6">Try adjusting your search or category filters.</p>
                        <Button variant="outline" className="min-h-[44px]" onClick={() => { setSearchQuery(""); setActiveCategory("All"); }}>Reset all filters</Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filtered.map((product) => (
                            <div
                                key={product.id}
                                className="group bg-white rounded-3xl border border-zinc-200/80 p-5 hover:border-orange-500/40 hover:shadow-lg transition-[transform,opacity,background-color,color,border-color] ease-house duration-150 flex flex-col h-[400px]"
                            >
                                <div className="aspect-square bg-zinc-50 rounded-2xl overflow-hidden mb-5 relative">
                                    {product.image_url ? (
                                        <NextImage
                                            src={product.image_url}
                                            alt={product.name}
                                            fill
                                            className="object-contain p-6 group-hover:scale-105 transition-transform ease-house duration-300"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-zinc-300">
                                            <Package className="h-12 w-12" />
                                        </div>
                                    )}
                                    <div className="absolute top-3 left-3">
                                        <span className="px-3 py-1 bg-white/95 backdrop-blur rounded-full text-xs font-semibold text-zinc-600 border border-zinc-200/80 shadow-sm">
                                            {product.category_name}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex-1 space-y-1">
                                    <h3 className="font-bold text-lg text-zinc-900 tracking-tight line-clamp-2 leading-snug">{product.name}</h3>
                                    <p className="text-xs font-medium text-zinc-400 tabular-nums">SKU: {product.sku}</p>
                                </div>

                                <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
                                    <div className="flex flex-col">
                                        <span className="text-xs font-medium text-zinc-400">Rate</span>
                                        <span className="text-xl font-bold text-zinc-900 tracking-tight tabular-nums">₹{product.selling_price.toLocaleString("en-IN")}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {(() => {
                                            const cartItem = cartItems.find(i => i.id === product.id);
                                            if (cartItem) {
                                                return (
                                                    <div className="flex items-center bg-zinc-100 rounded-xl p-1 border border-zinc-200">
                                                        <button
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                const nextQty = cartItem.quantity - 1;
                                                                if (nextQty <= 0) {
                                                                    removeItem(product.id);
                                                                } else {
                                                                    updateQuantity(product.id, nextQty);
                                                                }
                                                            }}
                                                            className="w-11 h-11 rounded-lg hover:bg-white flex items-center justify-center transition-colors ease-house duration-150 text-zinc-600 hover:text-zinc-950 active:scale-95"
                                                            title="Decrease quantity"
                                                        >
                                                            <Minus className="w-4 h-4" />
                                                        </button>
                                                        <span className="w-8 text-center font-bold text-sm text-zinc-900 tabular-nums">{cartItem.quantity}</span>
                                                        <button
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                updateQuantity(product.id, cartItem.quantity + 1);
                                                            }}
                                                            className="w-11 h-11 rounded-lg hover:bg-white flex items-center justify-center transition-colors ease-house duration-150 text-zinc-600 hover:text-zinc-950 active:scale-95"
                                                            title="Increase quantity"
                                                        >
                                                            <Plus className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                );
                                            }
                                            return (
                                                <button
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        addItem({ id: product.id, name: product.name, price: product.selling_price, image: product.image_url || "" });
                                                    }}
                                                    className="min-h-[44px] h-11 px-5 bg-orange-600 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-zinc-900 transition-[background-color,transform] ease-house duration-150 shadow-sm whitespace-nowrap active:scale-95"
                                                >
                                                    Select part
                                                </button>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
