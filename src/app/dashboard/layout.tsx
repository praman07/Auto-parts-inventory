"use client";

import { DashboardSidebar } from "@/components/layouts/dashboard-sidebar";
import { AdminBottomNav } from "@/components/layouts/admin-bottom-nav";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTenant } from "@/context/tenant-context";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/keyframery/sidebar";


export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, businesses, activeBusiness, loading } = useTenant();
    const pathname = usePathname();
    const router = useRouter();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

    useEffect(() => {
        // Set dashboard manifest so installed PWA launches directly into /dashboard
        let manifestLink = document.querySelector("link[rel='manifest']") as HTMLLinkElement;
        if (!manifestLink) {
            manifestLink = document.createElement("link");
            manifestLink.rel = "manifest";
            document.head.appendChild(manifestLink);
        }
        manifestLink.href = "/manifest-dashboard.json";
    }, []);

    const isPublicDashboardRoute = pathname === "/dashboard/login" || pathname === "/dashboard/onboarding";

    useEffect(() => {
        if (loading || isPublicDashboardRoute) return;
        if (!user) {
            router.replace("/dashboard/login");
            return;
        }
        if (businesses.length === 0) {
            router.replace("/dashboard/onboarding");
        }
    }, [loading, isPublicDashboardRoute, user, businesses.length, router]);

    if (isPublicDashboardRoute) {
        return <div className="bg-background min-h-screen">{children}</div>;
    }

    if (loading || !user || businesses.length === 0) {
        return <div className="min-h-screen bg-background" />;
    }

    if (activeBusiness?.status === "suspended") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-6 text-center">
                <div className="max-w-md space-y-2 rounded-[0.625rem] border p-6">
                    <h2 className="text-lg font-semibold">Business Suspended</h2>
                    <p className="text-sm text-muted-foreground">
                        Access to {activeBusiness.name} is currently suspended. Contact platform support.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <SidebarProvider
            collapsed={sidebarCollapsed}
            onCollapsedChange={setSidebarCollapsed}
            defaultCollapsed={true}
            data-motion="playful"
        >
            <DashboardSidebar />
            <SidebarInset className="flex flex-1 flex-col min-h-dvh overflow-hidden">
                <div className="flex items-center p-2 md:hidden">
                    <SidebarTrigger className="min-h-[44px] min-w-[44px]" />
                </div>
                <main className="flex-1 overflow-y-auto p-4 md:p-5 pb-28 md:pb-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    <div className="mx-auto max-w-7xl">
                        {children}
                    </div>
                </main>
                <AdminBottomNav />
            </SidebarInset>
        </SidebarProvider>
    );
}
