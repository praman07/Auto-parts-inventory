"use client";

import { CartProvider } from "@/context/cart-context";
import { SecurityProvider } from "@/context/security-provider";
import { TenantProvider } from "@/context/tenant-context";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryClientProvider } from "@tanstack/react-query";
import { makeQueryClient } from "@/lib/query-client";
import { useEffect, useMemo } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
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
        }
    }, []);

    const queryClient = useMemo(() => makeQueryClient(), []);

    return (
        <QueryClientProvider client={queryClient}>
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
        </QueryClientProvider>
    );
}

