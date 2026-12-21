"use client";

import { useState, Suspense } from "react";
import Link from "@/components/ui/app-link";
import Image from "@/components/ui/app-image";
import { useSearchParams } from "@/lib/navigation";
import { toast } from "sonner";
import { ArrowRight, ChevronLeft, Loader2, ShieldCheck } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { MorphingLabel, TasteGoldBadge } from "@/components/ui/taste-primitives";

function LoginForm() {
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signIn.social({
        provider: "google",
        callbackURL: redirectTo,
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to start Google sign-in");
      setLoading(false);
    }
  };

  return (
    <div className="taste-scope min-h-screen bg-[#ffffff] text-[#202020] flex flex-col">
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-black/[0.08] bg-white/82 px-6 backdrop-blur-[10px]">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#202020]"
        >
          <span className="grid h-6 w-6 place-items-center overflow-hidden rounded-[6px] bg-[#f7f7f7] outline outline-1 -outline-offset-1 outline-black/10 transition-transform duration-300 [transition-timing-function:var(--taste-spring)] group-hover:-rotate-6 group-hover:scale-105">
            <Image src="/logo.png" alt="Bhogal" width={20} height={20} className="h-5 w-5 object-cover" />
          </span>
          <span>Bhogal Auto</span>
        </Link>

        <Link
          href="/"
          className="taste-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[12.5px] font-medium"
        >
          <ChevronLeft className="h-3.5 w-3.5 text-[#71717a]" strokeWidth={1.75} />
          <span>Back to Home</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <div className="taste-card relative w-full overflow-hidden p-7">
          <div className="mb-5 flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#f7f7f7] px-2.5 py-1 text-[11px] font-medium text-[#71717a]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#3074fe]" strokeWidth={1.75} />
              <span>Account Access</span>
            </div>
            <TasteGoldBadge label="Secure OAuth" />
          </div>

          <h1 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-[#202020] text-balance">
            Sign in to your account
          </h1>
          <p className="mt-2.5 text-[14px] leading-[1.5] text-[#71717a] text-pretty">
            Continue securely with your Google account to access your workshop and orders.
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="taste-btn-primary inline-flex min-h-[32px] w-full cursor-pointer items-center justify-center px-4 py-2 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              <MorphingLabel
                active={loading}
                idle={
                  <>
                    <span>Continue with Google</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </>
                }
                done={
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Redirecting…</span>
                  </>
                }
              />
            </button>
          </div>

          <p className="mt-5 text-center text-[11px] text-[#71717a]">
            Protected by Better Auth &amp; Google OAuth
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#ffffff]" />}>
      <LoginForm />
    </Suspense>
  );
}
