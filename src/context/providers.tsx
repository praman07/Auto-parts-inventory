"use client";

import { CartProvider } from "@/context/cart-context";
import { SecurityProvider } from "@/context/security-provider";
import { TenantProvider } from "@/context/tenant-context";
import { ThemeProvider } from "@/components/theme-provider";
import { useEffect } from "react";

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

    return (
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
    );
}

