"use client";

import { useState, Suspense } from "react";
import { Button } from "@/components/ui/animated-button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/animated-card";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { LogIn, ChevronLeft } from "lucide-react";
import { signIn } from "@/lib/auth-client";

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
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <div className="mb-6">
          <Link href="/" className="inline-flex items-center text-sm text-zinc-500 hover:text-zinc-900">
            <ChevronLeft className="h-4 w-4 mr-1" /> Back to Home
          </Link>
        </div>

        <Card className="border-zinc-200 shadow-lg">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">Sign In</CardTitle>
            <CardDescription>
              Sign in securely with your Google account to access your workshop.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full h-11 rounded-[0.625rem]"
            >
              <LogIn className="mr-2 h-4 w-4" />
              {loading ? "Redirecting to Google..." : "Continue with Google"}
            </Button>
          </CardContent>
          <CardFooter className="text-xs text-zinc-500 justify-center">
            Protected by Better Auth &amp; Google OAuth
          </CardFooter>
        </Card>
      </motion.div>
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
