"use client";

import { useCallback, useEffect, useState } from "react";
import { Receipt, RotateCcw, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";
import { toast } from "sonner";

interface SaleRow {
  id: string;
  total_amount_minor: number;
  status: string;
  created_at: string;
}

export default function OrdersPage() {
  const { activeBusiness } = useTenant();
  const [sales, setSales] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSales = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const res = await fetch("/api/v2/sales?limit=50", {
        cache: "no-store",
        headers: { "x-business-id": activeBusiness.id },
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: SaleRow[] };
        setSales(json.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const handleCancel = async (saleId: string) => {
    if (!activeBusiness) return;
    const res = await fetch(`/api/v2/sales/${saleId}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-business-id": activeBusiness.id },
      body: JSON.stringify({ reason: "Cancelled from orders", idempotencyKey: crypto.randomUUID() }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      toast.error(json.error || "Could not cancel sale");
      return;
    }
    toast.success("Sale cancelled and stock restored");
    void loadSales();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Receipt className="h-5 w-5" /> Sales History
        </h1>
        <Button variant="outline" size="sm" onClick={() => void loadSales()} className="rounded-[0.625rem]">
          <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
        </Button>
      </div>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="text-base">Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading sales...</p>
          ) : sales.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales recorded yet.</p>
          ) : (
            sales.map((s) => (
              <div key={s.id} className="flex items-center justify-between border rounded-[0.625rem] p-3 text-sm">
                <Link href={`/dashboard/orders/${s.id}`} className="hover:underline">
                  <p className="font-medium">₹{(Number(s.total_amount_minor) / 100).toLocaleString("en-IN")}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(s.created_at).toLocaleString()} · Status: <span className="font-semibold">{s.status}</span>
                  </p>
                </Link>
                {s.status === "completed" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCancel(s.id)}
                    className="rounded-[0.625rem]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1" /> Cancel &amp; Restore Stock
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
