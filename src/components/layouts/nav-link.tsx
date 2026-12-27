"use client";

import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/app-link";
import { cn } from "@/lib/utils";
import { prefetchRoute } from "@/lib/prefetch";
import { useTenant } from "@/context/tenant-context";
import type { NavItem } from "./nav-config";

/**
 * Sidebar link. The active background is a single shared-layout element
 * (`layoutId`) that glides between items instead of jumping. Hover, focus and
 * touch start prefetch the destination's data.
 */
export function SidebarNavLink({
  item,
  active,
  layoutGroup,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  layoutGroup: string;
  onNavigate?: () => void;
}) {
  const qc = useQueryClient();
  const { activeBusiness } = useTenant();
  const Icon = item.icon;
  const warm = () => prefetchRoute(qc, activeBusiness?.id, item.href);

  return (
    <Link
      href={item.href}
      prefetch
      onClick={onNavigate}
      onMouseEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-[40px] items-center gap-3 rounded-[0.625rem] px-3 text-[14px] font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40",
        active ? "text-primary-foreground" : "text-foreground/70 hover:bg-muted/60 hover:text-foreground"
      )}
    >
      {active && (
        <motion.span
          layoutId={`${layoutGroup}-active`}
          className="absolute inset-0 rounded-[0.625rem] bg-primary"
          transition={{ type: "spring", stiffness: 520, damping: 40, mass: 0.7 }}
          aria-hidden
        />
      )}
      <Icon
        className="relative h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-active:scale-90"
        strokeWidth={1.75}
      />
      <span className="relative truncate">{item.title}</span>
    </Link>
  );
}
