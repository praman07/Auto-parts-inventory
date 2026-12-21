"use client";

import { CheckCircle2, Star, Clock, Globe } from "lucide-react";

export function Features() {
    const features = [
        {
            title: "Price match guaranteed",
            desc: "Found it cheaper? We will match any authorized dealer price.",
            icon: CheckCircle2,
        },
        {
            title: "5-star rated spares",
            desc: "Join thousands of satisfied motorcycle owners.",
            icon: Star,
        },
        {
            title: "Live stock updates",
            desc: "What you see is what we have. Real-time inventory sync.",
            icon: Clock,
        },
        {
            title: "Pan-India reach",
            desc: "Shipping to over 20,000 pincodes with tracking.",
            icon: Globe,
        },
    ];

    return (
        <section className="py-16 sm:py-24 overflow-hidden">
            <div className="container px-4 md:px-6 mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

                    <div className="space-y-8">
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-zinc-900">
                            Engineered for <br />
                            <span className="text-amber-600">reliability.</span> Built for speed.
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                            {features.map((f, i) => (
                                <div key={i} className="space-y-2.5">
                                    <div className="flex items-center gap-3">
                                        <f.icon className="h-5 w-5 text-amber-600 shrink-0" />
                                        <h4 className="font-bold text-base sm:text-lg text-zinc-900">{f.title}</h4>
                                    </div>
                                    <p className="text-zinc-600 text-sm leading-relaxed tabular-nums">
                                        {f.desc}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4">
                            <div className="p-6 sm:p-8 bg-amber-600 rounded-2xl text-white border border-amber-500/40">
                                <h3 className="text-xl sm:text-2xl font-bold mb-2">Need a bulk order?</h3>
                                <p className="text-white/90 mb-6 text-sm leading-relaxed">
                                    Get exclusive garage pricing and a dedicated account manager for wholesale orders.
                                </p>
                                <button
                                    type="button"
                                    className="min-h-[44px] bg-white text-zinc-950 px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-zinc-100 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                >
                                    Contact wholesale team
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="relative z-10 p-3 bg-zinc-100 rounded-3xl border border-zinc-200">
                            <img
                                src="https://images.unsplash.com/photo-1611634701235-95079a4055f7?q=80&w=2000&auto=format&fit=crop"
                                alt="High-performance motorcycle parts"
                                className="rounded-2xl w-full aspect-square object-cover"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
