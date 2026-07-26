"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Sparkles, X } from "lucide-react";

export function DashboardInstallBanner() {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isStandalone, setIsStandalone] = useState<boolean>(true); // default true to avoid layout shift
    const [dismissed, setDismissed] = useState<boolean>(false);
    const [mounted, setMounted] = useState<boolean>(false);

    useEffect(() => {
        setMounted(true);

        // Check if user dismissed in this session
        const sessionDismissed = sessionStorage.getItem("pwa_dashboard_dismissed");
        if (sessionDismissed === "true") {
            setDismissed(true);
        }

        // Check if ALREADY INSTALLED / in standalone display mode
        const standaloneCheck =
            window.matchMedia("(display-mode: standalone)").matches ||
            (window.navigator as any).standalone ||
            document.referrer.includes("android-app://");

        setIsStandalone(standaloneCheck);

        // Listen for display mode changes (e.g. user installs PWA)
        const mediaQuery = window.matchMedia("(display-mode: standalone)");
        const handleDisplayModeChange = (evt: MediaQueryListEvent) => {
            if (evt.matches) setIsStandalone(true);
        };
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener("change", handleDisplayModeChange);
        }

        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setIsStandalone(false);
        };

        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsStandalone(true);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
        window.addEventListener("appinstalled", handleAppInstalled);

        return () => {
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener("change", handleDisplayModeChange);
            }
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
        };
    }, []);

    const handleInstallClick = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`Dashboard PWA Install Outcome: ${outcome}`);
            setDeferredPrompt(null);
            if (outcome === "accepted") {
                setIsStandalone(true);
            }
        } else {
            alert(
                "To install Bhogal Admin App:\n\n" +
                "• On Android/Chrome: Tap browser menu (⋮) → select 'Install app'\n" +
                "• On iOS Safari: Tap Share (⎋) → select 'Add to Home Screen' (App will launch standalone)\n" +
                "• On Desktop Chrome/Edge: Click the 'Install' icon in the address bar"
            );
        }
    };

    const handleDismiss = () => {
        setDismissed(true);
        sessionStorage.setItem("pwa_dashboard_dismissed", "true");
    };

    // If not mounted, or ALREADY installed, or user dismissed, DO NOT RENDER!
    if (!mounted || isStandalone || dismissed) {
        return null;
    }

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="mb-4 w-full"
            >
                <div className="bg-gradient-to-r from-orange-600/95 via-amber-600/95 to-orange-500/95 dark:from-orange-950/90 dark:via-amber-950/90 dark:to-zinc-900 border border-orange-500/30 dark:border-orange-500/20 text-white rounded-2xl p-3.5 sm:p-4 shadow-xl backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute -right-8 -top-8 w-36 h-36 bg-orange-400/20 rounded-full blur-2xl pointer-events-none" />

                    <div className="flex items-center gap-3.5 z-10">
                        <div className="w-10 h-10 rounded-xl bg-white/15 dark:bg-orange-500/20 border border-white/20 dark:border-orange-500/30 flex items-center justify-center text-white dark:text-orange-400 shrink-0 shadow-sm">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="text-xs sm:text-sm font-black tracking-tight text-white italic">
                                    Install Dashboard App
                                </h4>
                                <span className="text-[9px] font-bold uppercase tracking-wider bg-white/20 dark:bg-orange-500/30 text-white px-2 py-0.5 rounded-full">
                                    PWA
                                </span>
                            </div>
                            <p className="text-[11px] sm:text-xs text-white/85 dark:text-zinc-300 font-medium leading-tight mt-0.5">
                                Install Bhogal Auto Dashboard for 1-click launch, fullscreen app layout, and faster offline access.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 z-10 w-full sm:w-auto justify-end">
                        <button
                            onClick={handleInstallClick}
                            className="px-4 py-2 bg-white text-orange-600 hover:bg-orange-50 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 flex-1 sm:flex-none"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Install App
                        </button>
                        <button
                            onClick={handleDismiss}
                            className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                            title="Dismiss suggestion"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
