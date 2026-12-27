"use client";

/**
 * Tenant-scoped data layer for the dashboard.
 *
 * Every resource is described once as a `*Query(businessId)` options factory.
 * The same factory is used by:
 *   - the `use*` hooks below (components),
 *   - `prefetchRoute()` in `src/lib/prefetch.ts` (navbar hover / idle prefetch),
 *   - the localStorage persister (`src/lib/query-persist.ts`), which only
 *     persists keys whose first segment is listed in `PERSISTED_QUERY_ROOTS`.
 *
 * Keys always start with `[resource, businessId, ...]` so switching business
 * never shows another tenant's cached rows, and invalidation can target one
 * business with `["products", businessId]`.
 */

import {
  queryOptions,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";
import { useTenant } from "@/context/tenant-context";

const MINUTE = 60_000;

async function getJson<T>(url: string, businessId: string, label: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "x-business-id": businessId },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch ${label} (${res.status})`);
  return res.json() as Promise<T>;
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

export interface ProductsResponse {
  data: ProductRow[];
  nextCursor?: string;
  hasMore: boolean;
  limit: number;
}

export const productsQuery = (businessId: string, limit = 200, cursor?: string) =>
  queryOptions({
    queryKey: cursor
      ? ["products", businessId, limit, cursor]
      : ["products", businessId, limit],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (cursor) params.set("cursor", cursor);
      return getJson<ProductsResponse>(`/api/v2/products?${params}`, businessId, "products");
    },
    staleTime: 2 * MINUTE,
  });

export function useProducts(
  limit = 200,
  options?: Partial<UseQueryOptions<ProductsResponse, Error, ProductsResponse>>
) {
  const { activeBusiness } = useTenant();
  return useQuery({
    ...productsQuery(activeBusiness?.id ?? "", limit),
    enabled: !!activeBusiness,
    ...options,
  } as UseQueryOptions<ProductsResponse, Error, ProductsResponse>);
}

export function useProductsNextPage(cursor: string | undefined, limit = 200) {
  const { activeBusiness } = useTenant();
  return useQuery({
    ...productsQuery(activeBusiness?.id ?? "", limit, cursor),
    enabled: !!activeBusiness && !!cursor,
  });
}

// ─── Dashboard data ──────────────────────────────────────────────────────────

export interface DashboardData {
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

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export function normalizeDashboard(raw: Record<string, unknown>): DashboardData {
  return {
    todaySales: Number(raw.todaySales ?? 0),
    yesterdaySales: Number(raw.yesterdaySales ?? 0),
    monthRevenue: Number(raw.monthRevenue ?? 0),
    inventoryValue: Number(raw.inventoryValue ?? 0),
    totalSKUs: Number(raw.totalSKUs ?? 0),
    lowStockCount: Number(raw.lowStockCount ?? 0),
    fastMovers: arr(raw.fastMovers),
    deadStock: arr(raw.deadStock),
    lowStockItems: arr(raw.lowStockItems),
    dailySales: arr(raw.dailySales),
    dailySalesMap: arr(raw.dailySalesMap),
    hourlySales: arr(raw.hourlySales),
    inventoryByCategory: arr(raw.inventoryByCategory),
    monthlyActivity: arr(raw.monthlyActivity),
    allSales: arr(raw.allSales),
  };
}

export const dashboardQuery = (businessId: string) =>
  queryOptions({
    queryKey: ["dashboard", businessId],
    queryFn: async () => {
      const json = await getJson<{ data?: Record<string, unknown> }>(
        "/api/dashboard",
        businessId,
        "dashboard"
      );
      return normalizeDashboard(json?.data ?? {});
    },
    staleTime: 1 * MINUTE,
  });

export function useDashboardData(
  options?: Partial<UseQueryOptions<DashboardData, Error, DashboardData>>
) {
  const { activeBusiness } = useTenant();
  return useQuery({
    ...dashboardQuery(activeBusiness?.id ?? ""),
    enabled: !!activeBusiness,
    ...options,
  } as UseQueryOptions<DashboardData, Error, DashboardData>);
}

// ─── Suppliers ───────────────────────────────────────────────────────────────

export interface SupplierRow {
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

export const suppliersQuery = (businessId: string) =>
  queryOptions({
    queryKey: ["suppliers", businessId],
    queryFn: async () =>
      (await getJson<{ data?: SupplierRow[] }>("/api/v2/suppliers", businessId, "suppliers"))
        ?.data ?? [],
    staleTime: 5 * MINUTE,
  });

export function useSuppliers() {
  const { activeBusiness } = useTenant();
  return useQuery({ ...suppliersQuery(activeBusiness?.id ?? ""), enabled: !!activeBusiness });
}

// ─── Stock movements ─────────────────────────────────────────────────────────

export interface StockMovementRow {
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

export const stockQuery = (businessId: string) =>
  queryOptions({
    queryKey: ["stock", businessId],
    queryFn: async () =>
      (await getJson<{ data?: StockMovementRow[] }>("/api/v2/stock", businessId, "stock"))
        ?.data ?? [],
    staleTime: 1 * MINUTE,
  });

export function useStockMovements() {
  const { activeBusiness } = useTenant();
  return useQuery({ ...stockQuery(activeBusiness?.id ?? ""), enabled: !!activeBusiness });
}

// ─── Sales history ───────────────────────────────────────────────────────────

export interface SaleRecord {
  id: string;
  business_id: string;
  user_id: string | null;
  customer_id: string | null;
  total_amount_minor: number;
  status: string;
  idempotency_key: string | null;
  created_at: string;
}

export const salesQuery = (businessId: string, limit = 50, offset = 0) =>
  queryOptions({
    queryKey: ["sales", businessId, limit, offset],
    queryFn: async () =>
      (
        await getJson<{ data?: SaleRecord[] }>(
          `/api/v2/sales?limit=${limit}&offset=${offset}`,
          businessId,
          "sales"
        )
      )?.data ?? [],
    staleTime: 1 * MINUTE,
  });

export function useSales(limit = 50, offset = 0) {
  const { activeBusiness } = useTenant();
  return useQuery({
    ...salesQuery(activeBusiness?.id ?? "", limit, offset),
    enabled: !!activeBusiness,
  });
}

// ─── Catalog (categories, subcategories, suppliers, companies, vehicles) ─────

export interface CatalogItem { id: string; name: string; }
export interface SubcategoryItem { id: string; category_id: string; name: string; }
export interface VehicleItem {
  id: string;
  company_id: string;
  model_name: string;
  year_optional?: string | null;
  company_name?: string;
}

export interface CatalogData {
  categories: CatalogItem[];
  subcategories: SubcategoryItem[];
  suppliers: CatalogItem[];
  companies: CatalogItem[];
  vehicles: VehicleItem[];
}

export const catalogQuery = (businessId: string) =>
  queryOptions({
    queryKey: ["catalog", businessId],
    queryFn: async (): Promise<CatalogData> => {
      const json = await getJson<Partial<CatalogData>>("/api/v2/catalog", businessId, "catalog");
      return {
        categories: json?.categories ?? [],
        subcategories: json?.subcategories ?? [],
        suppliers: json?.suppliers ?? [],
        companies: json?.companies ?? [],
        vehicles: json?.vehicles ?? [],
      };
    },
    staleTime: 10 * MINUTE,
  });

export function useCatalog() {
  const { activeBusiness } = useTenant();
  return useQuery({ ...catalogQuery(activeBusiness?.id ?? ""), enabled: !!activeBusiness });
}

// ─── Invalidation after mutations ────────────────────────────────────────────

/**
 * Which cached resources a mutation makes stale. Product writes change the
 * dashboard KPIs and the stock ledger too, so they fan out.
 */
const INVALIDATION_MAP = {
  products: ["products", "dashboard", "stock"],
  stock: ["stock", "products", "dashboard"],
  sales: ["sales", "dashboard", "products", "stock"],
  suppliers: ["suppliers", "catalog"],
  catalog: ["catalog"],
  dashboard: ["dashboard"],
} as const;

export type MutatedResource = keyof typeof INVALIDATION_MAP;

export function invalidateAfterMutation(
  queryClient: QueryClient,
  businessId: string | undefined,
  resource: MutatedResource
) {
  if (!businessId) return;
  for (const root of INVALIDATION_MAP[resource]) {
    void queryClient.invalidateQueries({ queryKey: [root, businessId] });
  }
}

export function useInvalidate() {
  const { activeBusiness } = useTenant();
  const queryClient = useQueryClient();
  return (resource: MutatedResource) =>
    invalidateAfterMutation(queryClient, activeBusiness?.id, resource);
}

export function useInvalidateProducts() {
  const invalidate = useInvalidate();
  return () => invalidate("products");
}
export function useInvalidateDashboard() {
  const invalidate = useInvalidate();
  return () => invalidate("dashboard");
}
export function useInvalidateSuppliers() {
  const invalidate = useInvalidate();
  return () => invalidate("suppliers");
}
export function useInvalidateStock() {
  const invalidate = useInvalidate();
  return () => invalidate("stock");
}
export function useInvalidateSales() {
  const invalidate = useInvalidate();
  return () => invalidate("sales");
}
export function useInvalidateCatalog() {
  const invalidate = useInvalidate();
  return () => invalidate("catalog");
}
