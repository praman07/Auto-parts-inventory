import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const CreateCustomerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().max(40).optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().max(300).optional(),
  notes: z.string().max(500).optional(),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "customers.read");
  if (errorResponse) return errorResponse;

  const res = await db
    .prepare(
      `SELECT c.id, c.name, c.phone, c.email, c.address, c.notes, c.created_at,
              COALESCE(s.totalSpentMinor, 0) AS totalSpentMinor,
              COALESCE(j.bookings, 0) AS bookings,
              j.lastBooking AS lastBooking,
              j.vehiclesCsv AS vehiclesCsv
       FROM customers c
       LEFT JOIN (
         SELECT customer_id, SUM(total_amount_minor) AS totalSpentMinor
         FROM sales
         WHERE business_id = ? AND status = 'completed'
         GROUP BY customer_id
       ) s ON s.customer_id = c.id
       LEFT JOIN (
         SELECT w.customer_id, COUNT(*) AS bookings, MAX(w.scheduled_at) AS lastBooking,
                GROUP_CONCAT(DISTINCT v.model_name) AS vehiclesCsv
         FROM workshop_jobs w
         LEFT JOIN vehicles v ON v.id = w.vehicle_id AND v.business_id = w.business_id
         WHERE w.business_id = ?
         GROUP BY w.customer_id
       ) j ON j.customer_id = c.id
       WHERE c.business_id = ?
       ORDER BY c.created_at DESC
       LIMIT 100`
    )
    .bind(ctx.businessId, ctx.businessId, ctx.businessId)
    .all();

  const mapped = (res.results ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    email: r.email || r.phone || "—",
    phone: r.phone || null,
    address: r.address || null,
    notes: r.notes || null,
    bookings: Number(r.bookings ?? 0),
    lastBooking: r.lastBooking || r.created_at,
    vehicles: r.vehiclesCsv ? String(r.vehiclesCsv).split(",").filter(Boolean) : [],
    totalSpent: Number(r.totalSpentMinor ?? 0) / 100,
  }));

  return NextResponse.json({ data: mapped });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "customers.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = CreateCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO customers (id, business_id, name, phone, email, address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      ctx.businessId,
      parsed.data.name,
      parsed.data.phone || null,
      parsed.data.email || null,
      parsed.data.address || null,
      parsed.data.notes || null
    )
    .run();

  return NextResponse.json({ data: { id, ...parsed.data } }, { status: 201 });
}
