import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const CreateCatalogItemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), name: z.string().trim().min(1).max(120) }),
  z.object({
    kind: z.literal("subcategory"),
    categoryId: z.string().min(1),
    name: z.string().trim().min(1).max(120),
  }),
  z.object({
    kind: z.literal("supplier"),
    name: z.string().trim().min(1).max(120),
    phone: z.string().max(40).optional(),
    contactPerson: z.string().max(120).optional(),
  }),
  z.object({ kind: z.literal("company"), name: z.string().trim().min(1).max(120) }),
  z.object({
    kind: z.literal("vehicle"),
    companyId: z.string().min(1),
    modelName: z.string().trim().min(1).max(120),
    yearOptional: z.string().max(20).optional(),
  }),
]);

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const [cats, subs, sups, comps, vehs] = await db.batch([
    db.prepare(`SELECT id, name FROM categories WHERE business_id = ? ORDER BY name ASC`).bind(ctx.businessId),
    db.prepare(`SELECT id, category_id, name FROM subcategories WHERE business_id = ? ORDER BY name ASC`).bind(ctx.businessId),
    db.prepare(`SELECT id, name, contact_person, phone FROM suppliers WHERE business_id = ? ORDER BY name ASC`).bind(ctx.businessId),
    db.prepare(`SELECT id, name FROM companies WHERE business_id = ? ORDER BY name ASC`).bind(ctx.businessId),
    db
      .prepare(
        `SELECT v.id, v.company_id, v.model_name, v.year_optional, c.name AS company_name
         FROM vehicles v
         INNER JOIN companies c ON c.id = v.company_id AND c.business_id = v.business_id
         WHERE v.business_id = ?
         ORDER BY c.name ASC, v.model_name ASC`
      )
      .bind(ctx.businessId),
  ]);

  return NextResponse.json({
    categories: cats.results ?? [],
    subcategories: subs.results ?? [],
    suppliers: sups.results ?? [],
    companies: comps.results ?? [],
    vehicles: vehs.results ?? [],
  });
}

export async function POST(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.create");
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = CreateCatalogItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const d = parsed.data;

  try {
    if (d.kind === "category") {
      await db
        .prepare(`INSERT INTO categories (id, business_id, name) VALUES (?, ?, ?)`)
        .bind(id, ctx.businessId, d.name)
        .run();
      return NextResponse.json({ data: { id, name: d.name } }, { status: 201 });
    }

    if (d.kind === "subcategory") {
      await db
        .prepare(`INSERT INTO subcategories (id, business_id, category_id, name) VALUES (?, ?, ?, ?)`)
        .bind(id, ctx.businessId, d.categoryId, d.name)
        .run();
      return NextResponse.json({ data: { id, category_id: d.categoryId, name: d.name } }, { status: 201 });
    }

    if (d.kind === "supplier") {
      await db
        .prepare(`INSERT INTO suppliers (id, business_id, name, contact_person, phone) VALUES (?, ?, ?, ?, ?)`)
        .bind(id, ctx.businessId, d.name, d.contactPerson ?? null, d.phone ?? null)
        .run();
      return NextResponse.json({ data: { id, name: d.name } }, { status: 201 });
    }

    if (d.kind === "company") {
      await db
        .prepare(`INSERT INTO companies (id, business_id, name) VALUES (?, ?, ?)`)
        .bind(id, ctx.businessId, d.name)
        .run();
      return NextResponse.json({ data: { id, name: d.name } }, { status: 201 });
    }

    await db
      .prepare(`INSERT INTO vehicles (id, business_id, company_id, model_name, year_optional) VALUES (?, ?, ?, ?, ?)`)
      .bind(id, ctx.businessId, d.companyId, d.modelName, d.yearOptional ?? null)
      .run();
    return NextResponse.json(
      { data: { id, company_id: d.companyId, model_name: d.modelName, year_optional: d.yearOptional ?? null } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create item" },
      { status: 400 }
    );
  }
}
