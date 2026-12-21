
"use client";
import { useState, useEffect } from "react";
import { Phone, MapPin, Zap, Mail } from "lucide-react";

export default function ContactPage() {
    const [settings, setSettings] = useState<any>(null);

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const res = await fetch("/api/settings");
                const json = await res.json();
                if (json.data) setSettings(json.data);
            } catch (e) {
                console.error(e);
            }
        };
        loadSettings();
    }, []);

    const phoneSrc = settings?.contact_phone || "+91 91151-51000";
    const emailSrc = settings?.contact_email || "info@bhogalauto.com";
    const addressSrc = settings?.address || "Model Town Ext., Ludhiana";

    return (
        <div className="min-h-screen bg-zinc-950 text-white pt-24 pb-[max(5rem,env(safe-area-inset-bottom))] overflow-hidden relative">
            <div className="container mx-auto px-4 relative z-10 flex justify-center">
                <div className="max-w-3xl w-full">
                    <div className="space-y-10">
                        <div className="space-y-4 text-center">
                            <span className="text-xs font-semibold text-orange-400 tracking-wide">Reach out anytime</span>
                            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight">Get in <span className="text-orange-500">touch</span></h1>
                            <p className="text-zinc-400 text-base sm:text-lg font-medium max-w-lg mx-auto">Need help with a spare part or want to check workshop availability? We&apos;re here for you.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4">
                            {[
                                { icon: Phone, title: "Phone support", info: phoneSrc, sub: settings?.working_hours || "10am - 8pm IST" },
                                { icon: Mail, title: "General inquiries", info: emailSrc, sub: "Replies in 24h" },
                                { icon: MapPin, title: "Our workshop", info: addressSrc },
                            ].map((item, i) => (
                                <div key={i} className="flex flex-col items-center text-center gap-4 bg-zinc-900/50 p-6 sm:p-7 rounded-3xl border border-zinc-800 hover:border-orange-500/40 transition-colors ease-house duration-150">
                                    <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                                        <item.icon className="h-6 w-6 text-orange-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-xs font-semibold text-zinc-400 mb-1.5">{item.title}</h3>
                                        <p className="text-base font-bold text-white tabular-nums">{item.info}</p>
                                        {item.sub && <p className="text-xs font-medium text-zinc-500 mt-1.5 tabular-nums">{item.sub}</p>}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="p-6 mt-8 bg-zinc-900/60 border border-zinc-800 rounded-2xl flex items-center justify-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                <Zap className="h-4 w-4 text-green-500" />
                            </div>
                            <p className="text-sm font-medium text-zinc-300">Live workshop status: <span className="text-green-400 font-semibold">Accepting bookings</span></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
