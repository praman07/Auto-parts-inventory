"use client";

import { useCallback, useEffect, useState } from "react";
import { Truck, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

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
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");

  const loadSuppliers = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/suppliers", {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: SupplierRow[] };
      setSuppliers(json.data ?? []);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !name.trim()) return;
    const res = await fetch("/api/v2/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
      body: JSON.stringify({ name: name.trim(), phone: phone.trim() || undefined, city: city.trim() || undefined }),
    });
    if (!res.ok) {
      toast.error("Failed to create supplier");
      return;
    }
    toast.success("Supplier added");
    setName("");
    setPhone("");
    setCity("");
    void loadSuppliers();
  };

  const handleDelete = async (id: string) => {
    if (!activeBusiness) return;
    const res = await fetch(`/api/v2/suppliers?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      toast.success("Supplier deleted");
      void loadSuppliers();
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <Truck className="h-5 w-5" /> Suppliers
      </h1>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Add Supplier</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input placeholder="Supplier name *" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Button type="submit" className="rounded-[0.625rem]">
              <Plus className="h-4 w-4 mr-1" /> Add Supplier
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Supplier Directory</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {suppliers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No suppliers added yet.</p>
          ) : (
            suppliers.map((s) => (
              <div key={s.id} className="flex items-center justify-between border rounded-[0.625rem] p-3 text-sm">
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {[s.contact_person, s.phone, s.city].filter(Boolean).join(" · ") || "No contact details"}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void handleDelete(s.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
