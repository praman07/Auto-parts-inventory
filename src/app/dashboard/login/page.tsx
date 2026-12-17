"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogIn, ShieldCheck } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

export default function DashboardLoginPage() {
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading } = useTenant();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to initiate sign-in");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md rounded-[0.625rem]">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[0.625rem] bg-primary/10 text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <CardTitle>Workshop Admin Sign In</CardTitle>
          <CardDescription>
            Sign in with your Google account to manage your workshop inventory and sales.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full rounded-[0.625rem]"
          >
            <LogIn className="mr-2 h-4 w-4" />
            {loading ? "Redirecting to Google..." : "Sign in with Google"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
