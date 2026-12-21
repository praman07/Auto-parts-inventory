import { NextResponse } from "next/server";
import { authorizeRequest } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { errorResponse } = await authorizeRequest(request, "jobs.write");
  if (errorResponse) return errorResponse;

  return NextResponse.json(
    { error: "Legacy notification endpoint retired." },
    { status: 410 }
  );
}
