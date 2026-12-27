/// <reference types="vite/client" />

// Worker runtime module (provided by workerd / @cloudflare/vite-plugin).
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
