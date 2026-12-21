"use client";

import { Sidebar } from "@/components/layouts/sidebar";
import { AdminHeader } from "@/components/layouts/admin-header";
import { AdminBottomNav } from "@/components/layouts/admin-bottom-nav";
import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePathname, useRouter } from "@/lib/navigation";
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
    let manifestLink = document.querySelector("link[rel='manifest']") as HTMLLinkElement;
    if (!manifestLink) {
      manifestLink = document.createElement("link");
      manifestLink.rel = "manifest";
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = "/manifest-dashboard.json";
  }, []);

  const isPublicDashboardRoute =
    pathname === "/dashboard/login" || pathname === "/dashboard/onboarding";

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
    return <div className="min-h-dvh bg-background text-foreground">{children}</div>;
  }

  if (loading || !user || businesses.length === 0) {
    return (
      <div className="flex h-dvh w-full bg-background text-foreground">
        <div className="hidden w-60 shrink-0 border-e border-border bg-card p-4 md:block">
          <div className="h-8 w-36 animate-pulse rounded-[0.625rem] bg-muted" />
          <div className="mt-6 space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 w-full animate-pulse rounded-[0.625rem] bg-muted/70" />
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="h-14 border-b border-border bg-background px-6" />
          <div className="flex-1 space-y-4 p-6">
            <div className="h-8 w-48 animate-pulse rounded-[0.625rem] bg-muted" />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-[0.75rem] bg-muted/70" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeBusiness?.status === "suspended") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-center">
        <div className="max-w-md space-y-2 rounded-[0.75rem] border border-border bg-card p-6">
          <h2 className="text-[20px] font-semibold text-foreground">
            Business Suspended
          </h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Access to {activeBusiness.name} is currently suspended. Contact platform support.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <Sidebar className="hidden shrink-0 md:flex" />

      {/* Mobile More / Navigation Drawer */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-72 border-e border-border bg-card p-0"
        >
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <Sidebar
            className="flex h-full w-full border-e-0"
            onNavigate={() => setIsMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminHeader onMenuToggle={() => setIsMobileMenuOpen(true)} />
        <main className="flex-1 scroll-pt-14 overflow-y-auto px-4 py-5 pb-28 md:px-6 md:py-6 md:pb-10 lg:px-8">
          <div className="mx-auto w-full min-w-0 max-w-6xl">
            <DashboardInstallBanner />
            {children}
          </div>
        </main>
        <AdminBottomNav onOpenMore={() => setIsMobileMenuOpen(true)} />
      </div>
    </div>
  );
}
