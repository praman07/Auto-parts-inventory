import {
  Home,
  ShoppingCart,
  Package,
  Boxes,
  Users,
  Truck,
  Calendar,
  BarChart3,
  Settings,
  UserCircle,
  ClipboardList,
  ReceiptText,
  ScanBarcode,
  Sparkles,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  group: "primary" | "more";
  /** Short helper shown in the command palette / tooltips. */
  hint?: string;
}

export const primaryNavItems: NavItem[] = [
  { title: "Home", href: "/dashboard", icon: Home, group: "primary" },
  { title: "Sales", href: "/dashboard/sale", icon: ShoppingCart, group: "primary" },
  { title: "Products", href: "/dashboard/inventory", icon: Package, group: "primary" },
  { title: "Scan", href: "/dashboard/stock/scan", icon: ScanBarcode, group: "primary", hint: "Scan barcodes in" },
  { title: "Stock", href: "/dashboard/stock", icon: Boxes, group: "primary" },
  { title: "Assistant", href: "/dashboard/assistant", icon: Sparkles, group: "primary", hint: "Ask about your inventory" },
];

export const moreNavItems: NavItem[] = [
  { title: "Customers", href: "/dashboard/customers", icon: Users, group: "more" },
  { title: "Bills", href: "/dashboard/orders", icon: ReceiptText, group: "more" },
  { title: "Requests", href: "/dashboard/orders/requests", icon: ClipboardList, group: "more" },
  { title: "Suppliers", href: "/dashboard/suppliers", icon: Truck, group: "more" },
  { title: "Appointments", href: "/dashboard/appointments", icon: Calendar, group: "more" },
  { title: "Reports", href: "/dashboard/reports", icon: BarChart3, group: "more" },
  { title: "Settings", href: "/dashboard/settings", icon: Settings, group: "more" },
  { title: "Profile", href: "/dashboard/profile", icon: UserCircle, group: "more" },
];

export const navItems: NavItem[] = [...primaryNavItems, ...moreNavItems];

/**
 * The single nav item that owns `pathname`: the longest href that is equal to
 * it or a parent of it. So /dashboard/stock/scan lights up "Scan" (not
 * "Stock"), /dashboard/orders/123 lights up "Bills", and /dashboard only
 * matches "Home" exactly.
 */
export function activeNavHref(pathname: string, items: NavItem[] = navItems): string | null {
  let best: string | null = null;
  for (const item of items) {
    const match =
      item.href === "/dashboard"
        ? pathname === "/dashboard" || pathname === "/dashboard/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (match && (!best || item.href.length > best.length)) best = item.href;
  }
  return best;
}

export function titleForPath(pathname: string): string {
  if (pathname === "/dashboard/inventory/new") return "Add Part";
  const href = activeNavHref(pathname);
  return navItems.find((i) => i.href === href)?.title ?? "Dashboard";
}
