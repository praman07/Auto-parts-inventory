import type { QueryClient } from "@tanstack/react-query";
import type { ProductsResponse } from "@/lib/api-hooks";
import { httpProvider } from "./http-provider";
import { stubProvider } from "./stub-provider";
import type { AssistantProvider } from "./types";

export * from "./types";

/**
 * Picks the backend: a real endpoint when VITE_ASSISTANT_ENDPOINT is set
 * (e.g. "/api/v2/assistant"), otherwise the local stub.
 */
export function createAssistantProvider(qc: QueryClient): AssistantProvider {
  const endpoint = import.meta.env.VITE_ASSISTANT_ENDPOINT as string | undefined;
  if (endpoint) return httpProvider(endpoint);
  return stubProvider((businessId) => {
    const pages = qc.getQueriesData<ProductsResponse>({ queryKey: ["products", businessId] });
    const byId = new Map<string, ProductsResponse["data"][number]>();
    for (const [, page] of pages) for (const p of page?.data ?? []) byId.set(p.id, p);
    return [...byId.values()];
  });
}
