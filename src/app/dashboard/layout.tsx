"use client";

import { Sidebar } from "@/components/layouts/sidebar";
import { AdminHeader } from "@/components/layouts/admin-header";
import { AdminBottomNav } from "@/components/layouts/admin-bottom-nav";
import { useState, useEffect } from "react";
import { MotionConfig, motion } from "framer-motion";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePathname, useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { DashboardInstallBanner } from "@/components/dashboard/dashboard-install-banner";

/**
 * The one persistent dashboard shell. Sidebar, header and mobile nav are
 * mounted once here and never swapped out: auth/tenant loading only affects
 * the content slot, so navigating between screens (or re-validating the
 * session) can no longer make the navbar disappear.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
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

  // Close the drawer whenever the route changes (e.g. via command palette).
  useEffect(() => setIsMobileMenuOpen(false), [pathname]);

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

  const ready = !loading && !!user && businesses.length > 0;
  const suspended = activeBusiness?.status === "suspended";

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
        <a
          href="#dashboard-main"
          className="sr-only z-[100] rounded-[0.625rem] bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>

        <Sidebar className="hidden shrink-0 md:flex" layoutGroup="sidebar-desktop" />

        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetContent side="left" className="w-72 border-e border-border bg-card p-0">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <Sidebar
              className="flex h-full w-full border-e-0"
              layoutGroup="sidebar-drawer"
              onNavigate={() => setIsMobileMenuOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <AdminHeader onMenuToggle={() => setIsMobileMenuOpen(true)} />
          <main
            id="dashboard-main"
            tabIndex={-1}
            className="flex-1 scroll-pt-14 overflow-y-auto overflow-x-hidden px-4 pb-28 pt-4 outline-none md:px-8 md:pb-12 md:pt-6 lg:px-12"
          >
            <div className="mx-auto w-full min-w-0 max-w-6xl">
              {!ready ? (
                <ContentSkeleton />
              ) : suspended ? (
                <SuspendedNotice name={activeBusiness?.name ?? "This business"} />
              ) : (
                <>
                  {pathname === "/dashboard" && <DashboardInstallBanner />}
                  {/* Enter-only transition: <Outlet/> already renders the new
                      route, so an exit animation would fade out the wrong page. */}
                  <motion.div
                    key={pathname}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                  >
                    {children}
                  </motion.div>
                </>
              )}
            </div>
          </main>
          <AdminBottomNav onOpenMore={() => setIsMobileMenuOpen(true)} />
        </div>
      </div>
    </MotionConfig>
  );
}

function ContentSkeleton() {
  return (
    <div className="space-y-10 pt-2" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <div className="h-7 w-56 animate-pulse rounded-[0.625rem] bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-[0.625rem] bg-muted/70" />
      </div>
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="h-48 animate-pulse rounded-[0.75rem] bg-muted/70" />
        <div className="h-48 animate-pulse rounded-[0.75rem] bg-muted/50" />
      </div>
    </div>
  );
}

function SuspendedNotice({ name }: { name: string }) {
  return (
    <div className="mx-auto mt-16 max-w-md space-y-2 text-center">
      <h2 className="text-[20px] font-semibold text-foreground">Business suspended</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        Access to {name} is currently suspended. Contact platform support.
      </p>
    </div>
  );
}
