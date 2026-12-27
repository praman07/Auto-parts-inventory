"use client";

import { useEffect } from "react";
import { LayoutGroup } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { primaryNavItems, moreNavItems, activeNavHref } from "@/components/layouts/nav-config";
import { SidebarNavLink } from "@/components/layouts/nav-link";
import Image from "@/components/ui/app-image";
import { useTenant } from "@/context/tenant-context";
import { prefetchOnIdle } from "@/lib/prefetch";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
  /** Distinct per instance so desktop + drawer gliders don't fight. */
  layoutGroup?: string;
}

export function Sidebar({ className, onNavigate, layoutGroup = "sidebar" }: SidebarProps) {
  const pathname = usePathname();
  const qc = useQueryClient();
  const { user, activeBusiness } = useTenant();
  const active = activeNavHref(pathname);

  // Warm the screens people open most right after landing.
  useEffect(
    () =>
      prefetchOnIdle(qc, activeBusiness?.id, [
        "/dashboard",
        "/dashboard/inventory",
        "/dashboard/stock",
      ]),
    [qc, activeBusiness?.id]
  );

  const initials = (user?.name || "Owner")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      aria-label="Sidebar navigation"
      className={cn(
        "relative z-30 flex w-60 flex-col border-e border-border/60 bg-card text-card-foreground",
        className
      )}
    >
      <div className="flex h-14 shrink-0 items-center px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[0.625rem] text-[15px] font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-[0.5rem] border border-border/60 bg-muted">
            <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-cover" />
          </span>
          <span className="truncate" title={activeBusiness?.name}>
            {activeBusiness?.name || "Bhogal Auto"}
          </span>
        </Link>
      </div>

      <LayoutGroup id={layoutGroup}>
        <nav className="flex-1 space-y-7 overflow-y-auto px-3 pb-4 pt-3">
          <ul className="space-y-0.5">
            {primaryNavItems.map((item) => (
              <li key={item.href}>
                <SidebarNavLink
                  item={item}
                  active={active === item.href}
                  layoutGroup={layoutGroup}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>

          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
              More
            </p>
            <ul className="space-y-0.5">
              {moreNavItems.map((item) => (
                <li key={item.href}>
                  <SidebarNavLink
                    item={item}
                    active={active === item.href}
                    layoutGroup={layoutGroup}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </LayoutGroup>

      <div className="shrink-0 p-3">
        <Link
          href="/dashboard/profile"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-3 rounded-[0.625rem] px-2 py-1.5 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border/60 bg-muted text-[12px] font-semibold text-foreground">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-foreground">{user?.name || "Owner"}</p>
            <p className="truncate text-[12px] text-muted-foreground">{user?.email || "Account"}</p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
