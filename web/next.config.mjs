import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY_REDIRECTS } from "./lib/legacy-redirects.mjs";

/** @type {import('next').NextConfig} */

// The Next.js app lives in web/ inside a repository with a separate root pnpm
// workspace. Pin Turbopack to that repository root so lockfile discovery cannot
// silently choose a different workspace when npm installs the web app.
// The Cloudflare (OpenNext) build sets NEAS_OPENNEXT=1: OpenNext treats web/ (which
// has its own package-lock.json) as the project root, so tracing must stay inside web/.
const workspaceRoot = process.env.NEAS_OPENNEXT === "1"
  ? path.resolve(fileURLToPath(new URL(".", import.meta.url)))
  : path.resolve(fileURLToPath(new URL("..", import.meta.url)));

/** Content-Security-Policy, shipped in Report-Only first.
 *
 *  The public site loads Google Tag Manager, Google Fonts and YouTube embeds, and
 *  Next.js emits inline bootstrap scripts and styles. Enforcing a hand-written policy
 *  against that mix can silently break analytics or embeds in production, so this runs
 *  in Report-Only until real traffic shows no violations. Promote the header name to
 *  "Content-Security-Policy" only after the reports come back clean.
 */
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  // 'unsafe-inline' is required by Next.js' inline bootstrap and by GTM's snippet.
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://www.googletagmanager.com",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: workspaceRoot,
  turbopack: { root: workspaceRoot },
  outputFileTracingIncludes: { "/": ["./site/**/*"] },
  poweredByHeader: false,
  async redirects() {
    return [
      // Preserve the legacy Shopify collection URL and its existing backlinks.
      { source: "/collections/all", destination: "/store", permanent: true },
      // Legacy home.html URL (was handled by proxy.ts; a config redirect avoids
      // Node.js middleware, which OpenNext on Cloudflare does not support well).
      { source: "/home.html", destination: "/", permanent: true },
      // Old addresses from earlier versions of the site that Google still sends visitors to.
      ...LEGACY_REDIRECTS,
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      // Served over HTTPS on Vercel only. Deliberately WITHOUT includeSubDomains: webmail and
      // store subdomains were not verified as HTTPS-only, and HSTS is cached client-side for the
      // full max-age, so binding them is not quickly reversible. Add it only after checking each.
      { key: "Strict-Transport-Security", value: "max-age=63072000" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "X-DNS-Prefetch-Control", value: "off" },
      { key: "Content-Security-Policy-Report-Only", value: csp },
    ] }];
  },
};
export default nextConfig;
