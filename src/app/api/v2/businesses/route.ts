import { NextResponse } from "next/server";
import { z } from "zod";
import { getCloudflareDB, requireAuth } from "@/lib/auth-helpers";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/perf/rate-limit";
import { createBusinessWithOwner, listUserBusinesses } from "@/lib/services/businesses";

export const dynamic = "force-dynamic";

const CreateBusinessSchema = z.object({
  name: z.string().trim().min(2, "Business name must be at least 2 characters").max(120),
  industryType: z
    .enum(["automobile_workshop", "spare_parts", "grocery_kirana", "general_inventory"])
    .optional(),
  currencySymbol: z.string().trim().min(1).max(8).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth(request.headers);
  if (errorResponse || !session?.user) {
    return errorResponse ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getCloudflareDB();
  const businesses = await listUserBusinesses(db, session.user.id);
  return NextResponse.json({ data: businesses });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireAuth(request.headers);
  if (errorResponse || !session?.user) {
    return errorResponse ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getCloudflareDB();
  const rl = await checkRateLimit(db, {
    key: `rl:businesses:create:${session.user.id}`,
    limit: 10,
    windowSeconds: 3600,
  });
  if (!rl.allowed) return rateLimitExceededResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => null);
  const parsed = CreateBusinessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid business details", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    // User ID and role_owner are enforced server-side from the Better Auth session
    const created = await createBusinessWithOwner(db, session.user.id, parsed.data);
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error("Failed to create business:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Failed to create business" }, { status: 500 });
  }
}
