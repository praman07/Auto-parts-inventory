"use client";

import { Sidebar } from "@/components/layouts/sidebar";
import { AdminHeader } from "@/components/layouts/admin-header";
import { AdminBottomNav } from "@/components/layouts/admin-bottom-nav";
import { useState, useEffect } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { usePathname, useRouter } from "next/navigation";

import { DashboardInstallBanner } from "@/components/dashboard/dashboard-install-banner";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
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

    useEffect(() => {
        if (pathname === '/dashboard/login') {
            setIsAuthenticated(true);
            return;
        }

        const auth = sessionStorage.getItem("admin_auth");
        if (auth === "true") {
            setIsAuthenticated(true);
        } else {
            setIsAuthenticated(false);
            router.replace("/dashboard/login");
        }
    }, [pathname, router]);

    if (isAuthenticated === null) return <div className="min-h-screen bg-background" />;

    if (pathname === '/dashboard/login') {
        return <div className="bg-background min-h-screen">{children}</div>;
    }

    if (!isAuthenticated) return null;

    return (
        <div className="flex h-screen overflow-hidden bg-background dark:bg-gradient-to-br dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
            {/* Sidebar - Desktop */}
            <Sidebar className="hidden md:flex flex-shrink-0" />

            {/* Mobile Sidebar (Drawer) */}
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetContent side="left" className="p-0 w-52 bg-background dark:bg-zinc-950 border-border dark:border-white/[0.06]">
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
