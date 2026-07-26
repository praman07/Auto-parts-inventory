"use client";

import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Box, Import } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminBottomNav() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const router = useRouter();
    const action = searchParams.get("action");

    const handleNavigate = (e: React.SyntheticEvent, href: string) => {
        e.preventDefault();
        if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        router.push(href);
    };

    const navItems = [
        {
            title: "Dashboard",
            href: "/dashboard",
            icon: LayoutDashboard,
            isActive: pathname === "/dashboard",
        },
        {
            title: "Inventory",
            href: "/dashboard/inventory",
            icon: Package,
            isActive: pathname === "/dashboard/inventory" && !action,
        },
        {
            title: "Quick Sale",
            href: "/dashboard/sale",
            icon: ShoppingCart,
            isActive: pathname === "/dashboard/sale",
            isCenter: true,
        },
        {
            title: "Restock",
            href: "/dashboard/inventory?action=restock",
            icon: Box,
            isActive: pathname === "/dashboard/inventory" && action === "restock",
        },
        {
            title: "Arrivals",
            href: "/dashboard/inventory?action=update-stock",
            icon: Import,
            isActive: pathname === "/dashboard/inventory" && action === "update-stock",
        },
    ];

    return (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[100] bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-200 dark:border-white/[0.08] shadow-2xl select-none">
            <div className="grid grid-cols-5 w-full items-stretch justify-items-stretch">
                {navItems.map((item) => {
                    const Icon = item.icon;

                    if (item.isCenter) {
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onPointerDown={(e) => handleNavigate(e, item.href)}
                                onClick={(e) => handleNavigate(e, item.href)}
                                className="flex flex-col items-center justify-center w-full h-full pt-1 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] text-center transition-all active:scale-95 relative"
                            >
                                <div className={cn(
                                    "w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all border -mt-2",
                                    item.isActive
                                        ? "bg-orange-500 border-orange-400 text-white shadow-orange-500/20"
                                        : "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-800 dark:border-white/90"
                                )}>
                                    <Icon className="w-5 h-5 stroke-[2.2px]" />
                                </div>
                                <span className={cn(
                                    "text-[9px] font-extrabold tracking-wide uppercase mt-0.5",
                                    item.isActive ? "text-orange-600 dark:text-orange-500" : "text-zinc-500 dark:text-white/40"
                                )}>
                                    {item.title}
                                </span>
                            </Link>
                        );
                    }

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onPointerDown={(e) => handleNavigate(e, item.href)}
                            onClick={(e) => handleNavigate(e, item.href)}
                            className={cn(
                                "flex flex-col items-center justify-center w-full h-full pt-2.5 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] gap-0.5 text-center transition-all active:scale-95",
                                item.isActive ? "text-orange-600 dark:text-orange-500 bg-zinc-100/50 dark:bg-white/[0.03]" : "text-zinc-500 dark:text-white/40"
                            )}
                        >
                            <Icon className={cn("w-5 h-5", item.isActive ? "stroke-[2.2px]" : "stroke-[1.8px]")} />
                            <span className={cn(
                                "text-[9px] font-extrabold tracking-wide uppercase",
                                item.isActive ? "text-orange-600 dark:text-orange-500" : "text-zinc-500/80 dark:text-white/35"
                            )}>
                                {item.title}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
