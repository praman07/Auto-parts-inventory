"use client";

import { useState } from "react";
import { Button } from "@/components/ui/animated-button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/animated-card";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Mail, ChevronLeft, Check, History } from "lucide-react";

export default function ForgotPasswordPage() {
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [email, setEmail] = useState("");

    const handleReset = async () => {
        if (!email) {
            toast.error("Please enter your email");
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/auth/callback`,
            });
            if (error) throw error;
            setSent(true);
            toast.success("Reset link sent!");
        } catch (error: any) {
            toast.error(error.message || "Failed to send reset link");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
            <div className="w-full max-w-md">
                <Link
                    href="/auth/login"
                    className="inline-flex items-center min-h-[44px] gap-2 text-sm font-medium text-zinc-600 hover:text-amber-600 mb-6 transition-[transform,opacity,background-color,color] ease-house duration-200"
                >
                    <ChevronLeft className="h-4 w-4" /> Back to login
                </Link>

                <Card className="rounded-3xl border border-zinc-200 shadow-sm overflow-hidden bg-white">
                    <CardHeader className="text-center pb-2 pt-8">
                        <div className="w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <History className="h-7 w-7 text-amber-600" />
                        </div>
                        <CardTitle className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">Recover ID</CardTitle>
                        <CardDescription className="text-zinc-500 font-medium text-xs mt-1">
                            Email recovery
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 sm:p-8">
                        {!sent ? (
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Email address</label>
                                    <div className="relative group">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400 group-focus-within:text-amber-600 transition-[transform,opacity,background-color,color] ease-house duration-200" />
                                        <Input
                                            type="email"
                                            placeholder="your@email.com"
                                            className="min-h-[44px] h-12 pl-11 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <Button
                                    className="w-full min-h-[44px] h-13 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-base mt-4 gap-2 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                    onClick={handleReset}
                                    disabled={loading}
                                >
                                    {loading ? "Sending..." : "Send reset link"}
                                </Button>
                            </div>
                        ) : (
                            <div className="text-center py-6 space-y-4">
                                <Check className="h-12 w-12 text-emerald-600 mx-auto" />
                                <p className="font-medium text-zinc-700">Check your inbox for the recovery link.</p>
                                <Button
                                    variant="outline"
                                    className="w-full min-h-[44px] h-12 rounded-xl text-base font-medium transition-[transform,opacity,background-color,color] ease-house duration-200"
                                    onClick={() => setSent(false)}
                                >
                                    Resend email
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
