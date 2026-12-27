"use client";

import { QueryClient } from "@tanstack/react-query";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Stale-while-revalidate: show cached data immediately, revalidate in background
        staleTime: 1000 * 60 * 5, // 5 minutes
        // Must be >= the persister maxAge, or restored entries are GC'd immediately.
        gcTime: 1000 * 60 * 60 * 24, // 24 hours
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
    },
  });
}
