"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Bike, Check, ChevronDown, ScanBarcode, Loader2, ArrowRight, RotateCcw, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Link from "@/components/ui/app-link";
import { useRouter, useSearchParams } from "@/lib/navigation";
import { useTenant } from "@/context/tenant-context";
import { useCatalog, invalidateAfterMutation } from "@/lib/api-hooks";
import { BarcodeLabel } from "@/components/barcode/barcode-label";
import { cn } from "@/lib/utils";

const field =
  "h-11 w-full rounded-[0.625rem] bg-white px-3.5 text-[15px] text-[var(--taste-ink)] shadow-[0_0_0_1px_var(--taste-line),0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-shadow duration-150 placeholder:text-zinc-400 focus:shadow-[0_0_0_1px_#3074fe,0_0_0_4px_rgba(48,116,254,0.15)] disabled:cursor-not-allowed disabled:opacity-50";
const label = "mb-1.5 block text-[13px] font-medium text-[var(--taste-ink)]";

type Saved = { id: string; name: string; barcode: string | null; barcodeError?: string };

export default function AddPartPage() {
  const { activeBusiness } = useTenant();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useSearchParams();
  const presetBarcode = params.get("barcode")?.trim() ?? "";
  const { data: catalog, refetch: refetchCatalog } = useCatalog();
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [barcodeMode, setBarcodeMode] = useState<"generate" | "existing">(presetBarcode ? "existing" : "generate");
  const [existingBarcode, setExistingBarcode] = useState(presetBarcode);

  const [showMore, setShowMore] = useState(false);
  const [sku, setSku] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [isUniversal, setIsUniversal] = useState(true);
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newSubcategoryName, setNewSubcategoryName] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [showAddBike, setShowAddBike] = useState(false);
  const [bikeCompanyName, setBikeCompanyName] = useState("");
  const [bikeModelName, setBikeModelName] = useState("");
  const [bikeYear, setBikeYear] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (presetBarcode) {
      setBarcodeMode("existing");
      setExistingBarcode(presetBarcode);
    }
  }, [presetBarcode]);

  const categories = catalog?.categories ?? [];
  const suppliers = catalog?.suppliers ?? [];
  const companies = catalog?.companies ?? [];
  const vehicles = catalog?.vehicles ?? [];
  const filteredSubs = (catalog?.subcategories ?? []).filter((s) => s.category_id === categoryId);

  const priceNum = Number(sellingPrice || 0);
  const costNum = Number(costPrice || 0);
  const margin = costNum > 0 && priceNum > 0 ? Math.round(((priceNum - costNum) / costNum) * 100) : null;
  const canSave = name.trim().length > 0 && sellingPrice !== "" && (barcodeMode === "generate" || existingBarcode.trim().length > 0);

  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness!.id },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, json };
  };

  const inlineCreate = async (payload: Record<string, unknown>, onSuccess: (id: string) => void) => {
    if (!activeBusiness) return;
    const { ok, json } = await post("/api/v2/catalog", payload);
    const data = json.data as { id?: string } | undefined;
    if (!ok || !data?.id) {
      toast.error((json.error as string) || "Couldn't add that");
      return;
    }
    invalidateAfterMutation(qc, activeBusiness.id, "catalog");
    await refetchCatalog();
    onSuccess(data.id);
  };

  const handleAddBike = async () => {
    if (!activeBusiness || !bikeCompanyName.trim() || !bikeModelName.trim()) {
      toast.error("Enter the bike's company and model");
      return;
    }
    let companyId = companies.find((c) => c.name.toLowerCase() === bikeCompanyName.trim().toLowerCase())?.id;
    if (!companyId) {
      const { json } = await post("/api/v2/catalog", { kind: "company", name: bikeCompanyName.trim() });
      companyId = (json.data as { id?: string } | undefined)?.id;
    }
    if (!companyId) return;
    await inlineCreate(
      { kind: "vehicle", companyId, modelName: bikeModelName.trim(), yearOptional: bikeYear.trim() || undefined },
      (id) => {
        setSelectedVehicleIds((prev) => [...prev, id]);
        setBikeCompanyName("");
        setBikeModelName("");
        setBikeYear("");
        setShowAddBike(false);
      }
    );
  };

  const attachBarcode = async (productId: string, mode: "generate" | "existing", code: string) => {
    const { ok, json } = await post(`/api/v2/products/${productId}/barcodes`, {
      mode: mode === "generate" ? "generate" : "assign",
      barcode: mode === "existing" ? code.trim() : undefined,
      symbology: "CODE-128",
      setPrimary: true,
    });
    const data = json.data as { barcode?: string } | undefined;
    if (ok && data?.barcode) return { barcode: data.barcode };
    return { error: (json.error as string) || "Barcode could not be created" };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || !canSave || submitting) return;
    setSubmitting(true);
    try {
      const { ok, json } = await post("/api/v2/products", {
        name: name.trim(),
        sku: sku.trim() || null,
        partNumber: partNumber.trim() || null,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
        supplierId: supplierId || null,
        costPriceMinor: Math.round(costNum * 100),
        sellingPriceMinor: Math.round(priceNum * 100),
        stockQuantity: Math.max(0, Math.floor(Number(stockQuantity || 0))),
        lowStockThreshold: Math.max(0, Math.floor(Number(lowStockThreshold || 5))),
        isUniversal,
        vehicleIds: isUniversal ? [] : selectedVehicleIds,
      });
      const id = json.id as string | undefined;
      if (!ok || !id) {
        toast.error((json.error as string) || "Couldn't save the part. Check the fields and try again.");
        return;
      }
      invalidateAfterMutation(qc, activeBusiness.id, "products");
      const result = await attachBarcode(id, barcodeMode, existingBarcode);
      setSaved({ id, name: name.trim(), barcode: result.barcode ?? null, barcodeError: result.error });
    } catch {
      toast.error("Network problem — the part wasn't saved. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const retryBarcode = async () => {
    if (!saved) return;
    setRetrying(true);
    const result = await attachBarcode(saved.id, "generate", "");
    setRetrying(false);
    setSaved({ ...saved, barcode: result.barcode ?? null, barcodeError: result.error });
  };

  const resetForAnother = () => {
    setSaved(null);
    setName("");
    setSellingPrice("");
    setCostPrice("");
    setStockQuantity("0");
    setSku("");
    setPartNumber("");
    setBarcodeMode("generate");
    setExistingBarcode("");
    requestAnimationFrame(() => nameRef.current?.focus());
  };

  return (
    <div className="taste-scope">
      <AnimatePresence mode="wait" initial={false}>
        {saved ? (
          <motion.section
            key="saved"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="mx-auto grid max-w-4xl items-center gap-10 pt-6 md:grid-cols-[1fr_minmax(0,320px)] md:pt-14"
            aria-live="polite"
          >
            <div className="space-y-5">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-medium text-emerald-700 ring-1 ring-emerald-200/70">
                <Check className="h-3.5 w-3.5" /> Saved to inventory
              </p>
              <h1 className="break-words text-[28px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--taste-ink)] sm:text-[34px]">
                {saved.name}
              </h1>
              <p className="max-w-md text-[14px] leading-relaxed text-[var(--taste-ink-soft)]">
                {saved.barcode
                  ? "Stick the label on the part or shelf. Scanning it adds the part to a session in one beep."
                  : "The part is saved, but it has no barcode yet."}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {saved.barcode && (
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard/stock/scan")}
                    className="taste-btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 text-[14px] font-medium transition-transform active:scale-[0.97]"
                  >
                    <ScanBarcode className="h-4 w-4" /> Scan it now <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetForAnother}
                  className="taste-btn-secondary inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 text-[14px] font-medium transition-transform active:scale-[0.97]"
                >
                  <Plus className="h-4 w-4" /> Add another
                </button>
                <Link href="/dashboard/inventory" className="px-2 text-[13px] font-medium text-[var(--taste-ink-soft)] underline-offset-4 hover:text-[var(--taste-ink)] hover:underline">
                  View products
                </Link>
              </div>
            </div>

            <div>
              {saved.barcode ? (
                <BarcodeLabel code={saved.barcode} productName={saved.name} />
              ) : (
                <div role="alert" className="space-y-3 rounded-[0.75rem] bg-amber-50 p-5 ring-1 ring-amber-200/80">
                  <p className="flex items-center gap-2 text-[14px] font-medium text-amber-950">
                    <AlertCircle className="h-4 w-4" /> {saved.barcodeError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void retryBarcode()}
                    disabled={retrying}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-[0.625rem] bg-amber-950 px-3 text-[13px] font-medium text-amber-50 disabled:opacity-60"
                  >
                    {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    Generate one instead
                  </button>
                </div>
              )}
            </div>
          </motion.section>
        ) : (
          <motion.form
            key="form"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16"
          >
            <div className="min-w-0 space-y-8">
              <div className="space-y-2">
                <Link href="/dashboard/inventory" className="text-[13px] font-medium text-[var(--taste-ink-soft)] hover:text-[var(--taste-ink)]">
                  ← Products
                </Link>
                <h1 className="text-[26px] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--taste-ink)] sm:text-[30px]">Add a part</h1>
                <p className="text-[14px] text-[var(--taste-ink-soft)]">Name and price are enough to start. We&apos;ll make the barcode.</p>
              </div>

              <div className="space-y-5">
                <div>
                  <label htmlFor="part-name" className={label}>Part name</label>
                  <input
                    id="part-name"
                    ref={nameRef}
                    autoFocus
                    required
                    maxLength={200}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Brake pad set — front, Splendor+"
                    className={cn(field, "h-12 text-[16px]")}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="sell" className={label}>Selling price</label>
                    <MoneyInput id="sell" value={sellingPrice} onChange={setSellingPrice} required />
                  </div>
                  <div>
                    <label htmlFor="cost" className={label}>
                      Cost price <span className="font-normal text-[var(--taste-ink-soft)]">(optional)</span>
                    </label>
                    <MoneyInput id="cost" value={costPrice} onChange={setCostPrice} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="stock" className={label}>On shelf now</label>
                    <input id="stock" type="number" min="0" inputMode="numeric" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className={field} />
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {margin !== null && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn("text-[13px]", margin < 0 ? "text-red-600" : "text-[var(--taste-ink-soft)]")}
                    >
                      {margin < 0 ? `Selling below cost (${margin}%)` : `${margin}% margin`}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <fieldset className="space-y-3">
                <legend className={label}>Barcode</legend>
                <div className="inline-flex rounded-[0.75rem] bg-[var(--taste-surface-muted)] p-1" role="radiogroup">
                  {(["generate", "existing"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={barcodeMode === m}
                      onClick={() => setBarcodeMode(m)}
                      className={cn(
                        "relative cursor-pointer rounded-[0.5rem] px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                        barcodeMode === m ? "text-[var(--taste-ink)]" : "text-[var(--taste-ink-soft)] hover:text-[var(--taste-ink)]"
                      )}
                    >
                      {barcodeMode === m && (
                        <motion.span layoutId="barcode-mode" className="absolute inset-0 rounded-[0.5rem] bg-white shadow-[0_0_0_1px_var(--taste-line),0_1px_2px_rgba(0,0,0,0.06)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                      )}
                      <span className="relative">{m === "generate" ? "Make one for me" : "It already has one"}</span>
                    </button>
                  ))}
                </div>
                <AnimatePresence initial={false}>
                  {barcodeMode === "existing" && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <label htmlFor="existing-code" className="sr-only">Existing barcode</label>
                      <input
                        id="existing-code"
                        value={existingBarcode}
                        onChange={(e) => setExistingBarcode(e.target.value)}
                        placeholder="Scan or type the code on the box"
                        autoComplete="off"
                        className={cn(field, "font-mono")}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </fieldset>

              {/* Progressive disclosure: everything else */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  aria-expanded={showMore}
                  className="flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[var(--taste-ink-soft)] hover:text-[var(--taste-ink)]"
                >
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showMore && "rotate-180")} />
                  {showMore ? "Fewer details" : "More details — SKU, category, supplier, bikes"}
                </button>
                <AnimatePresence initial={false}>
                  {showMore && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-5 pt-5">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="sku" className={label}>SKU</label>
                            <input id="sku" maxLength={64} value={sku} onChange={(e) => setSku(e.target.value)} className={field} />
                          </div>
                          <div>
                            <label htmlFor="pn" className={label}>Part number</label>
                            <input id="pn" maxLength={64} value={partNumber} onChange={(e) => setPartNumber(e.target.value)} className={field} />
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <PickOrCreate
                            id="category"
                            label="Category"
                            value={categoryId}
                            onChange={(v) => {
                              setCategoryId(v);
                              setSubcategoryId("");
                            }}
                            options={categories}
                            newValue={newCategoryName}
                            setNewValue={setNewCategoryName}
                            onCreate={() =>
                              void inlineCreate({ kind: "category", name: newCategoryName.trim() }, (id) => {
                                setCategoryId(id);
                                setNewCategoryName("");
                              })
                            }
                          />
                          <PickOrCreate
                            id="subcategory"
                            label="Subcategory"
                            value={subcategoryId}
                            onChange={setSubcategoryId}
                            options={filteredSubs}
                            disabled={!categoryId}
                            disabledHint="Pick a category first"
                            newValue={newSubcategoryName}
                            setNewValue={setNewSubcategoryName}
                            onCreate={() =>
                              void inlineCreate({ kind: "subcategory", categoryId, name: newSubcategoryName.trim() }, (id) => {
                                setSubcategoryId(id);
                                setNewSubcategoryName("");
                              })
                            }
                          />
                          <PickOrCreate
                            id="supplier"
                            label="Supplier"
                            value={supplierId}
                            onChange={setSupplierId}
                            options={suppliers}
                            newValue={newSupplierName}
                            setNewValue={setNewSupplierName}
                            onCreate={() =>
                              void inlineCreate({ kind: "supplier", name: newSupplierName.trim() }, (id) => {
                                setSupplierId(id);
                                setNewSupplierName("");
                              })
                            }
                          />
                          <div>
                            <label htmlFor="low" className={label}>Warn me when stock drops to</label>
                            <input id="low" type="number" min="0" inputMode="numeric" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className={field} />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[var(--taste-ink)]">
                              <input type="checkbox" checked={isUniversal} onChange={(e) => setIsUniversal(e.target.checked)} className="h-4 w-4 accent-[#3074fe]" />
                              Fits all bikes
                            </label>
                            <button type="button" onClick={() => setShowAddBike((v) => !v)} className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#3074fe]">
                              <Bike className="h-3.5 w-3.5" /> Add a bike model
                            </button>
                          </div>
                          {showAddBike && (
                            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
                              <input aria-label="Bike company" placeholder="Company (Honda)" value={bikeCompanyName} onChange={(e) => setBikeCompanyName(e.target.value)} className={field} />
                              <input aria-label="Bike model" placeholder="Model (Activa 6G)" value={bikeModelName} onChange={(e) => setBikeModelName(e.target.value)} className={field} />
                              <input aria-label="Year" placeholder="Year" value={bikeYear} onChange={(e) => setBikeYear(e.target.value)} className={field} />
                              <button type="button" onClick={() => void handleAddBike()} className="taste-btn-secondary min-h-[44px] cursor-pointer px-3 text-[13px] font-medium">Save</button>
                            </div>
                          )}
                          {!isUniversal && (
                            <div className="flex flex-wrap gap-1.5">
                              {vehicles.length === 0 && <p className="text-[13px] text-[var(--taste-ink-soft)]">No bike models yet — add one above.</p>}
                              {vehicles.map((v) => {
                                const on = selectedVehicleIds.includes(v.id);
                                return (
                                  <button
                                    key={v.id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => setSelectedVehicleIds((prev) => (on ? prev.filter((x) => x !== v.id) : [...prev, v.id]))}
                                    className={cn(
                                      "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-medium transition-colors active:scale-95",
                                      on ? "bg-[#3074fe] text-white" : "bg-[var(--taste-surface-muted)] text-[var(--taste-ink)] hover:bg-zinc-200/70"
                                    )}
                                  >
                                    {on && <Check className="h-3 w-3" />}
                                    {v.company_name ? `${v.company_name} ` : ""}
                                    {v.model_name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex items-center gap-3 border-t border-black/[0.06] pt-6">
                <button
                  type="submit"
                  disabled={!canSave || submitting}
                  className="taste-btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-5 text-[14px] font-medium transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Saving…" : barcodeMode === "generate" ? "Save & make barcode" : "Save part"}
                </button>
                {!canSave && !submitting && (
                  <span className="text-[12.5px] text-[var(--taste-ink-soft)]">
                    {!name.trim() ? "Add a name" : sellingPrice === "" ? "Add a selling price" : "Enter the existing barcode"}
                  </span>
                )}
              </div>
            </div>

            {/* Live preview of what will be printed */}
            <aside className="hidden min-w-0 lg:sticky lg:top-6 lg:block" aria-label="Label preview">
              <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--taste-ink-soft)]">Label preview</p>
              <div className="taste-card space-y-4 p-6">
                <div>
                  <p className="line-clamp-2 break-words text-[17px] font-medium leading-snug text-[var(--taste-ink)]">
                    {name.trim() || <span className="text-zinc-300">Part name</span>}
                  </p>
                  <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] tabular-nums text-[var(--taste-ink)]">
                    {sellingPrice ? `₹${Number(sellingPrice).toLocaleString("en-IN")}` : <span className="text-zinc-300">₹0</span>}
                  </p>
                </div>
                {barcodeMode === "existing" && existingBarcode.trim() ? (
                  <BarcodeLabel code={existingBarcode.trim()} productName={name || "Part"} compact />
                ) : (
                  <div className="grid h-[92px] place-items-center rounded-[0.625rem] bg-[repeating-linear-gradient(90deg,#e4e4e7_0_2px,transparent_2px_5px,#e4e4e7_5px_6px,transparent_6px_10px)] opacity-60">
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-[var(--taste-ink-soft)]">INT-•••••••••••• on save</span>
                  </div>
                )}
              </div>
            </aside>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function MoneyInput({ id, value, onChange, required }: { id: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] text-[var(--taste-ink-soft)]">₹</span>
      <input id={id} type="number" step="0.01" min="0" inputMode="decimal" required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" className={cn(field, "pl-8 tabular-nums")} />
    </div>
  );
}

function PickOrCreate({
  id,
  label: text,
  value,
  onChange,
  options,
  disabled,
  disabledHint,
  newValue,
  setNewValue,
  onCreate,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; name: string }[];
  disabled?: boolean;
  disabledHint?: string;
  newValue: string;
  setNewValue: (v: string) => void;
  onCreate: () => void;
}) {
  const [creating, setCreating] = useState(false);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-[13px] font-medium text-[var(--taste-ink)]">{text}</label>
        {!disabled && (
          <button type="button" onClick={() => setCreating((v) => !v)} className="cursor-pointer text-[12px] font-medium text-[#3074fe]">
            {creating ? "Cancel" : "+ New"}
          </button>
        )}
      </div>
      {creating ? (
        <div className="flex gap-2">
          <input
            autoFocus
            aria-label={`New ${text.toLowerCase()}`}
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (newValue.trim()) {
                  onCreate();
                  setCreating(false);
                }
              }
            }}
            placeholder={`New ${text.toLowerCase()}`}
            className={field}
          />
          <button
            type="button"
            disabled={!newValue.trim()}
            onClick={() => {
              onCreate();
              setCreating(false);
            }}
            className="taste-btn-secondary min-h-[44px] cursor-pointer px-3 text-[13px] font-medium disabled:opacity-40"
          >
            Add
          </button>
        </div>
      ) : (
        <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={cn(field, "cursor-pointer appearance-none pr-8")}>
          <option value="">{disabled ? disabledHint : `Choose ${text.toLowerCase()}`}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      )}
    </div>
  );
}
