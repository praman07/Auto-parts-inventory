import type { D1Database } from "@cloudflare/workers-types";
import { createAuth } from "./auth";

let cachedProxyEnv: { DB: D1Database; env: Record<string, string | undefined> } | null = null;
let proxyInitPromise: Promise<{ DB: D1Database; env: Record<string, string | undefined> }> | null = null;

export async function getCloudflareEnv(): Promise<{
  DB: D1Database;
  env: Record<string, string | undefined>;
}> {
  if (cachedProxyEnv) return cachedProxyEnv;
  if (!proxyInitPromise) {
    proxyInitPromise = (async () => {
      const { getPlatformProxy } = await import("wrangler");
      const proxy = await getPlatformProxy({
        persist: { path: ".wrangler/state/v3" },
      });
      const env = proxy.env as unknown as Record<string, unknown>;
      cachedProxyEnv = {
        DB: env.DB as D1Database,
        env: env as Record<string, string | undefined>,
      };
      return cachedProxyEnv;
    })();
  }
  return proxyInitPromise;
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
