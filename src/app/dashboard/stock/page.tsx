"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, History, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTenant } from "@/context/tenant-context";

interface StockMovementRow {
  id: string;
  product_name: string;
  product_sku: string | null;
  type: string;
  quantity: number;
  notes: string | null;
  user_name: string | null;
  created_at: string;
}

export default function StockMovementsPage() {
  const { activeBusiness } = useTenant();
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const loadMovements = useCallback(async () => {
    if (!activeBusiness) return;
    const res = await fetch("/api/v2/stock", {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: StockMovementRow[] };
      setMovements(json.data ?? []);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadMovements();
  }, [loadMovements]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return movements.filter((m) => {
      const matchesType = typeFilter === "all" || m.type === typeFilter;
      const matchesSearch =
        !q ||
        m.product_name.toLowerCase().includes(q) ||
        (m.product_sku ?? "").toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [movements, search, typeFilter]);

  const stockIn = filtered.filter((m) => m.quantity > 0).reduce((s, m) => s + m.quantity, 0);
  const stockOut = filtered.filter((m) => m.quantity < 0).reduce((s, m) => s + Math.abs(m.quantity), 0);
  const netChange = stockIn - stockOut;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <h1 className="text-xl font-bold flex items-center gap-2">
        <History className="h-5 w-5" /> Stock Movements
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">STOCK IN</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-500">+{stockIn}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">STOCK OUT</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold text-rose-500">-{stockOut}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">NET CHANGE</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{netChange >= 0 ? `+${netChange}` : netChange}</CardContent>
        </Card>
        <Card className="rounded-[0.625rem]">
          <CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">MOVEMENTS</CardTitle></CardHeader>
          <CardContent className="text-2xl font-bold">{filtered.length}</CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search part or SKU..." className="pl-9" />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-9 rounded-[0.625rem] border bg-background px-3 text-sm"
        >
          <option value="all">All Types</option>
          <option value="sale">Sale</option>
          <option value="purchase">Purchase</option>
          <option value="adjustment">Adjustment</option>
          <option value="cancellation">Cancellation</option>
          <option value="initial">Initial</option>
        </select>
      </div>

      <Card className="rounded-[0.625rem]">
        <CardContent className="p-4 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No movements found.</p>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="flex items-center justify-between border rounded-[0.625rem] p-3 text-sm">
                <div className="flex items-center gap-3">
                  {m.quantity >= 0 ? (
                    <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 text-rose-500" />
                  )}
                  <div>
                    <p className="font-medium">{m.product_name} {m.product_sku ? `(${m.product_sku})` : ""}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.type.toUpperCase()} · {m.notes || "—"} · {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span className={`font-bold ${m.quantity >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                  {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
