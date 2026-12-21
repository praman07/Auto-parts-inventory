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
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  group: "primary" | "more";
}

export const primaryNavItems: NavItem[] = [
  { title: "Home", href: "/dashboard", icon: Home, group: "primary" },
  { title: "Sales", href: "/dashboard/sale", icon: ShoppingCart, group: "primary" },
  { title: "Products", href: "/dashboard/inventory", icon: Package, group: "primary" },
  { title: "Stock", href: "/dashboard/stock", icon: Boxes, group: "primary" },
  { title: "Customers", href: "/dashboard/customers", icon: Users, group: "primary" },
];

export const moreNavItems: NavItem[] = [
  { title: "Bills", href: "/dashboard/orders", icon: ReceiptText, group: "more" },
  { title: "Requests", href: "/dashboard/orders/requests", icon: ClipboardList, group: "more" },
  { title: "Suppliers", href: "/dashboard/suppliers", icon: Truck, group: "more" },
  { title: "Appointments", href: "/dashboard/appointments", icon: Calendar, group: "more" },
  { title: "Reports", href: "/dashboard/reports", icon: BarChart3, group: "more" },
  { title: "Settings", href: "/dashboard/settings", icon: Settings, group: "more" },
  { title: "Profile", href: "/dashboard/profile", icon: UserCircle, group: "more" },
];

export const navItems: NavItem[] = [...primaryNavItems, ...moreNavItems];
