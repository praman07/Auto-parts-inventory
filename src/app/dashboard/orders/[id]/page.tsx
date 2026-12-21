"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Package, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTenant } from "@/context/tenant-context";

interface SaleDetail {
  id: string;
  total_amount_minor: number;
  status: string;
  created_at: string;
  customer_name: string | null;
  customer_phone: string | null;
  staff_name: string | null;
  items: Array<{
    id: string;
    product_name: string | null;
    product_sku: string | null;
    quantity: number;
    unit_price_minor: number;
    subtotal_minor: number;
  }>;
}

export default function OrderDetailsPage() {
  const { activeBusiness } = useTenant();
  const [order, setOrder] = useState<SaleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    if (!activeBusiness || !params.id) return;
    setLoading(true);
    fetch(`/api/v2/sales/${params.id}`, {
      cache: "no-store",
      headers: { "x-business-id": activeBusiness.id },
    })
      .then(async (res) => {
        if (res.ok) {
          const json = (await res.json()) as { data?: SaleDetail };
          setOrder(json.data ?? null);
        }
      })
      .finally(() => setLoading(false));
  }, [activeBusiness, params.id]);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  if (!order) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Order not found</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="rounded-[0.625rem]">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Sales History
      </Button>

      <Card className="rounded-[0.625rem]">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>Sale #{order.id.slice(0, 8)}</span>
            <span className="text-sm font-semibold uppercase">{order.status}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex flex-wrap gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> Customer: {order.customer_name || "Walk-in"} {order.customer_phone ? `(${order.customer_phone})` : ""}
            </span>
            <span>Date: {new Date(order.created_at).toLocaleString()}</span>
            <span>Total: ₹{(Number(order.total_amount_minor) / 100).toLocaleString("en-IN")}</span>
          </div>

          <div className="space-y-2 border-t pt-3">
            <p className="font-medium flex items-center gap-1.5">
              <Package className="h-4 w-4" /> Line Items
            </p>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between border-b pb-2">
                <span>
                  {item.product_name || "Product"} {item.product_sku ? `(${item.product_sku})` : ""} × {item.quantity}
                </span>
                <span>₹{(Number(item.subtotal_minor) / 100).toLocaleString("en-IN")}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
