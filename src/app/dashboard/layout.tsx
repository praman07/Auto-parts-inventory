"use client";

import { Sidebar } from "@/components/layouts/sidebar";
import { AdminHeader } from "@/components/layouts/admin-header";
import { AdminBottomNav } from "@/components/layouts/admin-bottom-nav";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePathname, useRouter } from "next/navigation";
import { useTenant } from "@/context/tenant-context";

import { DashboardInstallBanner } from "@/components/dashboard/dashboard-install-banner";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { user, businesses, activeBusiness, loading } = useTenant();
    const pathname = usePathname();
    const router = useRouter();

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
        <div className="flex h-screen overflow-hidden bg-background dark:bg-gradient-to-br dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
            {/* Sidebar - Desktop */}
            <Sidebar className="hidden md:flex flex-shrink-0" />

            {/* Mobile Sidebar (Drawer) */}
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetContent side="left" className="p-0 w-52 bg-background dark:bg-zinc-950 border-border dark:border-white/[0.06]">
                    <SheetTitle className="sr-only">Dashboard Navigation</SheetTitle>
                    <Sidebar className="flex w-full h-full" />
                </SheetContent>
            </Sheet>

            {/* Main Content Area */}
            <div className="flex flex-1 flex-col overflow-hidden">
                <AdminHeader onMenuToggle={() => setIsMobileMenuOpen(true)} />
                <main className="flex-1 overflow-y-auto p-4 md:p-5 pb-28 md:pb-5">
                    <div className="mx-auto max-w-7xl animate-fade-in-up">
                        <DashboardInstallBanner />
                        {children}
                    </div>
                </main>
                <AdminBottomNav />
            </div>
        </div>
    );
}
