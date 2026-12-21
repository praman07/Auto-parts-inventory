"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Truck, Plus, Trash2, Phone, MapPin } from "lucide-react";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";
import {
  PageContainer,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SearchField,
  FormSection,
  FormField,
  EmptyState,
  LoadingState,
  ErrorState,
  MobileDataCard,
} from "@/components/admin/ui";

interface SupplierRow {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  city: string | null;
}

export default function SuppliersPage() {
  const { activeBusiness } = useTenant();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [adding, setAdding] = useState(false);

  const loadSuppliers = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/suppliers", {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (!res.ok) throw new Error("Could not load suppliers.");
      const json = (await res.json()) as { data?: SupplierRow[] };
      setSuppliers(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load suppliers.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.phone ?? "").toLowerCase().includes(q) ||
        (s.city ?? "").toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !name.trim()) return;
    setAdding(true);
    try {
      const res = await fetch("/api/v2/suppliers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-business-id": activeBusiness.id,
        },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || undefined,
          city: city.trim() || undefined,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to add supplier");
        return;
      }
      toast.success("Supplier added");
      setName("");
      setPhone("");
      setCity("");
      void loadSuppliers();
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string, supplierName: string) => {
    if (!activeBusiness) return;
    if (!window.confirm(`Remove supplier "${supplierName}"?`)) return;
    const res = await fetch(`/api/v2/suppliers?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      toast.success("Supplier removed");
      void loadSuppliers();
    } else {
      toast.error("Could not remove supplier");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Suppliers"
        description="Manage the distributors and shops you buy stock from."
      />

      <FormSection title="Add Supplier" description="Enter basic contact details to save a supplier.">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
          <FormField label="Supplier Name" htmlFor="sup-name" required>
            <input
              id="sup-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sharma Auto Parts"
              className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </FormField>
          <FormField label="Phone" htmlFor="sup-phone">
            <input
              id="sup-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile number"
              className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </FormField>
          <FormField label="City" htmlFor="sup-city">
            <input
              id="sup-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City or area"
              className="h-12 w-full rounded-[0.625rem] border border-border bg-background px-3.5 text-[16px] outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
            />
          </FormField>
          <PrimaryButton type="submit" loading={adding} className="w-full md:w-auto">
            <Plus className="h-4 w-4" />
            <span>Add Supplier</span>
          </PrimaryButton>
        </form>
      </FormSection>

      <div className="space-y-4">
        <SearchField
          label="Search suppliers"
          value={search}
          onChange={setSearch}
          placeholder="Search by name, phone, or city…"
        />

        {error ? (
          <ErrorState message={error} onRetry={() => void loadSuppliers()} />
        ) : loading ? (
          <LoadingState rows={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No suppliers found"
            description="Add your first supplier above to track purchase orders and contact info."
          />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((s) => (
              <MobileDataCard
                key={s.id}
                leading={
                  <div className="space-y-1">
                    <p className="text-[16px] font-semibold text-foreground">{s.name}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[14px] text-muted-foreground">
                      {s.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          {s.phone}
                        </span>
                      )}
                      {s.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {s.city}
                        </span>
                      )}
                      {!s.phone && !s.city && <span>No contact details added</span>}
                    </div>
                  </div>
                }
                trailing={
                  <SecondaryButton
                    type="button"
                    aria-label={`Remove ${s.name}`}
                    onClick={() => void handleDelete(s.id, s.name)}
                    className="min-h-[44px] border-red-200 px-3 text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Remove</span>
                  </SecondaryButton>
                }
              />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
