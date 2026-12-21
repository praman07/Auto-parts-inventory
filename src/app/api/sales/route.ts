import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

/**
 * Legacy unauthenticated Supabase service-role sales endpoint disabled.
 * Use authenticated, atomic /api/v2/sales instead.
 */
export async function POST(request: Request) {
  const { errorResponse } = await authorizeRequest(request, "sales.create");
  if (errorResponse) return errorResponse;

  return NextResponse.json(
    { error: "Legacy /api/sales is retired. Use /api/v2/sales." },
    { status: 410 }
  );
}
