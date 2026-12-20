"use client";

import { ShieldCheck, Wrench, Package, Star } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-[#141415] text-[#ededed] pt-24 pb-20">
            <div className="container mx-auto px-6 max-w-4xl">
                {/* Hero */}
                <div className="mb-16 space-y-4">
                    <p className="font-mono text-xs text-[#85858b]">Since 1989</p>
                    <h1 className="text-4xl md:text-5xl font-medium tracking-[-0.02em] text-[#ededed]">
                        Bhogal Auto Service
                    </h1>
                    <p className="text-[#a1a1a6] text-base md:text-lg max-w-2xl leading-relaxed">
                        Over 35 years of motorcycle maintenance and genuine spare parts.
                    </p>
                </div>

                {/* About + Pillars */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mt-16">
                    <div className="space-y-6">
                        <h2 className="text-2xl font-medium border-b border-white/8 pb-4">Our legacy</h2>
                        <p className="text-[#a1a1a6] text-sm leading-relaxed">
                            Founded in 1989, Bhogal Auto Service has grown from a small workshop into a dependable destination for motorcycle riders. We service all major brands including Hero, Honda, Bajaj, and TVS.
                        </p>
                        <p className="text-[#a1a1a6] text-sm leading-relaxed">
                            Our approach is straightforward: genuine parts, experienced mechanics, and honest service. Every bike that enters our bay is inspected and repaired with care.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { icon: Wrench, title: "Expert care", desc: "Certified mechanics" },
                            { icon: Package, title: "Genuine parts", desc: "100% original" },
                            { icon: ShieldCheck, title: "Quality assured", desc: "Standard warranty" },
                            { icon: Star, title: "Top rated", desc: "4.8 reliability" },
                        ].map((item, i) => (
                            <div key={i} className="bg-[#19191b] border border-white/8 p-5 rounded-xl flex flex-col items-start gap-3">
                                <item.icon className="w-4 h-4 text-[#a1a1a6]" strokeWidth={1.5} />
                                <div>
                                    <h3 className="font-medium text-sm text-[#ededed] mb-1">{item.title}</h3>
                                    <p className="text-xs text-[#85858b]">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* CTA */}
                <div className="mt-16 bg-[#19191b] border border-white/8 rounded-2xl p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                        <h2 className="text-2xl md:text-3xl font-medium tracking-[-0.01em] text-[#ededed]">
                            Ride with confidence
                        </h2>
                        <p className="text-[#a1a1a6] text-sm max-w-md">
                            Count on Bhogal Auto Service for your next maintenance or spare part requirement.
                        </p>
                    </div>
                    <Link
                        href="/shop"
                        className="inline-flex items-center justify-center bg-[#ededed] text-[#141415] font-medium text-sm px-5 h-11 rounded-lg hover:bg-white transition-colors shrink-0"
                    >
                        Browse parts
                    </Link>
                </div>
            </div>
        </div>
    );
}
