"use client";

import { useQuery, useQueryClient, useMutation, UseQueryOptions } from "@tanstack/react-query";
import { useTenant } from "@/context/tenant-context";

// ─── Tenant-scoped fetch helper ──────────────────────────────────────────────

async function tenantFetch(input: RequestInfo | URL, init?: RequestInit) {
  const { activeBusiness } = useTenant();
  // This helper is only used inside hooks where activeBusiness is already checked
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (activeBusiness?.id) {
    headers["x-business-id"] = activeBusiness.id;
  }
  const res = await fetch(input, { ...init, headers: { ...init?.headers, ...headers } });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Request failed with status ${res.status}`);
  }
  return res.json();
}

// ─── Products (cursor-paginated) ─────────────────────────────────────────────

export interface ProductRow {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  supplier_id: string | null;
  sku: string | null;
  part_number: string | null;
  cost_price_minor: number;
  selling_price_minor: number;
  stock_quantity: number;
  low_stock_threshold: number;
  is_universal: number;
  image_r2_key: string | null;
  version: number;
  created_at: string;
  updated_at: string;
  category_name: string | null;
  subcategory_name: string | null;
  supplier_name: string | null;
}

interface ProductsResponse {
  data: ProductRow[];
  nextCursor?: string;
  hasMore: boolean;
  limit: number;
}

export function useProducts(
  limit = 100,
  options?: Partial<UseQueryOptions<ProductsResponse, Error, ProductsResponse>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<ProductsResponse, Error, ProductsResponse>({
    queryKey: ["products", activeBusiness?.id, limit],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const url = new URL("/api/v2/products", window.location.origin);
      url.searchParams.set("limit", String(limit));
      const res = await fetch(url.toString(), {
        headers: { "x-business-id": activeBusiness.id },
        // Revalidate in background; serve stale cache immediately
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      return res.json();
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useProductsNextPage(cursor: string | undefined, limit = 100) {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();

  return useQuery<ProductsResponse, Error, ProductsResponse>({
    queryKey: ["products", activeBusiness?.id, limit, cursor],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const url = new URL("/api/v2/products", window.location.origin);
      url.searchParams.set("limit", String(limit));
      if (cursor) url.searchParams.set("cursor", cursor);
      const res = await fetch(url.toString(), {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch products: ${res.status}`);
      return res.json();
    },
    enabled: !!activeBusiness && !!cursor,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

export function useInvalidateProducts() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["products", activeBusiness?.id] });
  };
}

// ─── Dashboard data ──────────────────────────────────────────────────────────

interface DashboardData {
  todaySales: number;
  yesterdaySales: number;
  monthRevenue: number;
  inventoryValue: number;
  totalSKUs: number;
  lowStockCount: number;
  fastMovers: { name: string; detail: string; value: string }[];
  deadStock: { name: string; detail: string; value: string }[];
  lowStockItems: { name: string; qty: number }[];
  dailySales: number[];
  dailySalesMap: { date: string; count: number }[];
  hourlySales: { hour: string; total: number }[];
  inventoryByCategory: { name: string; count: number; value: number }[];
  monthlyActivity: { month: string; count: number; revenue: number }[];
  allSales: { id: string; total: number; date: string }[];
}

export function useDashboardData(
  options?: Partial<UseQueryOptions<DashboardData, Error, DashboardData>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<DashboardData, Error, DashboardData>({
    queryKey: ["dashboard", activeBusiness?.id],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const res = await fetch("/api/dashboard", {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch dashboard: ${res.status}`);
      const json = await res.json();
      return json?.data ?? {};
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 2, // 2 minutes — dashboard changes frequently
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useInvalidateDashboard() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["dashboard", activeBusiness?.id] });
  };
}

// ─── Suppliers ───────────────────────────────────────────────────────────────

interface SupplierRow {
  id: string;
  business_id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  gst_number: string | null;
  city: string | null;
  created_at: string;
  updated_at: string;
}

export function useSuppliers(
  options?: Partial<UseQueryOptions<SupplierRow[], Error, SupplierRow[]>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<SupplierRow[], Error, SupplierRow[]>({
    queryKey: ["suppliers", activeBusiness?.id],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const res = await fetch("/api/v2/suppliers", {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch suppliers: ${res.status}`);
      const json = await res.json();
      return json?.data ?? [];
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useInvalidateSuppliers() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["suppliers", activeBusiness?.id] });
  };
}

// ─── Stock movements ─────────────────────────────────────────────────────────

interface StockMovementRow {
  id: string;
  product_id: string;
  type: string;
  quantity: number;
  reference_id: string | null;
  notes: string | null;
  created_at: string;
  product_name: string;
  product_sku: string | null;
  user_name: string | null;
}

export function useStockMovements(
  options?: Partial<UseQueryOptions<StockMovementRow[], Error, StockMovementRow[]>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<StockMovementRow[], Error, StockMovementRow[]>({
    queryKey: ["stock", activeBusiness?.id],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const res = await fetch("/api/v2/stock", {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch stock: ${res.status}`);
      const json = await res.json();
      return json?.data ?? [];
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useInvalidateStock() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["stock", activeBusiness?.id] });
  };
}

// ─── Sales history ───────────────────────────────────────────────────────────

interface SaleRecord {
  id: string;
  business_id: string;
  user_id: string | null;
  customer_id: string | null;
  total_amount_minor: number;
  status: string;
  idempotency_key: string | null;
  created_at: string;
}

export function useSales(
  limit = 50,
  offset = 0,
  options?: Partial<UseQueryOptions<SaleRecord[], Error, SaleRecord[]>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<SaleRecord[], Error, SaleRecord[]>({
    queryKey: ["sales", activeBusiness?.id, limit, offset],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const url = new URL("/api/v2/sales", window.location.origin);
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("offset", String(offset));
      const res = await fetch(url.toString(), {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch sales: ${res.status}`);
      const json = await res.json();
      return json?.data ?? [];
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useInvalidateSales() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["sales", activeBusiness?.id] });
  };
}

// ─── Catalog (categories, subcategories, suppliers, companies, vehicles) ─────

interface CatalogItem { id: string; name: string; }
interface SubcategoryItem { id: string; category_id: string; name: string; }
interface VehicleItem {
  id: string;
  company_id: string;
  model_name: string;
  year_optional?: string | null;
  company_name?: string;
}

interface CatalogData {
  categories: CatalogItem[];
  subcategories: SubcategoryItem[];
  suppliers: CatalogItem[];
  companies: CatalogItem[];
  vehicles: VehicleItem[];
}

export function useCatalog(
  options?: Partial<UseQueryOptions<CatalogData, Error, CatalogData>>
) {
  const { activeBusiness } = useTenant();

  return useQuery<CatalogData, Error, CatalogData>({
    queryKey: ["catalog", activeBusiness?.id],
    queryFn: async () => {
      if (!activeBusiness) throw new Error("No active business");
      const res = await fetch("/api/v2/catalog", {
        headers: { "x-business-id": activeBusiness.id },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Failed to fetch catalog: ${res.status}`);
      const json = await res.json();
      return {
        categories: json?.categories ?? [],
        subcategories: json?.subcategories ?? [],
        suppliers: json?.suppliers ?? [],
        companies: json?.companies ?? [],
        vehicles: json?.vehicles ?? [],
      };
    },
    enabled: !!activeBusiness,
    staleTime: 1000 * 60 * 10, // 10 minutes — catalog changes infrequently
    gcTime: 1000 * 60 * 30,
    ...options,
  });
}

export function useInvalidateCatalog() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["catalog", activeBusiness?.id] });
  };
}
