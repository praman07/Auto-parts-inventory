"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/context/tenant-context";
import { Button } from "@/components/ui/animated-button";
import {
    Calendar,
    Clock,
    ChevronLeft,
    LogOut,
    User,
    Bike,
    Wrench,
    CheckCircle2,
    XCircle,
    Clock3,
    RefreshCw,
    ShoppingBag,
    HeartCrack,
    PartyPopper,
    AlertCircle,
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
    sales?: {
        total_amount: number;
        sale_items: Array<{
            quantity: number;
            products: { name: string } | null;
        }>;
    } | null;
};

function formatProfileAppointmentDate(appt: Appointment): string {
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

export default function CustomerProfilePage() {
    const [user, setUser] = useState<any>(null);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const { user: tenantUser, activeBusiness, loading: tenantLoading, logout } = useTenant();

    useEffect(() => {
        if (tenantLoading) return;
        if (!tenantUser) {
            router.push("/auth/login?redirect=/profile");
            return;
        }
        setUser({ id: tenantUser.id, email: tenantUser.email, user_metadata: { full_name: tenantUser.name } });
        if (activeBusiness) {
            fetch("/api/v2/appointments", { headers: { "x-business-id": activeBusiness.id } })
                .then((r) => (r.ok ? r.json() : { data: [] }))
                .then((j) => setAppointments(j.data || []))
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [tenantLoading, tenantUser, activeBusiness, router]);

    const handleSignOut = async () => {
        await logout();
        router.push("/");
    };

    const initials = user?.user_metadata?.full_name
        ? user.user_metadata.full_name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
        : null;

    const pending = appointments.filter(a => a.status === "pending");
    const approved = appointments.filter(a => a.status === "approved");
    const rejected = appointments.filter(a => a.status === "rejected");

    if (loading) return (
        <div className="min-h-screen pt-32 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin" />
                <p className="text-sm font-semibold text-zinc-500">Loading profile...</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-zinc-50 pt-20 sm:pt-24 pb-[max(5rem,env(safe-area-inset-bottom))]">
            <div className="container mx-auto px-4 max-w-3xl">
                <Link href="/" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-zinc-500 hover:text-orange-600 mb-4 sm:mb-6 transition-colors ease-house duration-150">
                    <ChevronLeft className="h-4 w-4" /> Home
                </Link>

                {/* ── Profile Card ── */}
                <div className="mb-6 bg-white border border-zinc-200/80 rounded-3xl overflow-hidden shadow-sm">
                    <div className="bg-zinc-900 px-5 sm:px-6 py-6 flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-orange-600 flex items-center justify-center text-white text-xl font-bold shrink-0">
                            {initials || <User className="w-7 h-7" />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-lg font-bold text-white truncate">{user?.user_metadata?.full_name || "User"}</h1>
                            <p className="text-zinc-400 text-xs font-medium mt-0.5 truncate">{user?.email}</p>
                            <p className="text-xs text-orange-400 font-medium mt-1">
                                Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "—"}
                            </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                            <button onClick={() => window.location.reload()} className="w-11 h-11 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors ease-house duration-150" aria-label="Refresh profile">
                                <RefreshCw className="w-4 h-4 text-white/60" />
                            </button>
                            <button onClick={handleSignOut} className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/25 text-red-300 text-xs font-semibold transition-colors ease-house duration-150">
                                <LogOut className="w-4 h-4" /> Sign out
                            </button>
                        </div>
                    </div>
                    <div className="px-5 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                            { label: "Full name", value: user?.user_metadata?.full_name || "—" },
                            { label: "Email", value: user?.email || "—" },
                            { label: "Phone", value: user?.user_metadata?.phone || "Not provided" },
                            { label: "Total appointments", value: String(appointments.length) },
                        ].map(f => (
                            <div key={f.label} className="space-y-1">
                                <p className="text-xs font-semibold text-zinc-500">{f.label}</p>
                                <div className="min-h-[44px] px-4 flex items-center bg-zinc-50 border border-zinc-200/80 rounded-xl">
                                    <p className="text-sm font-semibold text-zinc-800 truncate tabular-nums">{f.value}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Quick Actions ── */}
                <div className="grid grid-cols-2 gap-3 mb-8">
                    <Link href="/book" className="min-h-[44px] p-4 sm:p-5 bg-orange-600 text-white rounded-2xl hover:bg-orange-700 transition-colors ease-house duration-150">
                        <Calendar className="h-6 w-6 mb-2 opacity-90" />
                        <p className="font-bold text-sm">Book service</p>
                        <p className="text-xs font-medium opacity-75">New appointment</p>
                    </Link>
                    <Link href="/shop" className="min-h-[44px] p-4 sm:p-5 bg-zinc-900 text-white rounded-2xl hover:bg-zinc-800 transition-colors ease-house duration-150">
                        <Wrench className="h-6 w-6 mb-2 opacity-90" />
                        <p className="font-bold text-sm">Browse parts</p>
                        <p className="text-xs font-medium opacity-75">Genuine spares</p>
                    </Link>
                </div>

                {/* ── Appointments ── */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between mb-1">
                        <h2 className="text-xl font-bold text-zinc-900">My appointments</h2>
                        <span className="text-xs font-semibold text-zinc-600 bg-zinc-200/70 px-3 py-1 rounded-full tabular-nums">{appointments.length} total</span>
                    </div>

                    {appointments.length === 0 ? (
                        <div className="border border-dashed border-zinc-300 rounded-3xl p-10 text-center bg-white">
                            <Calendar className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                            <h3 className="font-bold text-zinc-900 mb-1">No appointments yet</h3>
                            <p className="text-sm text-zinc-500 mb-5">Book your first service and we&apos;ll take care of the rest.</p>
                            <Link href="/book">
                                <Button className="min-h-[44px] rounded-xl bg-orange-600 hover:bg-orange-700 font-semibold text-sm px-6">Book a service</Button>
                            </Link>
                        </div>
                    ) : (
                        appointments.map((appt) => (
                            <AppointmentCard key={appt.id} appt={appt} />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

function AppointmentCard({ appt }: { appt: Appointment }) {
    const isRejected = appt.status === "rejected";
    const isApproved = appt.status === "approved";
    const isPending = appt.status === "pending";

    const statusMap: Record<string, { card: string; badge: string; dot: string; icon: any; label: string }> = {
        pending: {
            card: "border-zinc-100 bg-white",
            badge: "bg-amber-50 text-amber-700 border-amber-200",
            dot: "bg-amber-400",
            icon: Clock3,
            label: "Pending Review",
        },
        in_progress: {
            card: "border-blue-100 bg-blue-50/30",
            badge: "bg-blue-50 text-blue-700 border-blue-200",
            dot: "bg-blue-500",
            icon: Clock3,
            label: "In Progress",
        },
        approved: {
            card: "border-green-100 bg-green-50/30",
            badge: "bg-green-50 text-green-700 border-green-200",
            dot: "bg-green-500",
            icon: CheckCircle2,
            label: "Confirmed ✓",
        },
        completed: {
            card: "border-emerald-100 bg-emerald-50/30",
            badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dot: "bg-emerald-500",
            icon: CheckCircle2,
            label: "Completed ✓",
        },
        rejected: {
            card: "border-red-100 bg-red-50/20",
            badge: "bg-red-50 text-red-600 border-red-200",
            dot: "bg-red-500",
            icon: XCircle,
            label: "Not Available",
        },
        cancelled: {
            card: "border-zinc-200 bg-zinc-50",
            badge: "bg-zinc-100 text-zinc-700 border-zinc-200",
            dot: "bg-zinc-400",
            icon: XCircle,
            label: "Cancelled",
        },
    };
    const statusStyles = statusMap[appt.status] || statusMap.pending;

    const StatusIcon = statusStyles.icon;

    return (
        <div className={`rounded-2xl border overflow-hidden transition-colors ease-house duration-150 ${statusStyles.card}`}>

            {/* Rejected banner */}
            {isRejected && (
                <div className="bg-red-600 px-5 py-3 flex items-center gap-3">
                    <HeartCrack className="w-5 h-5 text-white shrink-0" />
                    <div>
                        <p className="text-white text-xs font-bold">Slot not available</p>
                        <p className="text-red-100 text-xs font-medium">Please book a new appointment for a different date or time.</p>
                    </div>
                </div>
            )}

            {/* Approved banner */}
            {isApproved && (
                <div className="bg-green-600 px-5 py-3 flex items-center gap-3">
                    <PartyPopper className="w-5 h-5 text-white shrink-0" />
                    <div>
                        <p className="text-white text-xs font-bold">Your appointment is confirmed</p>
                        <p className="text-green-100 text-xs font-medium">Please arrive on time. Our team is ready for you.</p>
                    </div>
                </div>
            )}

            {/* Pending banner */}
            {isPending && (
                <div className="bg-amber-500 px-5 py-3 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-white shrink-0" />
                    <div>
                        <p className="text-white text-xs font-bold">Awaiting confirmation</p>
                        <p className="text-amber-50 text-xs font-medium">Our team will review and confirm shortly.</p>
                    </div>
                </div>
            )}

            <div className="p-4 sm:p-5">
                {/* Header row */}
                <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isApproved ? 'bg-green-100' : isRejected ? 'bg-red-100' : 'bg-zinc-100'}`}>
                            <Bike className={`w-5 h-5 ${isApproved ? 'text-green-600' : isRejected ? 'text-red-500' : 'text-zinc-500'}`} />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm text-zinc-900">{appt.vehicle_model || "Vehicle"}</h3>
                            <p className="text-xs font-medium text-zinc-500 mt-0.5">{appt.problem_type || appt.notes || "Workshop service"}</p>
                        </div>
                    </div>
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${statusStyles.badge}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${statusStyles.dot}`} />
                        {statusStyles.label}
                    </div>
                </div>

                {/* Date & Time */}
                <div className="flex flex-wrap gap-3 text-xs text-zinc-600 mb-4 tabular-nums">
                    <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="font-semibold">{formatProfileAppointmentDate(appt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="font-semibold">{(appt.preferred_time && timeLabels[appt.preferred_time]) || appt.preferred_time || "Flexible slot"}</span>
                    </div>
                </div>

                {/* Parts */}
                {appt.sales && appt.sales.sale_items.length > 0 && (
                    <div className="mb-4 pt-3 border-t border-zinc-100">
                        <p className="text-xs font-semibold text-zinc-500 mb-2">Parts for service</p>
                        <div className="flex flex-wrap gap-2">
                            {appt.sales.sale_items.map((item, idx) => (
                                <span key={idx} className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 bg-zinc-100 px-2.5 py-1 rounded-lg tabular-nums">
                                    <span className="text-orange-600">{item.quantity}×</span>
                                    {item.products?.name || "Part"}
                                </span>
                            ))}
                        </div>
                        <p className="text-xs font-medium text-zinc-500 mt-2 tabular-nums">
                            Parts total: <span className="text-zinc-800 font-semibold">₹{appt.sales.total_amount?.toLocaleString("en-IN")}</span>
                        </p>
                    </div>
                )}

                {/* Admin note */}
                {appt.admin_notes && (
                    <div className={`p-3 rounded-xl text-xs font-medium ${isRejected ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-zinc-50 text-zinc-600'}`}>
                        <span className="font-bold mr-1">{isRejected ? 'Reason: ' : 'Note: '}</span>
                        {appt.admin_notes}
                    </div>
                )}

                {/* Rejected CTA */}
                {isRejected && (
                    <Link href="/book" className="mt-4 flex">
                        <Button className="w-full min-h-[44px] h-11 bg-zinc-900 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl transition-colors ease-house duration-150">
                            Book a different slot
                        </Button>
                    </Link>
                )}
            </div>
        </div>
    );
}
