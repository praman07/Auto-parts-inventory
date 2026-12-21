import { createFileRoute } from "@tanstack/react-router";
import * as mod from "../../../../../app/api/platform/businesses/[id]/status/route";

export const Route = createFileRoute("/api/platform/businesses/$id/status")({
  server: {
    handlers: {
      PATCH: async ({ request, params }: { request: Request; params?: Record<string, string> }) => {
        const fn = (mod as Record<string, unknown>)["PATCH"] as ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>) | undefined;
        if (!fn) return new Response("Method Not Allowed", { status: 405 });
        return fn(request, { params: Promise.resolve((params ?? {}) as Record<string, string>) });
      },
    },
  },
});
