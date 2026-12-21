"use client";

import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { Home, ShoppingBag, Wrench, ShoppingCart, Phone } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function BottomNav() {
    const pathname = usePathname();
    const { totalItems } = useCart();
    const [showContactModal, setShowContactModal] = useState(false);

    const navItems = [
        {
            title: "Home",
            href: "/",
            icon: Home,
        },
        {
            title: "Spares",
            href: "/shop",
            icon: ShoppingBag,
        },
        {
            title: "Book",
            href: "/book",
            icon: Wrench,
        },
        {
            title: "Cart",
            href: "/cart",
            icon: ShoppingCart,
            badge: totalItems,
        },
    ];

    return (
        <>
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t border-white/[0.08] shadow-2xl select-none">
                <div className="grid grid-cols-5 w-full items-stretch justify-items-stretch">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex flex-col items-center justify-center w-full h-full pt-2.5 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] gap-1 text-center transition-all active:scale-95",
                                    isActive ? "text-orange-500 bg-white/[0.03]" : "text-white/40"
                                )}
                            >
                                <div className="relative">
                                    <Icon className={cn("w-5.5 h-5.5", isActive ? "stroke-[2.5px]" : "stroke-[1.8px]")} />
                                    {item.badge !== undefined && item.badge > 0 && (
                                        <span className="absolute -top-1.5 -right-3 min-w-[16px] h-[16px] bg-orange-600 text-white text-[9px] font-black rounded-full flex items-center justify-center px-1 ring-2 ring-zinc-950">
                                            {item.badge}
                                        </span>
                                    )}
                                </div>
                                <span className={cn("text-[9px] font-extrabold tracking-wide uppercase", isActive ? "text-orange-500 font-black" : "text-white/45")}>
                                    {item.title}
                                </span>
                            </Link>
                        );
                    })}

                    {/* Support Button (Boomer-friendly Quick Call) */}
                    <button
                        onClick={() => setShowContactModal(true)}
                        className="flex flex-col items-center justify-center w-full h-full pt-2.5 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] gap-1 text-center transition-all text-white/40 active:scale-95"
                    >
                        <div className="w-8 h-8 rounded-full bg-orange-600/10 border border-orange-500/20 flex items-center justify-center text-orange-500">
                            <Phone className="w-4 h-4 stroke-[2.2px]" />
                        </div>
                        <span className="text-[9px] font-extrabold tracking-wide uppercase text-orange-500 font-black">
                            Call Us
                        </span>
                    </button>
                </div>
            </nav>

            {/* Quick Contact Modal */}
            <AnimatePresence>
                {showContactModal && (
                    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 bg-black/60 backdrop-blur-sm md:hidden">
                        <motion.div
                            initial={{ y: 200, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: 200, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 220 }}
                            className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6"
                        >
                            <div className="text-center space-y-2">
                                <div className="w-12 h-12 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 mx-auto">
                                    <Phone className="w-6 h-6" />
                                </div>
                                <h3 className="text-xl font-black text-white italic">Need Help booking?</h3>
                                <p className="text-zinc-400 text-xs font-medium">Talk directly to our auto mechanics for instant support and booking inquiries.</p>
                            </div>

                            <div className="space-y-3">
                                <a
                                    href="tel:+919876543210"
                                    className="flex items-center justify-center gap-3 h-14 w-full bg-orange-600 hover:bg-orange-500 text-white rounded-2xl text-sm font-black transition-all active:scale-95 shadow-lg shadow-orange-600/20"
                                >
                                    <Phone className="w-4 h-4" />
                                    Call +91 98765 43210
                                </a>
                                <button
                                    onClick={() => setShowContactModal(false)}
                                    className="h-14 w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 rounded-2xl text-xs font-extrabold tracking-wider uppercase transition-colors"
                                >
                                    Go Back
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
