"use client";

import { useState, Suspense } from "react";
import { Button } from "@/components/ui/animated-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/animated-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LogIn, ChevronLeft } from "lucide-react";
import { signIn } from "@/lib/auth-client";

function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const searchParams = useSearchParams();
  const router = useRouter();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Enter your email and password");
      return;
    }
    setLoading(true);
    try {
      const { error } = await signIn.email({
        email: email.trim(),
        password,
        callbackURL: redirectTo,
      });
      if (error) {
        toast.error(error.message || "Invalid email or password");
        return;
      }
      toast.success("Signed in successfully");
      router.replace(redirectTo);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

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
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] text-sm font-medium text-zinc-600 hover:text-amber-600 transition-[transform,opacity,background-color,color] ease-house duration-200"
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Back to home
          </Link>
        </div>

        <Card className="border-zinc-200 shadow-sm bg-white">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900">Sign in</CardTitle>
            <CardDescription className="text-zinc-600">
              Sign in with your email and password to access your workshop.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="text-sm font-medium text-zinc-700">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="owner@bhogalauto.com"
                  className="min-h-[44px] h-12 text-base"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password" className="text-sm font-medium text-zinc-700">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="min-h-[44px] h-12 text-base"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-base transition-[transform,opacity,background-color,color] ease-house duration-200"
              >
                <LogIn className="mr-2 h-4 w-4" />
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-zinc-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-2 text-zinc-500">or</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full min-h-[44px] h-12 rounded-xl text-base font-medium border-zinc-200 hover:bg-zinc-50 transition-[transform,opacity,background-color,color] ease-house duration-200"
            >
              <LogIn className="mr-2 h-4 w-4" />
              {loading ? "Redirecting to Google..." : "Continue with Google"}
            </Button>
          </CardContent>
          <CardFooter className="text-xs text-zinc-500 justify-center">
            Protected by Better Auth &amp; Google OAuth
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-50" />}>
      <LoginForm />
    </Suspense>
  );
}
