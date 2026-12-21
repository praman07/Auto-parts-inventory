import type { D1Database } from "@cloudflare/workers-types";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createAuth } from "./auth";

export async function getCloudflareDB(): Promise<D1Database> {
  // Dynamically import @opennextjs/cloudflare so local Node/test contexts don't crash at module load
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const ctx = await getCloudflareContext({ async: true });
  return (ctx.env as { DB: D1Database }).DB;
}

export async function getAuthenticatedSession(reqHeaders?: Headers) {
  const db = await getCloudflareDB();
  const auth = createAuth(db);
  const hdrs = reqHeaders ?? (await headers());
  return auth.api.getSession({ headers: hdrs });
}

export async function requireAuth(reqHeaders?: Headers) {
  const session = await getAuthenticatedSession(reqHeaders);
  if (!session || !session.user) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, errorResponse: null };
}
