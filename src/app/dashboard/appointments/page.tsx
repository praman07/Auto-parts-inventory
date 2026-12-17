"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

interface AppointmentRow {
  id: string;
  customer_name: string | null;
  customer_phone: string | null;
  vehicle_model: string | null;
  status: string;
  notes: string | null;
  scheduled_at: string;
}

interface CustomerOption { id: string; name: string; phone?: string | null; }
interface VehicleOption { id: string; model_name: string; company_name?: string; }

export default function AppointmentsPage() {
  const { activeBusiness } = useTenant();
  const [jobs, setJobs] = useState<AppointmentRow[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);

  const [customerId, setCustomerId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [notes, setNotes] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  const loadAll = useCallback(async () => {
    if (!activeBusiness) return;
    const headers = { "x-business-id": activeBusiness.id };
    const [jRes, cRes, catRes] = await Promise.all([
      fetch("/api/v2/appointments", { cache: "no-store", headers }),
      fetch("/api/v2/customers", { cache: "no-store", headers }),
      fetch("/api/v2/catalog", { cache: "no-store", headers }),
    ]);
    if (jRes.ok) {
      const j = (await jRes.json()) as { data?: AppointmentRow[] };
      setJobs(j.data ?? []);
    }
    if (cRes.ok) {
      const c = (await cRes.json()) as { data?: CustomerOption[] };
      setCustomers(c.data ?? []);
    }
    if (catRes.ok) {
      const cat = (await catRes.json()) as { vehicles?: VehicleOption[] };
      setVehicles(cat.vehicles ?? []);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
      body: JSON.stringify({
        customerId: customerId || null,
        vehicleId: vehicleId || null,
        notes: notes.trim() || undefined,
        scheduledAt: scheduledAt || new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      toast.error("Failed to create appointment");
      return;
    }
    toast.success("Appointment created");
    setNotes("");
    void loadAll();
  };

  const updateStatus = async (id: string, status: string) => {
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/appointments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast.success(`Status updated to ${status}`);
      void loadAll();
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <Calendar className="h-5 w-5" /> Workshop Appointments &amp; Jobs
      </h1>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">New Appointment</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="h-9 rounded-[0.625rem] border bg-background px-3 text-sm"
            >
              <option value="">Select Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ""}</option>
              ))}
            </select>

            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="h-9 rounded-[0.625rem] border bg-background px-3 text-sm"
            >
              <option value="">Select Vehicle (opt)</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.company_name ? `${v.company_name} ` : ""}{v.model_name}</option>
              ))}
            </select>

            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />

            <div className="flex gap-2">
              <Input placeholder="Service notes..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              <Button type="submit" className="rounded-[0.625rem]">
                <Plus className="h-4 w-4 mr-1" /> Book
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Scheduled Jobs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {jobs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No appointments scheduled.</p>
          ) : (
            jobs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 border rounded-[0.625rem] p-3 text-sm">
                <div>
                  <p className="font-medium">{j.customer_name || "Walk-in Customer"} {j.vehicle_model ? `· ${j.vehicle_model}` : ""}</p>
                  <p className="text-xs text-muted-foreground">{j.notes || "General service"} · {j.scheduled_at}</p>
                </div>
                <select
                  value={j.status}
                  onChange={(e) => void updateStatus(j.id, e.target.value)}
                  className="h-8 rounded-[0.625rem] border bg-background px-2 text-xs font-medium"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
