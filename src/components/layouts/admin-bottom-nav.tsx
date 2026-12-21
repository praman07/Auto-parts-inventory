"use client";

import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { Home, ShoppingCart, Package, Boxes, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminBottomNavProps {
  onOpenMore?: () => void;
}

export function AdminBottomNav({ onOpenMore }: AdminBottomNavProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const tabs = [
    { title: "Home", href: "/dashboard", icon: Home },
    { title: "Sales", href: "/dashboard/sale", icon: ShoppingCart },
    { title: "Products", href: "/dashboard/inventory", icon: Package },
    { title: "Stock", href: "/dashboard/stock", icon: Boxes },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.2 : 1.75} />
              <span className="truncate">{tab.title}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMore}
          aria-label="More menu"
          className="flex min-h-[56px] cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        >
          <Menu className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          <span className="truncate">More</span>
        </button>
      </div>
    </nav>
  );
}
