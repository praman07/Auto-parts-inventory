"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Bike, Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

interface CatalogItem { id: string; name: string; }
interface SubcategoryItem { id: string; category_id: string; name: string; }
interface VehicleItem { id: string; company_id: string; model_name: string; year_optional?: string | null; company_name?: string; }

export default function NewInventoryProductPage() {
  const { activeBusiness } = useTenant();
  const router = useRouter();

  const [categories, setCategories] = useState<CatalogItem[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<CatalogItem[]>([]);
  const [companies, setCompanies] = useState<CatalogItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [isUniversal, setIsUniversal] = useState(true);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Inline creation states
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [showAddBike, setShowAddBike] = useState(false);
  const [bikeCompanyName, setBikeCompanyName] = useState("");
  const [bikeModelName, setBikeModelName] = useState("");
  const [bikeYear, setBikeYear] = useState("");

  const loadCatalog = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/catalog", {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      categories: CatalogItem[];
      subcategories: SubcategoryItem[];
      suppliers: CatalogItem[];
      companies: CatalogItem[];
      vehicles: VehicleItem[];
    };
    setCategories(data.categories ?? []);
    setSubcategories(data.subcategories ?? []);
    setSuppliers(data.suppliers ?? []);
    setCompanies(data.companies ?? []);
    setVehicles(data.vehicles ?? []);
  }, [activeBusiness]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const inlineCreate = async (payload: Record<string, unknown>, onSuccess: (id: string) => void) => {
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => ({}))) as { data?: { id: string }; error?: string };
    if (!res.ok || !json.data?.id) {
      toast.error(json.error || "Failed to add item");
      return;
    }
    await loadCatalog();
    onSuccess(json.data.id);
  };

  const handleAddBike = async () => {
    if (!bikeCompanyName.trim() || !bikeModelName.trim()) {
      toast.error("Enter bike company and model name");
      return;
    }
    let company = companies.find((c) => c.name.toLowerCase() === bikeCompanyName.trim().toLowerCase());
    if (!company && activeBusiness) {
      const res = await fetch("/api/v2/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
        body: JSON.stringify({ kind: "company", name: bikeCompanyName.trim() }),
      });
      const json = (await res.json()) as { data?: CatalogItem };
      company = json.data;
    }
    if (!company) return;

    await inlineCreate(
      {
        kind: "vehicle",
        companyId: company.id,
        modelName: bikeModelName.trim(),
        yearOptional: bikeYear.trim() || undefined,
      },
      (newVehicleId) => {
        setSelectedVehicleIds((prev) => [...prev, newVehicleId]);
        setBikeCompanyName("");
        setBikeModelName("");
        setBikeYear("");
        setShowAddBike(false);
        toast.success("Bike added and selected");
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/v2/products", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
        body: JSON.stringify({
          name: name.trim(),
          sku: sku.trim() || null,
          partNumber: partNumber.trim() || null,
          categoryId: categoryId || null,
          subcategoryId: subcategoryId || null,
          supplierId: supplierId || null,
          costPriceMinor: Math.round(Number(costPrice || 0) * 100),
          sellingPriceMinor: Math.round(Number(sellingPrice || 0) * 100),
          stockQuantity: Math.max(0, Math.floor(Number(stockQuantity || 0))),
          lowStockThreshold: Math.max(0, Math.floor(Number(lowStockThreshold || 5))),
          isUniversal,
          vehicleIds: isUniversal ? [] : selectedVehicleIds,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Failed to create product");
        return;
      }
      toast.success("Product saved to inventory");
      router.push("/dashboard/inventory");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSubs = subcategories.filter((s) => s.category_id === categoryId);

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-6 space-y-4">
      <Link href="/dashboard/inventory" className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Inventory
      </Link>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle>Add New Inventory Item</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium">Product Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Castrol Power1 10W-40" />
              </div>
              <div>
                <label className="text-xs font-medium">SKU / Part Number</label>
                <div className="flex gap-2">
                  <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU" />
                  <Input value={partNumber} onChange={(e) => setPartNumber(e.target.value)} placeholder="Part #" />
                </div>
              </div>
            </div>

            {/* Category + Inline Add */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId(""); }}
                  className="w-full h-9 rounded-[0.625rem] border bg-background px-3 text-sm"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <Input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="New category..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-[0.625rem]"
                    onClick={() => {
                      if (!newCategoryName.trim()) return;
                      void inlineCreate({ kind: "category", name: newCategoryName.trim() }, (id) => {
                        setCategoryId(id);
                        setNewCategoryName("");
                        toast.success("Category created");
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>
              </div>

              {/* Subcategory + Inline Add */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Classification / Subcategory</label>
                <select
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  disabled={!categoryId}
                  className="w-full h-9 rounded-[0.625rem] border bg-background px-3 text-sm disabled:opacity-50"
                >
                  <option value="">Select Subcategory</option>
                  {filteredSubs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <Input
                    value={newSubcategoryName}
                    onChange={(e) => setNewSubcategoryName(e.target.value)}
                    placeholder={categoryId ? "New subcategory..." : "Select category first"}
                    disabled={!categoryId}
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!categoryId}
                    className="h-8 rounded-[0.625rem]"
                    onClick={() => {
                      if (!categoryId || !newSubcategoryName.trim()) return;
                      void inlineCreate(
                        { kind: "subcategory", categoryId, name: newSubcategoryName.trim() },
                        (id) => {
                          setSubcategoryId(id);
                          setNewSubcategoryName("");
                          toast.success("Subcategory created");
                        }
                      );
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Supplier + Inline Add */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Supplier</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full h-9 rounded-[0.625rem] border bg-background px-3 text-sm"
                >
                  <option value="">Select Supplier</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <Input
                    value={newSupplierName}
                    onChange={(e) => setNewSupplierName(e.target.value)}
                    placeholder="New supplier name..."
                    className="h-9 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 rounded-[0.625rem]"
                    onClick={() => {
                      if (!newSupplierName.trim()) return;
                      void inlineCreate({ kind: "supplier", name: newSupplierName.trim() }, (id) => {
                        setSupplierId(id);
                        setNewSupplierName("");
                        toast.success("Supplier created");
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Pricing, Stock & Maintenance Threshold */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium">Cost Price (₹)</label>
                <Input type="number" step="0.01" min="0" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium">Selling Price (₹)</label>
                <Input type="number" step="0.01" min="0" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium">Initial Stock</label>
                <Input type="number" min="0" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} required />
              </div>
              <div>
                <label className="text-xs font-medium">Low-Stock Limit</label>
                <Input type="number" min="0" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} required />
              </div>
            </div>

            {/* Bike Compatibility + Add a Bike */}
            <div className="space-y-2 border rounded-[0.625rem] p-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" checked={isUniversal} onChange={(e) => setIsUniversal(e.target.checked)} />
                  Universal Fit (All Bikes)
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-[0.625rem]"
                  onClick={() => setShowAddBike((v) => !v)}
                >
                  <Bike className="h-3.5 w-3.5 mr-1" /> Add a Bike
                </Button>
              </div>

              {showAddBike && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t">
                  <Input placeholder="Company (e.g. Honda)" value={bikeCompanyName} onChange={(e) => setBikeCompanyName(e.target.value)} />
                  <Input placeholder="Model (e.g. Activa 6G)" value={bikeModelName} onChange={(e) => setBikeModelName(e.target.value)} />
                  <Input placeholder="Year (opt)" value={bikeYear} onChange={(e) => setBikeYear(e.target.value)} />
                  <Button type="button" onClick={() => void handleAddBike()} className="rounded-[0.625rem]">
                    Save Bike
                  </Button>
                </div>
              )}

              {!isUniversal && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {vehicles.map((v) => {
                    const active = selectedVehicleIds.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          setSelectedVehicleIds((prev) =>
                            active ? prev.filter((id) => id !== v.id) : [...prev, v.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs border flex items-center gap-1 ${active ? "bg-primary text-primary-foreground" : "bg-background"}`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {v.company_name ? `${v.company_name} ` : ""}{v.model_name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Button type="submit" disabled={submitting} className="w-full rounded-[0.625rem]">
              {submitting ? "Saving..." : "Save Product"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
