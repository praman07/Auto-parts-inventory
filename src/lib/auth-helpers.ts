import type { D1Database } from "@cloudflare/workers-types";
import { createAuth } from "./auth";

/**
 * Worker bindings (D1, secrets, vars). Under @cloudflare/vite-plugin the server
 * runs in workerd in dev too, so this is the same object locally and in prod.
 */
export async function getCloudflareEnv(): Promise<{
  DB: D1Database;
  env: Record<string, string | undefined>;
}> {
  const { env } = await import("cloudflare:workers");
  const bindings = env as unknown as Record<string, unknown>;
  if (!bindings.DB) {
    throw new Error("D1 binding `DB` is missing: check d1_databases in wrangler.jsonc");
  }
  return {
    DB: bindings.DB as D1Database,
    env: bindings as Record<string, string | undefined>,
  };
}

export async function getCloudflareDB(): Promise<D1Database> {
  const { DB } = await getCloudflareEnv();
  return DB;
}

export async function getAuthenticatedSession(reqHeaders?: Headers) {
  const { DB, env } = await getCloudflareEnv();
  const auth = createAuth(DB, env);
  const hdrs = reqHeaders ?? new Headers();
  return auth.api.getSession({ headers: hdrs });
}

export async function requireAuth(reqHeaders?: Headers) {
  const session = await getAuthenticatedSession(reqHeaders);
  if (!session || !session.user) {
    return {
      session: null,
      errorResponse: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, errorResponse: null };
}
