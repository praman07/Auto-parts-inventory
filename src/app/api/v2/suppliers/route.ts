import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";
import { SupplierRepository } from "@/lib/repositories/customers-suppliers";

export const dynamic = "force-dynamic";

const CreateSupplierSchema = z.object({
  name: z.string().trim().min(1).max(120),
  contact_person: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().max(100).optional(),
  gst_number: z.string().max(30).optional(),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "suppliers.read");
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? 50);
  const offset = Number(url.searchParams.get("offset") ?? 0);
  const data = await new SupplierRepository(db, ctx).list(limit, offset);
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "suppliers.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = CreateSupplierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO suppliers (id, business_id, name, contact_person, phone, email, city, gst_number)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      ctx.businessId,
      parsed.data.name,
      parsed.data.contact_person || null,
      parsed.data.phone || null,
      parsed.data.email || null,
      parsed.data.city || null,
      parsed.data.gst_number || null
    )
    .run();

  return NextResponse.json({ data: { id, ...parsed.data } }, { status: 201 });
}

export async function DELETE(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "suppliers.write");
  if (errorResponse) return errorResponse;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const deleted = await new SupplierRepository(db, ctx).delete(id);
  if (!deleted) return NextResponse.json({ error: "Supplier not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
