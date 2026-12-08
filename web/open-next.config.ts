import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Next.js app deployed to the Cloudflare Worker `nextedge-access-solutions`.
// NEAS_OPENNEXT keeps Next's file tracing inside web/ (see next.config.mjs).
const config = defineCloudflareConfig();
config.buildCommand = "node scripts/embed-site.mjs && NEAS_OPENNEXT=1 npx next build";
export default config;
