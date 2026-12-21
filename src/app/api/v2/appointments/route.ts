import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const CreateJobSchema = z.object({
  customerId: z.string().min(1).nullable().optional(),
  vehicleId: z.string().min(1).nullable().optional(),
  notes: z.string().max(1000).optional(),
  scheduledAt: z.string().optional(),
});

const UpdateJobStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "in_progress", "completed", "cancelled"]),
});

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "jobs.read");
  if (errorResponse) return errorResponse;

  const res = await db
    .prepare(
      `SELECT j.id, j.customer_id, j.vehicle_id, j.sale_id, j.status, j.notes, j.scheduled_at, j.created_at,
              c.name AS customer_name, c.phone AS customer_phone,
              v.model_name AS vehicle_model
       FROM workshop_jobs j
       LEFT JOIN customers c ON c.id = j.customer_id AND c.business_id = j.business_id
       LEFT JOIN vehicles v ON v.id = j.vehicle_id AND v.business_id = j.business_id
       WHERE j.business_id = ?
       ORDER BY j.created_at DESC
       LIMIT 100`
    )
    .bind(ctx.businessId)
    .all();

  return NextResponse.json({ data: res.results ?? [] });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "jobs.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = CreateJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO workshop_jobs (id, business_id, customer_id, vehicle_id, status, notes, scheduled_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?)`
    )
    .bind(
      id,
      ctx.businessId,
      parsed.data.customerId ?? null,
      parsed.data.vehicleId ?? null,
      parsed.data.notes ?? null,
      parsed.data.scheduledAt ?? new Date().toISOString()
    )
    .run();

  return NextResponse.json({ data: { id, status: "pending" } }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "jobs.write");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = UpdateJobStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const res = await db
    .prepare(
      `UPDATE workshop_jobs
       SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND business_id = ?`
    )
    .bind(parsed.data.status, parsed.data.id, ctx.businessId)
    .run();

  if ((res.meta?.changes ?? 0) === 0) {
    return NextResponse.json({ error: "Appointment/job not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
