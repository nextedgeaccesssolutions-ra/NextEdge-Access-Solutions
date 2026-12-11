import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../app/layout.tsx");
const settings = read("../lib/settings.ts");
const sitemap = read("../app/sitemap.ts");
const robots = read("../app/robots.ts");
const servicePages = read("../lib/service-pages.ts");
const sitemapRoutes = read("../lib/sitemap-routes.ts");
const nextConfig = read("../next.config.mjs");
const heroCarousel = read("../lib/hero-carousel.ts");
const adminPage = read("../app/admin/page.tsx");
const adminShell = read("../app/admin/AdminShell.tsx");

assert.match(layout, /metadataBase:\s*new URL\("https:\/\/www\.nextedge-access-solutions\.com"\)/, "metadataBase must use the canonical public domain");
assert.match(layout, /NextEdge Access Solutions \(NEAS\) OPC/, "organization identity must be present");
assert.match(layout, /Marilao, Bulacan/, "homepage metadata must use the verified NEAS base location");
assert.match(layout, /across the Philippines/, "homepage metadata must state the national service area");
assert.doesNotMatch(layout, /Based in Cebu|rope access Cebu/i, "stale Cebu location targeting must not return");
assert.match(layout, /rope access Bulacan/i, "local SEO terms must match the verified base location");
assert.match(settings, /canonical:\s*"https:\/\/www\.nextedge-access-solutions\.com\//, "default canonical setting must match metadataBase");
assert.ok(settings.includes('title: "Rope Access Services Philippines | NextEdge Access Solutions"'), "default homepage title must lead with the primary service and market and name the company");
assert.match(settings, /robotsIndex:\s*true/, "default SEO configuration must remain indexable");
assert.ok(nextConfig.includes('{ source: "/collections/all", destination: "/store", permanent: true }'), "legacy Shopify collection URL must permanently redirect to the current store");
assert.match(heroCarousel, /Rope Access & Industrial Services Across the Philippines/, "default homepage hero must expose the primary service and national market");
assert.ok(adminPage.includes("searchParams: Promise<{ [key: string]: string | string[] | undefined }>"), "admin route must read the requested section server-side");
assert.match(adminShell, /useState<AdminSection>\(initialSection\)/, "admin panel must render the requested section immediately");
assert.match(sitemap, /getStaticSitemapEntries\(origin, now\)/, "sitemap must include approved static routes");
assert.match(sitemap, /dedupePublicProducts/, "sitemap must deduplicate public product routes");
assert.match(robots, /sitemap:\s*`\$\{origin\}\/sitemap\.xml`/, "robots.txt must advertise the generated sitemap");
assert.match(sitemapRoutes, /SERVICE_PAGES\.map/, "all service landing pages must remain in the generated sitemap");
for (const route of ["/admin", "/account", "/api/"]) {
  assert.ok(robots.includes(route), "robots.txt must disallow private route " + route);
}
const serviceArray = servicePages.split("export const SERVICE_PAGES: ServicePage[] = [")[1]?.split("\n];")[0] ?? "";
const serviceCount = (serviceArray.match(/\bid:\s*"/g) || []).length;
const descriptionCount = (serviceArray.match(/metaDescription:/g) || []).length;
const headingCount = (serviceArray.match(/\bh1:/g) || []).length;
assert.equal(serviceCount, 9, "all nine service landing pages must remain available");
const pageTitles = [...serviceArray.matchAll(/^\s+title:\s*"([^"]+)"/gm)].map(match => match[1]);
const pageDescriptions = [...serviceArray.matchAll(/metaDescription:\s*"([^"]+)"/g)].map(match => match[1]);
assert.equal(pageTitles.length, serviceCount, "every service page must have one SEO title");
assert.equal(new Set(pageTitles).size, pageTitles.length, "service page SEO titles must be unique");
assert.ok(pageTitles.every(title => title.length <= 60), "service page SEO titles should stay within the 60-character editorial target");
assert.equal(pageDescriptions.length, serviceCount, "every service page must have one literal meta description");
assert.ok(pageDescriptions.every(description => description.length <= 165), "service page descriptions should remain concise");
assert.equal(descriptionCount, serviceCount, "every service page must define a meta description");
assert.equal(headingCount, serviceCount, "every service page must define one H1 source field");

console.log("NEAS SEO contract passed: canonical host, verified location, robots, sitemap and service-page metadata.");
