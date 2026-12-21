"use client";

import Link from "@/components/ui/app-link";
import { usePathname } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "@/components/layouts/nav-config";
import Image from "@/components/ui/app-image";
import { motion } from "framer-motion";
import { useTenant } from "@/context/tenant-context";
import { TasteGoldBadge } from "@/components/ui/taste-primitives";

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const { user, activeBusiness } = useTenant();

  const initials = (user?.name || "Owner")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      className={cn(
        "taste-scope relative z-30 flex w-56 flex-col border-r border-black/[0.08] bg-[#ffffff] text-[#202020]",
        className
      )}
    >
      {/* Brand Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-black/[0.08] px-4">
        <Link
          href="/dashboard"
          className="group flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#202020]"
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-[6px] bg-[#f7f7f7] outline outline-1 -outline-offset-1 outline-black/10 transition-transform duration-300 [transition-timing-function:var(--taste-spring)] group-hover:-rotate-6 group-hover:scale-105">
            <Image
              src="/logo.png"
              alt="Bhogal"
              width={20}
              height={20}
              className="h-5 w-5 object-cover"
            />
          </span>
          <span className="truncate">
            {activeBusiness?.name || "Bhogal Auto"}
          </span>
        </Link>
        <TasteGoldBadge label="Active workspace" />
      </div>

      {/* Navigation with Spring Glider */}
      <div className="relative flex-1 overflow-hidden">
        <nav className="h-full overflow-y-auto px-2.5 py-3 pb-10">
          <ul className="space-y-0.5">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li
                  key={item.href}
                  className={cn(
                    (item as { mobileHidden?: boolean }).mobileHidden &&
                      "hidden md:block"
                  )}
                >
                  <Link
                    href={item.href}
                    prefetch
                    className={cn(
                      "relative flex items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-[0.625rem] px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3074fe]",
                      isActive
                        ? "text-white"
                        : "text-[#71717a] hover:bg-[#f7f7f7] hover:text-[#202020]"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebar-nav-glider"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-[0.625rem]"
                        style={{
                          background:
                            "linear-gradient(180deg, #4b87ff 0%, #3074fe 100%)",
                          boxShadow:
                            "inset 0 1px 0 rgba(255,255,255,0.32), 0 2px 6px -1px rgba(48,116,254,0.34), 0 1px 2px rgba(0,0,0,0.10)",
                        }}
                      />
                    )}
                    <item.icon
                      className={cn(
                        "relative z-10 h-4 w-4 shrink-0 transition-colors duration-150",
                        isActive ? "text-white" : "text-[#71717a]"
                      )}
                      strokeWidth={1.6}
                    />
                    <span className="relative z-10 truncate">{item.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Progressive blur at bottom of nav list */}
        <div
          aria-hidden="true"
          className="taste-prog-blur pointer-events-none absolute inset-x-0 bottom-0 h-8"
        />
      </div>

      {/* Footer Account Pill */}
      <div className="shrink-0 border-t border-black/[0.08] p-3">
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-2.5 rounded-[0.625rem] bg-[#f7f7f7] px-2.5 py-2 transition-colors duration-150 hover:bg-[#ededef]"
        >
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white bg-gradient-to-br from-[#4b87ff] to-[#3074fe] text-[10px] font-semibold text-white shadow-sm">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium leading-tight text-[#202020]">
              {user?.name || "Owner"}
            </p>
            <p className="truncate text-[10.5px] text-[#71717a]">
              {user?.email || "Workshop Account"}
            </p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
