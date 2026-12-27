"use client";

import { CartProvider } from "@/context/cart-context";
import { SecurityProvider } from "@/context/security-provider";
import { TenantProvider } from "@/context/tenant-context";
import { ThemeProvider } from "@/components/theme-provider";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { makeQueryClient } from "@/lib/query-client";
import {
    CACHE_BUSTER,
    CACHE_MAX_AGE_MS,
    createQueryPersister,
    shouldPersistQuery,
} from "@/lib/query-persist";
import { useEffect, useMemo } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

        const isLocal =
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1";

        // On localhost, clear stale SW registrations/caches (e.g. from previous Next.js builds)
        // so updated CSS/JS assets always load cleanly and instantly.
        if (isLocal) {
            navigator.serviceWorker.getRegistrations().then((regs) => {
                regs.forEach((r) => void r.unregister());
            });
            if ("caches" in window) {
                caches.keys().then((keys) => {
                    keys.forEach((k) => void caches.delete(k));
                });
            }
            return;
        }

        const registerSW = () => {
            navigator.serviceWorker.register("/sw.js").then(
                (registration) => {
                    console.log("PWA Service Worker registered with scope:", registration.scope);
                },
                (err) => {
                    console.error("PWA Service Worker registration failed:", err);
                }
            );
        };

        if (document.readyState === "complete") {
            registerSW();
        } else {
            window.addEventListener("load", registerSW);
            return () => window.removeEventListener("load", registerSW);
        }
    }, []);

    const queryClient = useMemo(() => makeQueryClient(), []);
    const persister = useMemo(() => createQueryPersister(), []);

    return (
        <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{
                persister,
                buster: CACHE_BUSTER,
                maxAge: CACHE_MAX_AGE_MS,
                dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
            }}
        >
            <ThemeProvider
                attribute="class"
                defaultTheme="system"
                enableSystem
                disableTransitionOnChange
            >
                <TenantProvider>
                    <SecurityProvider>
                        <CartProvider>
                            {children}
                        </CartProvider>
                    </SecurityProvider>
                </TenantProvider>
            </ThemeProvider>
        </PersistQueryClientProvider>
    );
}

