/**
 * True only on the live site. Vercel sets VERCEL_ENV; the Cloudflare Worker sets
 * NEAS_ENV=production (web/wrangler.jsonc). Gates real social publishing and the
 * scheduled jobs so previews and local runs never touch live channels.
 */
export function isProduction(): boolean {
  return process.env.VERCEL_ENV === "production" || process.env.NEAS_ENV === "production";
}
