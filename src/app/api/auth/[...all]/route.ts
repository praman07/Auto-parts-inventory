import { toNextJsHandler } from "better-auth/next-js";
import { createAuth } from "@/lib/auth";
import { getCloudflareDB } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

async function handleRequest(request: Request) {
  const db = await getCloudflareDB();
  const auth = createAuth(db);
  const handler = toNextJsHandler(auth);
  if (request.method === "GET") return handler.GET(request);
  if (request.method === "POST") return handler.POST(request);
  return new Response("Method Not Allowed", { status: 405 });
}

export const GET = handleRequest;
export const POST = handleRequest;
