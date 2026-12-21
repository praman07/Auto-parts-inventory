"use client";

import { Menu, Home, Search, Bell, Monitor, Radio, Cpu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { CommandPalette } from "@/components/layouts/command-palette";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { useTenant } from "@/context/tenant-context";
import { SyncStatusBadge } from "@/components/offline/sync-status-badge";

const pageTitles: Record<string, string> = {
    "/dashboard": "Dashboard",
    "/dashboard/sale": "Quick Sale",
    "/dashboard/orders": "Sales History",
    "/dashboard/inventory": "Inventory",
    "/dashboard/stock": "Stock Movements",
    "/dashboard/suppliers": "Suppliers",
    "/dashboard/customers": "Customers",
    "/dashboard/appointments": "Appointments",
    "/dashboard/reports": "Reports",
    "/dashboard/settings": "Settings",
    "/dashboard/profile": "Profile",
    "/dashboard/gate": "Admin Login",
};

interface AdminHeaderProps {
    onMenuToggle: () => void;
}

export function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
    const [openCommand, setOpenCommand] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const { user, businesses, activeBusiness, switchBusiness, logout } = useTenant();
    const title = pageTitles[pathname] || "Dashboard";

    return (
        <>
            <header className="h-11 border-b border-zinc-200 dark:border-white/[0.06] bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl flex items-center justify-between px-4 shrink-0 z-30 sticky top-0">
                <div className="flex items-center gap-3">
                    {/* Mobile menu toggle */}
                    <button
                        className="md:hidden p-1.5 text-zinc-500 dark:text-white/40 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.04] rounded-lg transition-colors"
                        onClick={onMenuToggle}
                    >
                        <Menu className="h-4 w-4" strokeWidth={1.5} />
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-zinc-900 dark:text-white/90 tracking-tight leading-none">{title}</span>
                            <div className="md:flex hidden items-center gap-1.5 mt-0.5">
                                <div className="w-1 h-1 rounded-full bg-emerald-500" />
                                <span className="text-[9px] uppercase tracking-wider text-zinc-500 dark:text-white/25 font-bold">Live System</span>
                            </div>
                        </div>

                        {/* Search on Dashboard */}
                        <div className="h-4 w-px bg-zinc-200 dark:bg-white/[0.06] mx-2 hidden md:block" />

                        <button
                            className="hidden md:flex items-center gap-2 h-7 px-3 text-[10px] text-zinc-500 dark:text-white/25 bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.06] rounded-lg hover:bg-zinc-200 dark:hover:bg-white/[0.06] transition-colors w-40 lg:w-48 group"
                            onClick={() => setOpenCommand(true)}
                        >
                            <Search className="h-3 w-3 group-hover:text-orange-500/50 transition-colors" strokeWidth={1.5} />
                            <span>Quick search</span>
                            <kbd className="ml-auto text-[8px] text-zinc-400 dark:text-white/10 font-mono">⌘K</kbd>
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-1.5">
                    {/* System Status Indicators */}
                    <div className="hidden lg:flex items-center gap-3 px-3 mr-2 py-1 rounded-full bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.04]">
                        <Cpu className="w-3 h-3 text-zinc-400 dark:text-white/20" />
                        <div className="flex gap-1">
                            {[1, 2, 3, 4].map(i => <div key={i} className="w-1 h-2 rounded-full bg-emerald-500/40" />)}
                        </div>
                    </div>



                    <div className="h-7 w-px bg-zinc-200 dark:bg-white/[0.06] mx-1" />

                    <SyncStatusBadge />

                    <ThemeToggle />

                    <Link href="/">
                        <button className="p-1.5 text-zinc-500 dark:text-white/25 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.04] rounded-md transition-colors" title="Visit Website">
                            <Home className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                    </Link>

                    <div className="h-7 w-px bg-zinc-200 dark:bg-white/[0.06] mx-1" />

                    <div className="flex items-center gap-2 pl-1 select-none">
                        {businesses.length > 0 && (
                            <select
                                aria-label="Active business"
                                value={activeBusiness?.id ?? ""}
                                onChange={(e) => switchBusiness(e.target.value)}
                                className="h-7 max-w-[140px] rounded-md border border-zinc-200 dark:border-white/[0.08] bg-transparent px-2 text-[10px] font-medium"
                            >
                                {businesses.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}{b.status === "suspended" ? " (Suspended)" : ""}
                                    </option>
                                ))}
                            </select>
                        )}
                        <div className="flex flex-col items-end">
                            <span className="text-[9px] font-bold text-zinc-500 dark:text-white/40 uppercase tracking-wider leading-none">
                                {activeBusiness?.role_id?.replace("role_", "") ?? "User"}
                            </span>
                            <span className="text-[10px] font-bold text-zinc-800 dark:text-white/70">
                                {user?.name ?? "Account"}
                            </span>
                        </div>
                        <button
                            onClick={async () => {
                                await logout();
                                router.replace("/dashboard/login");
                            }}
                            className="p-1.5 text-zinc-500 dark:text-white/25 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.04] rounded-md transition-colors"
                            title="Sign out"
                        >
                            <LogOut className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                    </div>
                </div>
            </header>

            <CommandPalette open={openCommand} setOpen={setOpenCommand} />
        </>
    );
}
