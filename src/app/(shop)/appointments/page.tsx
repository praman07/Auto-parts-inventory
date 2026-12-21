"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/context/tenant-context";
import {
    Calendar, Clock, ChevronRight, Bike,
    Plus, HeartCrack, PartyPopper, AlertCircle,
    ArrowRight, RefreshCw,
} from "lucide-react";
import Link from "next/link";

type Appointment = {
    id: string;
    vehicle_model: string | null;
    problem_type?: string | null;
    notes?: string | null;
    preferred_date?: string | null;
    preferred_time?: string | null;
    scheduled_at?: string | null;
    status: string;
    admin_notes?: string | null;
    created_at: string;
};

function formatAppointmentDate(appt: Appointment): string {
    const raw = appt.preferred_date
        ? (appt.preferred_date.includes("T") ? appt.preferred_date : `${appt.preferred_date}T00:00:00`)
        : (appt.scheduled_at || appt.created_at);
    if (!raw) return "Scheduled";
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return "Scheduled";
    return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const timeLabels: Record<string, string> = {
    morning: "Morning (9AM–12PM)",
    afternoon: "Afternoon (1PM–4PM)",
    evening: "Evening (4PM–7PM)",
};

export default function AppointmentsPage() {
    const [user, setUser] = useState<any>(null);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const { user: tenantUser, activeBusiness, loading: tenantLoading } = useTenant();

    useEffect(() => {
        if (tenantLoading) return;
        if (!tenantUser) {
            router.push("/auth/login?redirect=/appointments");
            return;
        }
        setUser({ id: tenantUser.id, email: tenantUser.email });
        if (activeBusiness) {
            fetch("/api/v2/appointments", { headers: { "x-business-id": activeBusiness.id } })
                .then((r) => (r.ok ? r.json() : { data: [] }))
                .then((j) => setAppointments(j.data || []))
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [tenantLoading, tenantUser, activeBusiness, router]);

    const fetchAppointments = async (_uid: string) => {
        if (!activeBusiness) return;
        setLoading(true);
        try {
            const res = await fetch("/api/v2/appointments", {
                headers: { "x-business-id": activeBusiness.id },
            });
            const json = res.ok ? await res.json() : { data: [] };
            setAppointments(json.data || []);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center pt-24">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin" />
                <p className="text-sm font-semibold text-zinc-500">Loading appointments...</p>
            </div>
        </div>
    );

    const pending = appointments.filter(a => a.status === "pending");
    const approved = appointments.filter(a => a.status === "approved");
    const rejected = appointments.filter(a => a.status === "rejected");

    return (
        <div className="min-h-screen bg-zinc-50 pt-20 sm:pt-24 pb-[max(6rem,env(safe-area-inset-bottom))]">
            <div className="container mx-auto px-4 max-w-2xl">

                {/* Header */}
                <div className="flex items-center justify-between mb-6 pt-6 gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">My <span className="text-orange-600">appointments</span></h1>
                        <p className="text-xs font-medium text-zinc-500 mt-0.5 tabular-nums">{appointments.length} total · {approved.length} confirmed</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => user && fetchAppointments(user.id)}
                            className="w-11 h-11 rounded-xl bg-white border border-zinc-200 flex items-center justify-center hover:bg-zinc-50 transition-colors ease-house duration-150 shadow-sm"
                            aria-label="Refresh appointments">
                            <RefreshCw className="w-4 h-4 text-zinc-500" />
                        </button>
                        <Link href="/book">
                            <button className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors ease-house duration-150 shadow-sm">
                                <Plus className="w-4 h-4" /> Book new
                            </button>
                        </Link>
                    </div>
                </div>

                {/* Stats bar */}
                <div className="grid grid-cols-3 gap-2.5 mb-6">
                    {[
                        { label: "Pending", count: pending.length, color: "bg-amber-50 border-amber-200 text-amber-800", dot: "bg-amber-500" },
                        { label: "Confirmed", count: approved.length, color: "bg-green-50 border-green-200 text-green-800", dot: "bg-green-500" },
                        { label: "Rejected", count: rejected.length, color: "bg-red-50 border-red-200 text-red-700", dot: "bg-red-500" },
                    ].map(s => (
                        <div key={s.label} className={`rounded-2xl border p-3.5 ${s.color}`}>
                            <div className="flex items-center gap-1.5 mb-1">
                                <div className={`w-2 h-2 rounded-full ${s.dot}`} />
                                <p className="text-xs font-semibold">{s.label}</p>
                            </div>
                            <p className="text-2xl font-bold tabular-nums">{s.count}</p>
                        </div>
                    ))}
                </div>

                {/* Appointment Cards */}
                <div className="space-y-3">
                    {appointments.map((appt) => (
                        <AppCard key={appt.id} appt={appt} />
                    ))}
                </div>

                {/* Bottom CTA */}
                <div className="mt-8 p-6 bg-zinc-900 rounded-3xl text-center">
                    <p className="text-white font-bold text-base mb-1">Need another service?</p>
                    <p className="text-zinc-400 text-sm font-medium mb-4">Book a new appointment in seconds</p>
                    <Link href="/book">
                        <button className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors ease-house duration-150">
                            Book another <ArrowRight className="w-4 h-4" />
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    );
}

function AppCard({ appt }: { appt: Appointment }) {
    const map: Record<string, { banner: string; icon: any; title: string; sub: string; card: string; badge: string; label: string }> = {
        pending: { banner: "bg-amber-500", icon: AlertCircle, title: "Awaiting confirmation", sub: "Our team will review and confirm shortly.", card: "border-zinc-200", badge: "bg-amber-50 text-amber-800 border-amber-200", label: "Pending" },
        in_progress: { banner: "bg-blue-600", icon: RefreshCw, title: "Work in progress", sub: "Our mechanics are currently servicing your vehicle.", card: "border-blue-200", badge: "bg-blue-50 text-blue-700 border-blue-200", label: "In progress" },
        approved: { banner: "bg-green-600", icon: PartyPopper, title: "Appointment confirmed", sub: "Please arrive on time. We're ready for you.", card: "border-green-200", badge: "bg-green-50 text-green-800 border-green-200", label: "Confirmed" },
        completed: { banner: "bg-emerald-600", icon: PartyPopper, title: "Service completed", sub: "Your vehicle service is complete.", card: "border-emerald-200", badge: "bg-emerald-50 text-emerald-800 border-emerald-200", label: "Completed" },
        rejected: { banner: "bg-red-600", icon: HeartCrack, title: "Slot not available", sub: "Please rebook for a different date or time.", card: "border-red-200", badge: "bg-red-50 text-red-700 border-red-200", label: "Not available" },
        cancelled: { banner: "bg-zinc-600", icon: HeartCrack, title: "Appointment cancelled", sub: "Book a new slot whenever needed.", card: "border-zinc-200", badge: "bg-zinc-100 text-zinc-700 border-zinc-200", label: "Cancelled" },
    };
    const cfg = map[appt.status] || map.pending;
    const Icon = cfg.icon;

    return (
        <div className={`rounded-2xl border overflow-hidden bg-white ${cfg.card}`}>
            {/* Status banner */}
            <div className={`${cfg.banner} px-4 py-2.5 flex items-center gap-2.5`}>
                <Icon className="w-4 h-4 text-white shrink-0" />
                <div>
                    <p className="text-white text-xs font-bold">{cfg.title}</p>
                    <p className="text-white/80 text-xs font-medium">{cfg.sub}</p>
                </div>
            </div>

            <div className="p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0">
                            <Bike className="w-4 h-4 text-zinc-500" />
                        </div>
                        <div>
                            <p className="font-bold text-sm text-zinc-900">{appt.vehicle_model || "Vehicle"}</p>
                            <p className="text-xs font-medium text-zinc-500">{appt.problem_type || appt.notes || "Workshop service"}</p>
                        </div>
                    </div>
                    <span className={`text-xs font-semibold border px-2.5 py-1 rounded-full shrink-0 ${cfg.badge}`}>
                        {cfg.label}
                    </span>
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-zinc-600 mb-3 tabular-nums">
                    <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="font-semibold">
                            {formatAppointmentDate(appt)}
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="font-semibold">{(appt.preferred_time && timeLabels[appt.preferred_time]) || appt.preferred_time || "Flexible slot"}</span>
                    </div>
                </div>

                {appt.admin_notes && (
                    <div className={`p-3 rounded-xl text-xs font-medium ${appt.status === "rejected" ? "bg-red-50 text-red-700" : "bg-zinc-50 text-zinc-600"}`}>
                        <span className="font-bold">{appt.status === "rejected" ? "Reason: " : "Note: "}</span>
                        {appt.admin_notes.split('\n')[0]}
                    </div>
                )}

                {appt.status === "rejected" && (
                    <Link href="/book" className="mt-3 flex">
                        <button className="w-full min-h-[44px] h-11 rounded-xl bg-zinc-900 hover:bg-orange-600 text-white text-xs font-semibold transition-colors ease-house duration-150 flex items-center justify-center gap-2">
                            Book a different slot <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </Link>
                )}
            </div>
        </div>
    );
}
