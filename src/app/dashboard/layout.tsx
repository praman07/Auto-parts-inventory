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
    return <div className="min-h-screen bg-[#ffffff] text-[#202020]">{children}</div>;
  }

  if (loading || !user || businesses.length === 0) {
    return <div className="min-h-screen bg-[#ffffff]" />;
  }

  if (activeBusiness?.status === "suspended") {
    return (
      <div className="taste-scope flex min-h-screen items-center justify-center bg-[#ffffff] p-6 text-center">
        <div className="taste-card max-w-md space-y-2 p-6">
          <h2 className="text-[17px] font-medium tracking-[-0.015em] text-[#202020]">
            Business Suspended
          </h2>
          <p className="text-[13.5px] leading-[1.5] text-[#71717a]">
            Access to {activeBusiness.name} is currently suspended. Contact platform support.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="taste-scope flex h-screen overflow-hidden bg-[#ffffff] text-[#202020]">
      {/* Sidebar - Desktop */}
      <Sidebar className="hidden shrink-0 md:flex" />

      {/* Mobile Sidebar (Drawer) */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent
          side="left"
          className="w-56 border-black/[0.08] bg-[#ffffff] p-0"
        >
          <SheetTitle className="sr-only">Dashboard Navigation</SheetTitle>
          <Sidebar className="flex h-full w-full" />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#ffffff]">
        <AdminHeader onMenuToggle={() => setIsMobileMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-10">
          <div className="mx-auto max-w-6xl">
            <DashboardInstallBanner />
            {children}
          </div>
        </main>
        <AdminBottomNav />
      </div>
    </div>
  );
}
