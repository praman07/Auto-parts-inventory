"use client";

import { User, LogOut, Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";

export default function DashboardProfilePage() {
  const { user, activeBusiness, businesses, logout } = useTenant();
  const router = useRouter();

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <User className="h-5 w-5" /> Account Profile
      </h1>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">{user?.name || "Authenticated User"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">Email: {user?.email || "—"}</p>
          <div className="space-y-1">
            <p className="font-medium flex items-center gap-1.5">
              <Building2 className="h-4 w-4" /> Businesses ({businesses.length})
            </p>
            {businesses.map((b) => (
              <div key={b.id} className="text-xs border rounded-[0.625rem] p-2 flex justify-between">
                <span>{b.name} {activeBusiness?.id === b.id ? "(Active)" : ""}</span>
                <span className="uppercase">{b.role_id.replace("role_", "")}</span>
              </div>
            ))}
          </div>
          <Button
            variant="destructive"
            size="sm"
            className="rounded-[0.625rem]"
            onClick={async () => {
              await logout();
              router.replace("/dashboard/login");
            }}
          >
            <LogOut className="h-4 w-4 mr-1.5" /> Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
