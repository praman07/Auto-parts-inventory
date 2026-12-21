"use client";

import React, { useState, useEffect } from "react";
import { Download, Smartphone, X } from "lucide-react";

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
        <div className="mb-4 w-full">
            <div className="bg-zinc-900 dark:bg-zinc-900 border border-zinc-800 dark:border-white/10 text-white rounded-xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
                <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                        <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-semibold tracking-tight text-white">
                                Install Dashboard App
                            </h4>
                            <span className="text-[10px] font-semibold bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2 py-0.5 rounded-md">
                                PWA
                            </span>
                        </div>
                        <p className="text-xs text-zinc-300 font-normal leading-snug mt-0.5">
                            Install Bhogal Auto Dashboard for quick launch, standalone layout, and faster offline access.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                    <button
                        onClick={handleInstallClick}
                        className="min-h-[44px] px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-lg transition-[background-color,transform] ease-house duration-150 flex items-center justify-center gap-2 active:scale-95 flex-1 sm:flex-none"
                    >
                        <Download className="w-4 h-4" />
                        Install app
                    </button>
                    <button
                        onClick={handleDismiss}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-[background-color,color] ease-house duration-150"
                        title="Dismiss suggestion"
                        aria-label="Dismiss install banner"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
