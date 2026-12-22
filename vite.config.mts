import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackStart({
      srcDirectory: "src",
      router: {
        routesDirectory: "routes",
        generatedRouteTree: "routeTree.gen.ts",
      },
    }),
    react(),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  ssr: {
    external: ["better-auth", "kysely-d1", "wrangler"],
  },
  server: {
    port: 3000,
    host: true,
  },
});
