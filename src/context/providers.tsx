"use client";

import { CartProvider } from "@/context/cart-context";
import { SecurityProvider } from "@/context/security-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { useEffect } from "react";

export function Providers({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("/sw.js").then(
                    (registration) => {
                        console.log("PWA Service Worker registered with scope:", registration.scope);
                    },
                    (err) => {
                        console.error("PWA Service Worker registration failed:", err);
                    }
                );
            });
        }
    }, []);

    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <SecurityProvider>
                <CartProvider>
                    {children}
                </CartProvider>
            </SecurityProvider>
        </ThemeProvider>
    );
}

