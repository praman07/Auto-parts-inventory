import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Default R2 incremental cache is optional; keep minimal for initial deployment.
});
