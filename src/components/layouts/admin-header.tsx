"use client";

import { Menu, Home, Search, Plus } from "lucide-react";
import { useState } from "react";
import { CommandPalette } from "@/components/layouts/command-palette";
import Link from "@/components/ui/app-link";
import { usePathname, useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { SyncStatusBadge } from "@/components/offline/sync-status-badge";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/sale": "Quick Sale",
  "/dashboard/orders": "Sales History",
  "/dashboard/inventory": "Inventory",
  "/dashboard/stock": "Stock Movements",
  "/dashboard/suppliers": "Suppliers",
  "/dashboard/customers": "Customers",
  "/dashboard/appointments": "Appointments",
  "/dashboard/reports": "Reports",
  "/dashboard/settings": "Settings",
  "/dashboard/profile": "Profile",
  "/dashboard/gate": "Admin Login",
};

interface AdminHeaderProps {
  onMenuToggle: () => void;
}

export function AdminHeader({ onMenuToggle }: AdminHeaderProps) {
  const [openCommand, setOpenCommand] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, businesses, activeBusiness, switchBusiness } = useTenant();
  const title = pageTitles[pathname] || "Dashboard";

  return (
    <>
      <header className="taste-scope sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between border-b border-black/[0.08] bg-white/82 px-4 backdrop-blur-[10px] md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-label="Open navigation"
            className="rounded-[0.625rem] p-1.5 text-[#71717a] transition-colors hover:bg-[#f7f7f7] hover:text-[#202020] md:hidden"
            onClick={onMenuToggle}
          >
            <Menu className="h-4 w-4" strokeWidth={1.6} />
          </button>

          <div className="flex items-center gap-3">
            <span className="text-[14px] font-semibold tracking-[-0.015em] text-[#202020]">
              {title}
            </span>
            <span className="hidden h-3.5 w-px bg-black/[0.08] md:block" />
            {/* Pill Search */}
            <button
              type="button"
              onClick={() => setOpenCommand(true)}
              className="group hidden w-48 items-center justify-between rounded-full bg-[#f7f7f7] py-1 pl-3 pr-2 text-[12px] text-[#71717a] transition-all duration-300 [transition-timing-function:var(--taste-spring)] hover:w-60 hover:bg-[#ededef] hover:text-[#202020] md:flex"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                <span>Search…</span>
              </span>
              <kbd className="rounded-[6px] border border-black/[0.08] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#71717a] tabular-nums">
                Ctrl K
              </kbd>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SyncStatusBadge />

          {businesses.length > 0 && (
            <select
              aria-label="Active business"
              value={activeBusiness?.id ?? ""}
              onChange={(e) => switchBusiness(e.target.value)}
              className="h-7 max-w-[148px] rounded-[0.625rem] border border-black/[0.08] bg-[#f7f7f7] px-2.5 text-[12px] font-medium text-[#202020] outline-none transition-colors hover:bg-[#ededef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3074fe]"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.status === "suspended" ? " (Suspended)" : ""}
                </option>
              ))}
            </select>
          )}

          <Link
            href="/"
            title="Visit Storefront"
            className="grid h-7 w-7 place-items-center rounded-full border border-black/[0.08] bg-white text-[#71717a] transition-colors hover:bg-[#f7f7f7] hover:text-[#202020]"
          >
            <Home className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>

          <button
            type="button"
            onClick={() => router.push("/dashboard/sale")}
            className="taste-btn-primary hidden min-h-[28px] cursor-pointer items-center gap-1 px-2.5 py-1 text-[12px] font-medium sm:inline-flex"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Quick Sale</span>
          </button>

          <span className="sr-only">{user?.name ?? "Account"}</span>
        </div>
      </header>

      <CommandPalette open={openCommand} setOpen={setOpenCommand} />
    </>
  );
}
