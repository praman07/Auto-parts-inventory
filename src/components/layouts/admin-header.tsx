"use client";

import { Menu, Search, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/app-link";
import { CommandPalette } from "@/components/layouts/command-palette";
import { usePathname, useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { SyncStatusBadge } from "@/components/offline/sync-status-badge";
import { titleForPath } from "@/components/layouts/nav-config";
import { prefetchRoute } from "@/lib/prefetch";
import { cn } from "@/lib/utils";

interface AdminHeaderProps {
  onMenuToggle: () => void;
}

const iconBtn =
  "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-[0.625rem] text-foreground/80 outline-none transition-[background-color,transform] duration-150 hover:bg-muted active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/40";

export function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const [openCommand, setOpenCommand] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const { businesses, activeBusiness, switchBusiness } = useTenant();
  const title = titleForPath(pathname);
  const onAssistant = pathname.startsWith("/dashboard/assistant");

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 bg-background/85 px-4 backdrop-blur-xl md:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" aria-label="Open navigation menu" onClick={onMenuToggle} className={cn(iconBtn, "md:hidden")}>
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          {/* Title cross-fades on route change instead of popping. */}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={title}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className="truncate text-[16px] font-semibold tracking-[-0.01em] text-foreground"
            >
              {title}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOpenCommand(true)}
            aria-label="Search"
            className="hidden h-10 w-56 cursor-pointer items-center justify-between rounded-[0.625rem] bg-muted/50 px-3 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 lg:flex"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" />
              <span>Search…</span>
            </span>
            <kbd className="rounded border border-border/60 bg-background px-1.5 py-0.5 text-[11px] font-medium tabular-nums">Ctrl K</kbd>
          </button>

          <button type="button" onClick={() => setOpenCommand(true)} aria-label="Search" className={cn(iconBtn, "lg:hidden")}>
            <Search className="h-[18px] w-[18px]" />
          </button>

          <Link
            href="/dashboard/assistant"
            aria-label="Open assistant"
            title="Assistant"
            aria-current={onAssistant ? "page" : undefined}
            onMouseEnter={() => prefetchRoute(qc, activeBusiness?.id, "/dashboard/assistant")}
            className={cn(iconBtn, onAssistant && "bg-muted text-foreground")}
          >
            <Sparkles className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>

          <div className="hidden sm:block">
            <SyncStatusBadge />
          </div>

          {businesses.length > 1 && (
            <select
              aria-label="Switch business"
              value={activeBusiness?.id ?? ""}
              onChange={(e) => switchBusiness(e.target.value)}
              className="hidden h-10 max-w-[160px] truncate rounded-[0.625rem] border border-border/60 bg-background px-2.5 text-[13px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:block"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.status === "suspended" ? " (Suspended)" : ""}
                </option>
              ))}
            </select>
          )}

          {pathname !== "/dashboard/sale" && (
            <button
              type="button"
              onClick={() => router.push("/dashboard/sale")}
              onMouseEnter={() => prefetchRoute(qc, activeBusiness?.id, "/dashboard/sale")}
              className="ms-1 hidden h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[0.625rem] bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground outline-none transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 sm:inline-flex"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>New Sale</span>
            </button>
          )}
        </div>
      </header>

      <CommandPalette open={openCommand} setOpen={setOpenCommand} />
    </>
  );
}
