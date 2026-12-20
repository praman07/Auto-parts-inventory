"use client";

import { useState, useEffect } from "react";
import {
    Search,
    Calendar,
    Phone,
    MapPin,
    Clock,
    Star,
    BadgeCheck,
    Zap,
    Shield,
    Wrench,
    Bike,
    Package,
    Timer,
} from "lucide-react";
import { Button } from "@/components/ui/animated-button";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const BRANDS = [
    "Minda", "Hero", "Honda", "Bajaj", "TVS",
    "Motul", "Castrol", "HP", "Senior", "Phillips",
    "CEAT", "MRF", "Apollo",
];

const stats = [
    { value: "35+", label: "Years experience", icon: Timer },
    { value: "5,000+", label: "Bikes serviced", icon: Bike },
    { value: "1,000+", label: "Spare parts", icon: Package },
    { value: "4.8", label: "Customer rating", icon: Star },
];

const services = [
    {
        icon: Wrench,
        title: "Full engine service",
        desc: "Complete engine overhaul, tuning, and performance optimization by certified mechanics.",
    },
    {
        icon: Shield,
        title: "Genuine spare parts",
        desc: "100% original parts from authorized manufacturers. No duplicates, no compromises.",
    },
    {
        icon: Zap,
        title: "Electrical & wiring",
        desc: "Advanced diagnostics and repair for all electrical systems, batteries, and lighting.",
    },
    {
        icon: BadgeCheck,
        title: "Quality guarantee",
        desc: "Every service backed by our quality promise. If it's not perfect, we make it right — free.",
    },
];

const processSteps = [
    { step: "01", title: "Book", desc: "Schedule online or walk in anytime" },
    { step: "02", title: "Diagnose", desc: "Free inspection & transparent quote" },
    { step: "03", title: "Repair", desc: "Expert fix with genuine parts only" },
    { step: "04", title: "Ride", desc: "Quality checked & ready to roll" },
];

export function Hero() {
    const [settings, setSettings] = useState<any>(null);

    const defaultImages = [
        "/hero_headlight.jpg",
        "/hero_exhaust.jpg",
        "/hero_engine.jpg",
        "/hero_parts.jpg"
    ];

    const [bgImages, setBgImages] = useState<string[]>(defaultImages);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentImageIndex((prev) => (prev + 1) % bgImages.length);
        }, 6000);
        return () => clearInterval(timer);
    }, [bgImages.length]);

    useEffect(() => {
        supabase.from("settings").select("*").single().then(({ data }: any) => {
            if (data) {
                setSettings(data);
                if (data.hero_images) {
                    const customImages = data.hero_images.split(",").map((s: string) => s.trim()).filter(Boolean);
                    if (customImages.length > 0) {
                        setBgImages(customImages);
                    }
                }
            }
        });
    }, []);

    return (
        <div className="relative text-white font-sans overflow-visible">

            {/* SECTION 1: HERO */}
            <div className="relative overflow-hidden min-h-[85vh] sm:h-screen">
                <div className="absolute inset-0 z-0 pointer-events-none bg-zinc-950">
                    {bgImages.map((src, idx) => (
                        <div
                            key={src}
                            className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-[2000ms] ease-house ${idx === currentImageIndex ? 'opacity-50' : 'opacity-0'}`}
                            style={{ backgroundImage: `url('${src}')` }}
                        />
                    ))}
                    <div className="absolute inset-0 bg-zinc-950/60 pointer-events-none" />
                </div>

                {/* Hero Content */}
                <div className="relative z-10 h-full min-h-[85vh] sm:min-h-0 flex items-center justify-center pt-20 pb-12">
                    <section className="container mx-auto px-4">
                        <div className="w-full max-w-4xl mx-auto p-4 sm:p-10 md:p-14 relative flex flex-col items-center text-center">
                            <div className="relative z-10 flex flex-col items-center">
                                <div className="flex items-center justify-center mb-6 sm:mb-8">
                                    <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900/90 border border-zinc-700 rounded-full">
                                        <span className="text-xs font-semibold text-zinc-200 tabular-nums">Trusted since 1989</span>
                                    </div>
                                </div>

                                <h1 className="text-4xl sm:text-6xl md:text-[4.5rem] font-bold tracking-tight leading-[1.02] mb-6 sm:mb-8 text-white">
                                    Your bike.
                                    <br />
                                    <span className="text-amber-500">
                                        Running like new.
                                    </span>
                                </h1>

                                <p className="text-base sm:text-lg md:text-xl text-zinc-200 font-normal max-w-xl mb-8 sm:mb-10 leading-relaxed">
                                    We fix bikes, sell genuine spare parts, and get you back on the road safely. No confusing terms, just honest and reliable service you can trust.
                                </p>

                                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full">
                                    <Link href="/shop" className="w-full sm:w-auto">
                                        <Button size="lg" className="min-h-[48px] h-14 px-8 text-base font-semibold rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 transition-[transform,opacity,background-color,color] ease-house duration-200 w-full sm:w-auto gap-3">
                                            Buy spare parts <Search className="h-5 w-5" />
                                        </Button>
                                    </Link>
                                    <Link href="/book" className="w-full sm:w-auto">
                                        <Button size="lg" className="min-h-[48px] h-14 px-8 text-base font-semibold rounded-xl bg-amber-600 text-white hover:bg-amber-500 border border-amber-500/40 transition-[transform,opacity,background-color,color] ease-house duration-200 w-full sm:w-auto gap-3">
                                            Book a service <Calendar className="h-5 w-5" />
                                        </Button>
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {/* SECTION 2: STATS */}
            <div className="relative z-10 bg-zinc-950">
                <div className="container mx-auto px-4 py-16 sm:py-20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-zinc-800/70 rounded-2xl overflow-hidden border border-zinc-800">
                        {stats.map((s, i) => (
                            <div
                                key={i}
                                className="bg-zinc-950 p-6 sm:p-10 text-center"
                            >
                                <s.icon className="h-5 w-5 text-amber-500 mx-auto mb-3 sm:mb-4" />
                                <div className="text-3xl sm:text-4xl font-bold text-white mb-1 tracking-tight tabular-nums">
                                    {s.value}
                                </div>
                                <div className="text-xs font-medium text-zinc-400">{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* SECTION 3: SERVICES */}
                <section className="py-16 sm:py-24">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-12 sm:mb-16">
                            <span className="text-xs font-semibold text-amber-500 mb-3 block">What we do</span>
                            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
                                Built for performance
                            </h2>
                            <p className="text-zinc-400 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
                                From a simple oil change to a full engine rebuild — we handle everything your bike needs.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
                            {services.map((service, i) => (
                                <div
                                    key={i}
                                    className="group bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 hover:border-amber-500/40 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                >
                                    <div className="w-11 h-11 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-5">
                                        <service.icon className="h-5 w-5 text-amber-500" />
                                    </div>
                                    <h3 className="text-lg font-bold text-white mb-2 tracking-tight">{service.title}</h3>
                                    <p className="text-zinc-400 text-sm leading-relaxed">{service.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* SECTION 4: PROCESS */}
                <section className="py-16 sm:py-24">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-12 sm:mb-16">
                            <span className="text-xs font-semibold text-amber-500 mb-3 block">Simple process</span>
                            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
                                Four steps. <span className="text-zinc-500">That&apos;s it.</span>
                            </h2>
                        </div>

                        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 relative">
                            <div className="hidden md:block absolute top-7 left-[15%] right-[15%] h-px bg-zinc-800" />

                            {processSteps.map((ps, i) => (
                                <div
                                    key={i}
                                    className="text-center relative"
                                >
                                    <div className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-4 relative z-10">
                                        <span className="text-lg font-bold text-amber-500 tabular-nums">{ps.step}</span>
                                    </div>
                                    <h3 className="text-base font-bold text-white mb-1">{ps.title}</h3>
                                    <p className="text-zinc-400 text-xs sm:text-sm font-normal">{ps.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* SECTION 5: BRANDS */}
                <section className="py-16 sm:py-24">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-10 sm:mb-12">
                            <span className="text-xs font-semibold text-amber-500 mb-3 block">Genuine parts</span>
                            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">Brands we trust</h2>
                            <p className="text-zinc-400 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
                                Every part is original, verified, and comes with manufacturer warranty.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3 justify-center max-w-4xl mx-auto">
                            {BRANDS.map((brand) => (
                                <Link key={brand} href={`/shop?q=${encodeURIComponent(brand)}`}>
                                    <div
                                        className="min-h-[44px] flex items-center px-5 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-amber-500 hover:border-amber-500 text-zinc-300 hover:text-zinc-950 font-semibold text-sm transition-[transform,opacity,background-color,color] ease-house duration-200 cursor-pointer"
                                    >
                                        {brand}
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>

                {/* SECTION 7: CTA */}
                <section className="py-16 sm:py-24">
                    <div className="container mx-auto px-4">
                        <div className="relative overflow-hidden bg-amber-600 rounded-3xl p-8 sm:p-16 md:p-20 text-center">
                            <div className="relative z-10">
                                <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
                                    Book a service today
                                </h2>
                                <p className="text-base sm:text-lg text-white/90 font-normal mb-8 sm:mb-10 max-w-xl mx-auto leading-relaxed">
                                    Schedule your workshop booking in seconds. No hidden charges, no surprises — just honest service.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
                                    <Link href="/book" className="w-full sm:w-auto">
                                        <Button size="lg" className="min-h-[48px] h-14 px-8 text-base font-semibold rounded-xl bg-white text-zinc-950 hover:bg-zinc-100 transition-[transform,opacity,background-color,color] ease-house duration-200 w-full sm:w-auto gap-2">
                                            <Calendar className="h-4 w-4" /> Workshop booking
                                        </Button>
                                    </Link>
                                    {settings && (
                                        <a href={`tel:${settings.contact_phone}`} className="w-full sm:w-auto">
                                            <Button size="lg" className="min-h-[48px] h-14 px-8 text-base font-semibold rounded-xl border border-white/30 bg-zinc-950/20 text-white hover:bg-zinc-950/30 transition-[transform,opacity,background-color,color] ease-house duration-200 w-full sm:w-auto gap-2">
                                                <Phone className="h-4 w-4" /> Call us
                                            </Button>
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SECTION 8: VISIT US */}
                {settings && (
                    <section className="pb-20 sm:pb-28">
                        <div className="container mx-auto px-4">
                            <div className="text-center mb-12">
                                <span className="text-xs font-semibold text-amber-500 mb-3 block">Find us</span>
                                <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">Visit our workshop</h2>
                            </div>

                            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                    { icon: MapPin, title: "Location", content: settings.address },
                                    { icon: Clock, title: "Working hours", content: settings.working_hours },
                                    { icon: Phone, title: "Call us", content: settings.contact_phone },
                                ].map((item, i) => (
                                    <div
                                        key={i}
                                        className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 hover:border-amber-500/40 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                    >
                                        <div className="w-11 h-11 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-5">
                                            <item.icon className="h-5 w-5 text-amber-500" />
                                        </div>
                                        <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                                        <p className="text-zinc-400 font-normal leading-relaxed text-sm whitespace-pre-line">{item.content}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
