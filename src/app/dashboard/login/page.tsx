"use client";

import { useEffect, useState } from "react";
import { useRouter } from "@/lib/navigation";
import Link from "@/components/ui/app-link";
import Image from "@/components/ui/app-image";
import { ArrowRight, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";
import { MorphingLabel } from "@/components/ui/taste-primitives";

export default function DashboardLoginPage() {
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading } = useTenant();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const handleGoogleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
      if (res?.error) {
        toast.error(
          res.error.message ||
            "Auth backend unavailable (check Wrangler D1 & .dev.vars)"
        );
        setLoading(false);
        return;
      }
      if (res?.data && "url" in res.data && typeof res.data.url === "string") {
        window.location.assign(res.data.url);
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to initiate sign-in"
      );
      setLoading(false);
    }
  };

  return (
    <div className="taste-scope flex min-h-screen flex-col bg-[#ffffff] text-[#202020]">
      <header className="sticky top-0 z-30 flex h-12 items-center border-b border-black/[0.08] bg-white/82 px-6 backdrop-blur-[10px]">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#202020]"
        >
          <span className="grid h-6 w-6 place-items-center overflow-hidden rounded-[6px] bg-[#f7f7f7] outline outline-1 -outline-offset-1 outline-black/10 transition-transform duration-300 [transition-timing-function:var(--taste-spring)] group-hover:-rotate-6 group-hover:scale-105">
            <Image
              src="/logo.png"
              alt="Bhogal"
              width={20}
              height={20}
              className="h-5 w-5 object-cover"
            />
          </span>
          <span>Bhogal Auto</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-sm flex-1 items-center justify-center px-6 py-12">
        <form
          onSubmit={handleGoogleSignIn}
          className="taste-card w-full space-y-5 !border !border-black/[0.08] p-7"
        >
          <div className="space-y-1.5 text-center">
            <h1 className="text-[22px] font-medium leading-[1.15] tracking-[-0.015em] text-[#202020] text-balance">
              Sign in to workshop
            </h1>
            <p className="text-[13px] text-[#71717a]">
              Use your Google account to continue.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="taste-btn-primary inline-flex min-h-[34px] w-full cursor-pointer items-center justify-center px-4 py-2 text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-60"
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
        </form>
      </main>
    </div>
  );
}
