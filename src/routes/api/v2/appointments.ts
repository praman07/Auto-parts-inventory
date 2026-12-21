import { createFileRoute } from "@tanstack/react-router";
import * as mod from "../../../app/api/v2/appointments/route";

export const Route = createFileRoute("/api/v2/appointments")({
  server: {
    handlers: {
      GET: async ({ request, params }: { request: Request; params?: Record<string, string> }) => {
        const fn = (mod as Record<string, unknown>)["GET"] as ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>) | undefined;
        if (!fn) return new Response("Method Not Allowed", { status: 405 });
        return fn(request, { params: Promise.resolve((params ?? {}) as Record<string, string>) });
      },
      POST: async ({ request, params }: { request: Request; params?: Record<string, string> }) => {
        const fn = (mod as Record<string, unknown>)["POST"] as ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>) | undefined;
        if (!fn) return new Response("Method Not Allowed", { status: 405 });
        return fn(request, { params: Promise.resolve((params ?? {}) as Record<string, string>) });
      },
      PATCH: async ({ request, params }: { request: Request; params?: Record<string, string> }) => {
        const fn = (mod as Record<string, unknown>)["PATCH"] as ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>) | undefined;
        if (!fn) return new Response("Method Not Allowed", { status: 405 });
        return fn(request, { params: Promise.resolve((params ?? {}) as Record<string, string>) });
      },
    },
  },
});
