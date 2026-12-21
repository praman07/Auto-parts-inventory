"use client";

import { PenTool as Tool, ShieldCheck, Zap, Users, Headphones } from "lucide-react";

export function Services() {
    const services = [
        {
            title: "Genuine spares",
            desc: "100% original manufacturer parts from world-class brands.",
            icon: ShieldCheck,
        },
        {
            title: "Instant availability",
            desc: "Most common parts available ready in-stock for immediate fitment.",
            icon: Zap,
        },
        {
            title: "Expert support",
            desc: "Expert guidance to find the exact part match for your bike.",
            icon: Headphones,
        },
        {
            title: "Wholesale deals",
            desc: "Special pricing and priority support for mechanics and garages.",
            icon: Users,
        },
        {
            title: "Installation guide",
            desc: "Access digital manuals and video guides for all categories.",
            icon: Tool,
        },
        {
            title: "Quality warranty",
            desc: "Full replacements and standard warranties on all items.",
            icon: Zap,
        },
    ];

    return (
        <section className="py-16 md:py-20 bg-zinc-100">
            <div className="container px-4 mx-auto">
                <div className="text-center max-w-3xl mx-auto mb-12">
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900">
                        Premium service quality
                    </h2>
                    <p className="text-sm md:text-base text-zinc-600 font-normal mt-2">
                        We provide the speed, reliability, and support you need to keep your bikes running.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {services.map((item, idx) => (
                        <div
                            key={idx}
                            className="p-6 bg-white border border-zinc-200 rounded-xl hover:border-amber-500/40 transition-[transform,opacity,background-color,color] ease-house duration-200 group"
                        >
                            <div className="w-11 h-11 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center mb-4">
                                <item.icon className="h-5 w-5 text-amber-600" />
                            </div>
                            <h3 className="text-base font-bold text-zinc-900 mb-2 group-hover:text-amber-600 transition-[transform,opacity,background-color,color] ease-house duration-200">
                                {item.title}
                            </h3>
                            <p className="text-sm text-zinc-600 leading-relaxed font-normal">
                                {item.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
