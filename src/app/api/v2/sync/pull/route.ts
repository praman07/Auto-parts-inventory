import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const PAGE_LIMIT = 200;

/**
 * Composite cursor format: "<updated_at>|<id>"
 * Deterministic ordering: ORDER BY updated_at ASC, id ASC
 */
function parseCursor(raw: string | null): { updatedAt: string; id: string } {
  if (!raw) return { updatedAt: "1970-01-01T00:00:00.000Z", id: "" };
  const idx = raw.indexOf("|");
  if (idx === -1) return { updatedAt: raw, id: "" };
  return { updatedAt: raw.slice(0, idx), id: raw.slice(idx + 1) };
}

export async function GET(request: Request) {
  const { ctx, db, errorResponse } = await authorizeRequest(request, "inventory.read");
  if (errorResponse) return errorResponse;

  const rawCursor = new URL(request.url).searchParams.get("cursor");
  const { updatedAt, id } = parseCursor(rawCursor);

  const res = await db
    .prepare(
      `SELECT id, business_id, name, sku, selling_price_minor, stock_quantity, version, updated_at, deleted_at
       FROM products
       WHERE business_id = ?
         AND (updated_at > ? OR (updated_at = ? AND id > ?))
       ORDER BY updated_at ASC, id ASC
       LIMIT ?`
    )
    .bind(ctx.businessId, updatedAt, updatedAt, id, PAGE_LIMIT + 1)
    .all<{
      id: string;
      business_id: string;
      name: string;
      sku: string | null;
      selling_price_minor: number;
      stock_quantity: number;
      version: number;
      updated_at: string;
      deleted_at: string | null;
    }>();

  const rows = res.results ?? [];
  const hasMore = rows.length > PAGE_LIMIT;
  const page = hasMore ? rows.slice(0, PAGE_LIMIT) : rows;
  const last = page[page.length - 1];
  const nextCursor = last ? `${last.updated_at}|${last.id}` : `${updatedAt}|${id}`;

  return NextResponse.json({
    products: page,
    hasMore,
    nextCursor,
  });
}
