"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/animated-button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/animated-card";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { UserPlus, Phone, Key, ChevronLeft, ChevronRight, Check, Mail, MapPin, Eye, EyeOff } from "lucide-react";

function SignUpForm() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get('redirect') || '/shop';

    const [formData, setFormData] = useState({
        email: "",
        password: "",
        fullName: "",
        phone: "",
        addressLine1: "",
        city: "",
        state: "",
        pincode: "",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignUp = async () => {
        if (!formData.fullName || !formData.email || !formData.password) {
            toast.error("Please fill Name, Email and Security Password");
            return;
        }

        setLoading(true);
        try {
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.fullName,
                        role: 'customer'
                    }
                }
            });

            if (authError) throw authError;

            if (authData.user) {
                const { error: custError } = await supabase.from('customers').insert({
                    user_id: authData.user.id,
                    full_name: formData.fullName,
                    phone: formData.phone,
                    city: formData.city,
                    pincode: formData.pincode
                });

                if (custError) console.error("Customer record error:", custError);

                const { error: addrError } = await supabase.from('addresses').insert({
                    user_id: authData.user.id,
                    full_name: formData.fullName,
                    address_line1: formData.addressLine1 || "Not Provided",
                    city: formData.city || "Ludhiana",
                    state: formData.state || "Punjab",
                    pincode: formData.pincode || "141001",
                    phone: formData.phone,
                    is_default: true
                });

                if (addrError) console.error("Address error:", addrError);
            }

            toast.success("Account created! Welcome aboard.");
            window.location.href = redirectTo;
        } catch (error: any) {
            toast.error(error.message || "Failed to create account");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4 pt-10 pb-20">
            <div className="w-full max-w-md">
                <Link
                    href="/"
                    className="inline-flex items-center min-h-[44px] gap-2 text-sm font-medium text-zinc-600 hover:text-amber-600 mb-6 transition-[transform,opacity,background-color,color] ease-house duration-200"
                >
                    <ChevronLeft className="h-4 w-4" /> Exit to homepage
                </Link>

                <Card className="rounded-3xl border border-zinc-200 shadow-sm overflow-hidden bg-white">
                    <CardHeader className="text-center pb-2 pt-8">
                        <div className="w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                            <UserPlus className="h-7 w-7 text-amber-600" />
                        </div>
                        <CardTitle className="text-2xl sm:text-3xl font-bold text-zinc-900 tracking-tight">Account</CardTitle>
                        <CardDescription className="text-zinc-500 font-medium text-xs mt-1 tabular-nums">
                            Step {step} of 2
                        </CardDescription>

                        {/* Progress Bar */}
                        <div className="w-full h-1.5 bg-zinc-100 rounded-full mt-5 overflow-hidden max-w-[120px] mx-auto">
                            <div
                                className="h-full bg-amber-600 transition-[width] ease-house duration-200"
                                style={{ width: step === 1 ? "50%" : "100%" }}
                            />
                        </div>
                    </CardHeader>

                    <CardContent className="p-6 sm:p-8">
                        {step === 1 && (
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Full name</label>
                                    <Input
                                        name="fullName"
                                        placeholder="Your full name"
                                        className="min-h-[44px] h-12 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium"
                                        value={formData.fullName}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Email address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                                        <Input
                                            name="email"
                                            type="email"
                                            placeholder="user@example.com"
                                            className="min-h-[44px] h-12 pl-11 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium"
                                            value={formData.email}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Security password</label>
                                    <div className="relative">
                                        <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                                        <Input
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="••••••••"
                                            className="min-h-[44px] h-12 pl-11 pr-12 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium"
                                            value={formData.password}
                                            onChange={handleChange}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                        >
                                            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                        </button>
                                    </div>
                                </div>
                                <Button
                                    className="w-full min-h-[44px] h-13 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-base mt-4 gap-2 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                    onClick={() => {
                                        if (!formData.fullName || !formData.email || !formData.password) {
                                            toast.error("Please fill Name, Email and Password");
                                            return;
                                        }
                                        setStep(2);
                                    }}
                                >
                                    Next: contact details <ChevronRight className="h-5 w-5" />
                                </Button>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Mobile number</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                                        <Input
                                            name="phone"
                                            placeholder="Your mobile number"
                                            className="min-h-[44px] h-12 pl-11 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium tabular-nums"
                                            value={formData.phone}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">City</label>
                                    <div className="relative">
                                        <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                                        <Input
                                            name="city"
                                            placeholder="Your city"
                                            className="min-h-[44px] h-12 pl-11 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium"
                                            value={formData.city}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-zinc-700">Pincode</label>
                                    <Input
                                        name="pincode"
                                        placeholder="Pincode"
                                        className="min-h-[44px] h-12 rounded-xl border-zinc-200 bg-zinc-50 text-base font-medium tabular-nums"
                                        value={formData.pincode}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="flex gap-3 mt-6">
                                    <Button
                                        variant="outline"
                                        className="min-h-[44px] h-13 flex-1 rounded-xl border-zinc-200 font-semibold text-base transition-[transform,opacity,background-color,color] ease-house duration-200"
                                        onClick={() => setStep(1)}
                                    >
                                        Back
                                    </Button>
                                    <Button
                                        className="min-h-[44px] h-13 flex-[2] rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-base gap-2 transition-[transform,opacity,background-color,color] ease-house duration-200"
                                        onClick={handleSignUp}
                                        disabled={loading}
                                    >
                                        {loading ? "Creating..." : <><Check className="h-5 w-5" /> Finish setup</>}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>

                    <CardFooter className="justify-center border-t border-zinc-100 p-6">
                        <p className="text-sm font-medium text-zinc-600">
                            Already registered?{" "}
                            <Link
                                href={`/auth/login${redirectTo !== '/shop' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
                                className="text-amber-600 hover:underline font-semibold"
                            >
                                Log in
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}

export default function SignUpPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-medium text-zinc-600">Loading...</div>}>
            <SignUpForm />
        </Suspense>
    );
}
