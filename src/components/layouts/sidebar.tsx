"use client";

import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { primaryNavItems, moreNavItems } from "@/components/layouts/nav-config";
import Image from "@/components/ui/app-image";
import { useTenant } from "@/context/tenant-context";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { user, activeBusiness } = useTenant();

  const initials = (user?.name || "Owner")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isRouteActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      aria-label="Sidebar navigation"
      className={cn(
        "relative z-30 flex w-60 flex-col border-e border-border bg-card text-card-foreground",
        className
      )}
    >
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-[15px] font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-[0.5rem] border border-border bg-muted">
            <Image
              src="/logo.png"
              alt="Logo"
              width={28}
              height={28}
              className="h-7 w-7 object-cover"
            />
          </span>
          <span className="truncate">
            {activeBusiness?.name || "Bhogal Auto"}
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
            Main
          </p>
          <ul className="space-y-1">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-[0.625rem] px-3 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
            More
          </p>
          <ul className="space-y-1">
            {moreNavItems.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-[0.625rem] px-3 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground/80 hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{item.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="shrink-0 border-t border-border p-3">
        <Link
          href="/dashboard/profile"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-3 rounded-[0.625rem] px-2 py-1.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-muted text-[12px] font-semibold text-foreground">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-foreground">
              {user?.name || "Owner"}
            </p>
            <p className="truncate text-[12px] text-muted-foreground">
              {user?.email || "Account"}
            </p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
