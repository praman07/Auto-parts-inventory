"use client";

import { LogOut, Building2, UserCircle } from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import {
  PageContainer,
  PageHeader,
  FormSection,
  StatusBadge,
  SecondaryButton,
} from "@/components/admin/ui";

export default function DashboardProfilePage() {
  const { user, activeBusiness, businesses, logout } = useTenant();
  const router = useRouter();

  return (
    <PageContainer className="max-w-2xl">
      <PageHeader
        title="Profile"
        description="View your account details and connected businesses."
      />

      <FormSection title="Account Details">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-border bg-muted text-foreground">
            <UserCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-foreground">
              {user?.name || "Account Owner"}
            </p>
            <p className="truncate text-[14px] text-muted-foreground">
              {user?.email || "—"}
            </p>
          </div>
        </div>
      </FormSection>

      <FormSection title={`Your Businesses (${businesses.length})`}>
        <div className="space-y-2.5">
          {businesses.map((b) => {
            const isActive = activeBusiness?.id === b.id;
            return (
              <div
                key={b.id}
                className="flex items-center justify-between gap-3 rounded-[0.625rem] border border-border bg-background p-3.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="truncate text-[15px] font-medium text-foreground">
                    {b.name}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isActive && <StatusBadge label="Active" tone="success" />}
                  <StatusBadge
                    label={b.role_id.replace("role_", "")}
                    tone="neutral"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </FormSection>

      <div>
        <SecondaryButton
          type="button"
          className="w-full border-red-200 text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10 sm:w-auto"
          onClick={async () => {
            await logout();
            router.replace("/dashboard/login");
          }}
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </SecondaryButton>
      </div>
    </PageContainer>
  );
}
