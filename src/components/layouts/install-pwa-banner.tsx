"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Download, X } from "lucide-react";

export function InstallPwaBanner() {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);

        // Check if already installed or in standalone mode
        const isStandalone = window.matchMedia("(display-mode: standalone)").matches 
            || (window.navigator as any).standalone 
            || document.referrer.includes("android-app://");

        if (isStandalone) return;

        const handleBeforeInstallPrompt = (e: Event) => {
            // Prevent browser's default bar
            e.preventDefault();
            // Store event
            setDeferredPrompt(e);
            // Show custom banner
            setIsVisible(true);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

        // If app installed successfully, hide the banner
        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsVisible(false);
        };
        window.addEventListener("appinstalled", handleAppInstalled);

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
            window.removeEventListener("appinstalled", handleAppInstalled);
        };
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;
        
        // Show prompt
        deferredPrompt.prompt();
        
        // Wait for response
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`PWA Install Choice Outcome: ${outcome}`);
        
        // Clean up
        setDeferredPrompt(null);
        setIsVisible(false);
    };

    const handleClose = () => {
        setIsVisible(false);
    };

    if (!mounted) return null;

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 50, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 220 }}
                    className="fixed bottom-24 left-4 right-4 z-40 max-w-[388px] mx-auto select-none pointer-events-auto md:hidden"
                >
                    <div className="bg-zinc-900/98 backdrop-blur-md border border-white/10 text-white rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500 shrink-0">
                                <Sparkles className="w-5 h-5 fill-current" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xs font-black text-white italic">Add to Home Screen</span>
                                <span className="text-[10px] text-zinc-400 font-medium leading-tight">Install Bhogal Auto for instant bookings</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={handleInstallClick}
                                className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 active:scale-95 shadow-lg shadow-orange-600/20"
                            >
                                <Download className="w-3.5 h-3.5" />
                                Install
                            </button>
                            <button
                                onClick={handleClose}
                                className="w-8 h-8 rounded-lg text-zinc-500 hover:text-zinc-300 flex items-center justify-center transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
