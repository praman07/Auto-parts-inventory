import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { BarcodeError, BarcodeService } from "@/lib/barcode/service";

export const dynamic = "force-dynamic";

const AssignSchema = z.object({
  mode: z.enum(["generate", "assign"]),
  barcode: z.string().optional(),
  symbology: z.enum(["CODE-128", "EAN-13", "EAN-8", "UPC-A", "UPC-E", "QR"]).optional(),
  setPrimary: z.boolean().optional(),
});

const PatchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setPrimary"), barcodeId: z.string().min(1) }),
  z.object({
    action: z.literal("update"),
    barcodeId: z.string().min(1),
    barcode: z.string().min(1),
    symbology: z.enum(["CODE-128", "EAN-13", "EAN-8", "UPC-A", "UPC-E", "QR"]),
  }),
]);

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const data = await new BarcodeService(db, ctx).listForProduct(id);
    return NextResponse.json({ data });
  } catch (err) {
    if (err instanceof BarcodeError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.create");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = AssignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const service = new BarcodeService(db, ctx);
    const created =
      parsed.data.mode === "generate"
        ? await service.generateForProduct(id, parsed.data.setPrimary)
        : await service.assignBarcode(
            id,
            parsed.data.barcode ?? "",
            parsed.data.symbology ?? "EAN-13",
            parsed.data.setPrimary
          );
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    if (err instanceof BarcodeError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.update");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const service = new BarcodeService(db, ctx);
    if (parsed.data.action === "setPrimary") {
      await service.setPrimary(id, parsed.data.barcodeId);
    } else {
      await service.updateBarcode(id, parsed.data.barcodeId, parsed.data.barcode, parsed.data.symbology);
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof BarcodeError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.delete");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const barcodeId = new URL(request.url).searchParams.get("barcodeId");
  if (!barcodeId) return NextResponse.json({ error: "barcodeId is required" }, { status: 400 });

  try {
    await new BarcodeService(db, ctx).deleteBarcode(id, barcodeId);
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof BarcodeError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
