"use client";

import { motion, LayoutGroup } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { Home, ShoppingCart, Package, ScanBarcode, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { activeNavHref } from "./nav-config";
import { prefetchRoute } from "@/lib/prefetch";
import { useTenant } from "@/context/tenant-context";

interface AdminBottomNavProps {
  onOpenMore?: () => void;
}

const tabs = [
  { title: "Home", href: "/dashboard", icon: Home },
  { title: "Sales", href: "/dashboard/sale", icon: ShoppingCart },
  { title: "Scan", href: "/dashboard/stock/scan", icon: ScanBarcode, focal: true },
  { title: "Products", href: "/dashboard/inventory", icon: Package },
];

export function AdminBottomNav({ onOpenMore }: AdminBottomNavProps) {
  const pathname = usePathname();
  const qc = useQueryClient();
  const { activeBusiness } = useTenant();
  const active = activeNavHref(pathname);
  const inTabs = tabs.some((t) => t.href === active);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border/60 bg-background/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl md:hidden"
    >
      <LayoutGroup id="bottom-nav">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = active === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                prefetch
                onTouchStart={() => prefetchRoute(qc, activeBusiness?.id, tab.href)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium outline-none transition-colors focus-visible:bg-muted",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-dot"
                    className="absolute top-0 h-[2px] w-8 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 520, damping: 40 }}
                    aria-hidden
                  />
                )}
                <span
                  className={cn(
                    "grid place-items-center transition-transform duration-150 active:scale-90",
                    tab.focal && "h-8 w-8 rounded-full bg-primary text-primary-foreground"
                  )}
                >
                  <Icon className={tab.focal ? "h-4 w-4" : "h-5 w-5"} strokeWidth={isActive ? 2.2 : 1.75} />
                </span>
                <span className="truncate">{tab.title}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={onOpenMore}
            aria-label="More menu"
            className={cn(
              "relative flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium outline-none transition-colors focus-visible:bg-muted",
              !inTabs && active ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {!inTabs && active && (
              <motion.span
                layoutId="bottom-nav-dot"
                className="absolute top-0 h-[2px] w-8 rounded-full bg-primary"
                aria-hidden
              />
            )}
            <Menu className="h-5 w-5 shrink-0" strokeWidth={1.75} />
            <span className="truncate">More</span>
          </button>
        </div>
      </LayoutGroup>
    </nav>
  );
}
