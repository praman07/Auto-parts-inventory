"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2 } from "lucide-react";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

export default function BusinessOnboardingPage() {
  const { user, loading: authLoading, refreshSessionAndBusinesses } = useTenant();
  const router = useRouter();
  const [name, setName] = useState("");
  const [industryType, setIndustryType] = useState("automobile_workshop");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/dashboard/login");
    }
  }, [authLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Business name must be at least 2 characters");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v2/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), industryType }),
      });

      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error || "Failed to create business");
      }

      await refreshSessionAndBusinesses();
      toast.success("Business created!");
      router.replace("/dashboard");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not create business");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user) return <div className="min-h-screen bg-background" />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md rounded-[0.625rem]">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <Building2 className="h-5 w-5" />
            <span className="text-xs font-medium uppercase tracking-wider">Onboarding</span>
          </div>
          <CardTitle>Create Your Business</CardTitle>
          <CardDescription>
            Set up your workshop or store to start managing inventory and sales.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="biz-name">
                Business Name
              </label>
              <Input
                id="biz-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bhogal Auto Service"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="biz-industry">
                Industry
              </label>
              <select
                id="biz-industry"
                value={industryType}
                onChange={(e) => setIndustryType(e.target.value)}
                className="w-full h-10 rounded-[0.625rem] border bg-background px-3 text-sm"
              >
                <option value="automobile_workshop">Automobile Workshop</option>
                <option value="spare_parts">Automobile Spare Parts</option>
                <option value="grocery_kirana">Grocery / Kirana Store</option>
                <option value="general_inventory">General Inventory</option>
              </select>
            </div>

            <Button type="submit" disabled={submitting} className="w-full rounded-[0.625rem]">
              {submitting ? "Creating Business..." : "Create Business"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
