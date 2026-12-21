"use client";

import { Menu, Search, Plus } from "lucide-react";
import { useState } from "react";
import { CommandPalette } from "@/components/layouts/command-palette";
import { usePathname, useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { SyncStatusBadge } from "@/components/offline/sync-status-badge";

const pageTitles: Record<string, string> = {
  "/dashboard": "Home",
  "/dashboard/sale": "Sales",
  "/dashboard/orders": "Bills",
  "/dashboard/orders/requests": "Requests",
  "/dashboard/inventory": "Products",
  "/dashboard/inventory/new": "Add Product",
  "/dashboard/stock": "Stock",
  "/dashboard/suppliers": "Suppliers",
  "/dashboard/customers": "Customers",
  "/dashboard/appointments": "Appointments",
  "/dashboard/reports": "Reports",
  "/dashboard/settings": "Settings",
  "/dashboard/profile": "Profile",
  "/dashboard/gate": "Sign In",
};

interface AdminHeaderProps {
  onMenuToggle: () => void;
}

export function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const [openCommand, setOpenCommand] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { businesses, activeBusiness, switchBusiness } = useTenant();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={onMenuToggle}
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[0.625rem] border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          </button>

          <span className="truncate text-[17px] font-semibold text-foreground md:text-[18px]">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenCommand(true)}
            aria-label="Search"
            className="hidden h-10 w-52 cursor-pointer items-center justify-between rounded-[0.625rem] border border-border bg-muted/40 px-3 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:flex"
          >
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4 shrink-0" />
              <span>Search…</span>
            </span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setOpenCommand(true)}
            aria-label="Search"
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-[0.625rem] border border-border bg-background text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="hidden sm:block">
            <SyncStatusBadge />
          </div>

          {businesses.length > 1 && (
            <select
              aria-label="Switch business"
              value={activeBusiness?.id ?? ""}
              onChange={(e) => switchBusiness(e.target.value)}
              className="hidden h-10 max-w-[160px] rounded-[0.625rem] border border-border bg-background px-2.5 text-[14px] font-medium text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 sm:block"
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
              className="hidden h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-[0.625rem] bg-primary px-3.5 text-[14px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:inline-flex"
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
