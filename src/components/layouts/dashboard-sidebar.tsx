"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    ClipboardList,
    Users,
    Truck,
    CalendarCheck,
    BarChart3,
    Settings,
    LogOut,
    Sun,
    Moon,
    Wrench,
} from "lucide-react";
import { useTheme } from "next-themes";
import { signOut } from "@/lib/auth-client";
import { useTenant } from "@/context/tenant-context";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/keyframery/sidebar";

const NAV_ITEMS = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/sale", label: "Quick Sale", icon: ShoppingCart },
    { href: "/dashboard/inventory", label: "Inventory", icon: Package },
    { href: "/dashboard/orders", label: "Orders", icon: ClipboardList },
    { href: "/dashboard/customers", label: "Customers", icon: Users },
    { href: "/dashboard/suppliers", label: "Suppliers", icon: Truck },
    { href: "/dashboard/appointments", label: "Appointments", icon: CalendarCheck },
    { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardSidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const { theme, setTheme } = useTheme();
    const { activeBusiness } = useTenant();

    const handleSignOut = async () => {
        await signOut();
        router.replace("/dashboard/login");
    };

    return (
        <Sidebar data-motion="playful">
            <SidebarHeader className="flex items-center justify-end gap-2 px-3 py-3">
                <SidebarTrigger className="min-h-[36px] min-w-[36px]" />
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Workspace</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {NAV_ITEMS.map((item) => {
                                const Icon = item.icon;
                                const active =
                                    item.href === "/dashboard"
                                        ? pathname === "/dashboard"
                                        : pathname.startsWith(item.href);
                                return (
                                    <SidebarMenuItem key={item.href}>
                                        <SidebarMenuButton
                                            isActive={active}
                                            onClick={() => router.push(item.href)}
                                            className="min-h-[44px]"
                                        >
                                            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                                            <SidebarLabel>{item.label}</SidebarLabel>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="p-2 space-y-1">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                            className="min-h-[44px]"
                        >
                            {theme === "dark" ? (
                                <Sun className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                            ) : (
                                <Moon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                            )}
                            <SidebarLabel>{theme === "dark" ? "Light mode" : "Dark mode"}</SidebarLabel>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={handleSignOut} className="min-h-[44px]">
                            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                            <SidebarLabel>Sign out</SidebarLabel>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <Link href="/dashboard" className="flex items-center gap-2 min-w-0 px-2 py-2 rounded-lg hover:bg-accent/60 transition-colors">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-white">
                        <Wrench className="h-4 w-4" strokeWidth={1.5} />
                    </div>
                    <SidebarLabel className="truncate font-semibold text-sm">
                        {activeBusiness?.name || "Bhogal Auto"}
                    </SidebarLabel>
                </Link>
            </SidebarFooter>
        </Sidebar>
    );
}
