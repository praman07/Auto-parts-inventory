import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Legacy password-verification endpoint disabled.
 * Authentication is handled exclusively by Better Auth (/api/auth/*).
 */
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error: "Legacy password authentication is disabled. Sign in with Google OAuth via /api/auth.",
    },
    { status: 410 }
  );
}
