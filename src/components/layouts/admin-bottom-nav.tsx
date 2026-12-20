"use client";

import { useState, useEffect } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Box, Import } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTab } from "@/components/keyframery/tabs";

export function AdminBottomNav() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const router = useRouter();
    const action = searchParams.get("action");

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

    const routeValue =
        navItems.find((item) => item.isActive)?.href ?? "/dashboard";
    const [pendingValue, setPendingValue] = useState<string | null>(null);

    useEffect(() => {
        setPendingValue(null);
    }, [pathname, action]);

    const activeValue = pendingValue ?? routeValue;

    return (
        <nav
            data-motion="playful"
            aria-label="Mobile dashboard navigation"
            style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
            className="md:hidden fixed bottom-3 left-3 right-3 mx-auto max-w-md z-[100] select-none"
        >
            <Tabs
                value={activeValue}
                onValueChange={(value) => {
                    if (typeof value === "string") {
                        setPendingValue(value);
                        router.push(value);
                    }
                }}
                className="w-full"
            >
                <TabsList
                    aria-label="Dashboard navigation"
                    className="grid grid-cols-5 w-full rounded-2xl bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border border-zinc-200 dark:border-white/[0.08] shadow-2xl p-1.5 gap-1 h-auto overflow-visible"
                >
                    {navItems.map((item) => {
                        const Icon = item.icon;

                        if (item.isCenter) {
                            return (
                                <TabsTab
                                    key={item.href}
                                    value={item.href}
                                    className="w-full h-auto py-1.5 px-1 text-center rounded-xl overflow-visible outline-none focus-visible:outline-none"
                                >
                                    <div className="flex flex-col items-center justify-center gap-0.5 w-full">
                                        <div
                                            className={cn(
                                                "w-9 h-9 rounded-full flex items-center justify-center shadow-sm border transition-[transform,background-color,color,border-color] ease-pop duration-300",
                                                item.isActive
                                                    ? "bg-orange-500 border-orange-400 text-white shadow-orange-500/20"
                                                    : "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-800 dark:border-white/90"
                                            )}
                                        >
                                            <Icon className="w-5 h-5 stroke-[2.2px]" />
                                        </div>
                                        <span
                                            className={cn(
                                                "text-[9px] font-extrabold tracking-wide uppercase mt-0.5",
                                                item.isActive
                                                    ? "text-orange-600 dark:text-orange-500"
                                                    : "text-zinc-500 dark:text-white/40"
                                            )}
                                        >
                                            {item.title}
                                        </span>
                                    </div>
                                </TabsTab>
                            );
                        }

                        return (
                            <TabsTab
                                key={item.href}
                                value={item.href}
                                className={cn(
                                    "w-full h-auto py-2 px-1 text-center rounded-xl outline-none focus-visible:outline-none",
                                    item.isActive
                                        ? "text-orange-600 dark:text-orange-500"
                                        : "text-zinc-500 dark:text-white/40"
                                )}
                            >
                                <div className="flex flex-col items-center justify-center gap-0.5 w-full">
                                    <Icon
                                        className={cn(
                                            "w-5 h-5",
                                            item.isActive ? "stroke-[2.2px]" : "stroke-[1.8px]"
                                        )}
                                    />
                                    <span
                                        className={cn(
                                            "text-[9px] font-extrabold tracking-wide uppercase",
                                            item.isActive
                                                ? "text-orange-600 dark:text-orange-500"
                                                : "text-zinc-500/80 dark:text-white/35"
                                        )}
                                    >
                                        {item.title}
                                    </span>
                                </div>
                            </TabsTab>
                        );
                    })}
                </TabsList>
            </Tabs>
        </nav>
    );
}
