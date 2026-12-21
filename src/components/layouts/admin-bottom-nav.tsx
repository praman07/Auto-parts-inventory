"use client";

import Link from "@/components/ui/app-link";
import { usePathname, useSearchParams, useRouter } from "@/lib/navigation";
import { useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Box,
  Import,
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function AdminBottomNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const action = searchParams.get("action");

  const handleNavigate = (e: React.SyntheticEvent, href: string) => {
    e.preventDefault();
    if (
      typeof document !== "undefined" &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
    router.push(href);
  };

  const navItems = [
    {
      title: "Home",
      href: "/dashboard",
      icon: LayoutDashboard,
      isActive: pathname === "/dashboard",
    },
    {
      title: "Items",
      href: "/dashboard/inventory",
      icon: Package,
      isActive: pathname === "/dashboard/inventory" && !action,
    },
    {
      title: "Sale",
      href: "/dashboard/sale",
      icon: ShoppingCart,
      isActive: pathname === "/dashboard/sale",
    },
    {
      title: "Restock",
      href: "/dashboard/inventory?action=restock",
      icon: Box,
      isActive: pathname === "/dashboard/inventory" && action === "restock",
    },
    {
      title: "Stock In",
      href: "/dashboard/inventory?action=update-stock",
      icon: Import,
      isActive: pathname === "/dashboard/inventory" && action === "update-stock",
    },
  ];

  // Prefetch frequently visited routes on mount so navigation feels instant
  useEffect(() => {
    if (typeof router.prefetch === "function") {
      const routes = ["/dashboard", "/dashboard/inventory", "/dashboard/sale"];
      routes.forEach((r) => void router.prefetch(r));
    }
  }, [router]);

  return (
    <nav
      aria-label="Mobile navigation"
      className="taste-scope fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-[100] mx-auto max-w-md select-none md:hidden"
    >
      <div className="grid grid-cols-5 items-center gap-1 rounded-full border border-black/[0.08] bg-white/88 p-1.5 backdrop-blur-[12px] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.04)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onPointerDown={(e) => handleNavigate(e, item.href)}
              onClick={(e) => handleNavigate(e, item.href)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3074fe]",
                item.isActive
                  ? "text-white"
                  : "text-[#71717a] hover:bg-[#f7f7f7] hover:text-[#202020]"
              )}
            >
              {item.isActive && (
                <motion.span
                  layoutId="mobile-bottom-nav-glider"
                  transition={{
                    type: "spring",
                    stiffness: 420,
                    damping: 32,
                  }}
                  aria-hidden="true"
                  className="absolute inset-0 z-0 rounded-full"
                  style={{
                    background:
                      "linear-gradient(180deg, #4b87ff 0%, #3074fe 100%)",
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,0.32), 0 2px 6px -1px rgba(48,116,254,0.34), 0 1px 2px rgba(0,0,0,0.10)",
                  }}
                />
              )}
              <Icon
                className="relative z-10 h-4 w-4 shrink-0"
                strokeWidth={item.isActive ? 2 : 1.6}
              />
              <span className="relative z-10 whitespace-nowrap text-[10.5px] font-medium leading-tight tracking-[-0.01em]">
                {item.title}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
