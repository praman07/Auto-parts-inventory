import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireAuth(request.headers);
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    user: {
      id: session!.user.id,
      name: session!.user.name,
      email: session!.user.email,
      image: session!.user.image,
      emailVerified: session!.user.emailVerified,
    },
    session: {
      id: session!.session.id,
      expiresAt: session!.session.expiresAt,
    },
  });
}
