import { createAuth } from "@/lib/auth";
import { getCloudflareEnv } from "@/lib/auth-helpers";

async function handleRequest(request: Request) {
  try {
    const { DB, env } = await getCloudflareEnv();
    const auth = createAuth(DB, env);
    return auth.handler(request);
  } catch (err) {
    console.error("[auth] route error:", err);
    return Response.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export const GET = handleRequest;
export const POST = handleRequest;
