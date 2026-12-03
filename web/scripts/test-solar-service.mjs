import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizeLegacySolarServiceMetadata } from "../lib/service-page-seo-normalization.ts";

const pages = readFileSync(new URL("../lib/service-pages.ts", import.meta.url), "utf8");
const services = readFileSync(new URL("../lib/services.ts", import.meta.url), "utf8");
const home = readFileSync(new URL("../site/home.html", import.meta.url), "utf8");
const sitemapTest = readFileSync(new URL("../lib/sitemap-routes.test.ts", import.meta.url), "utf8");

test("solar energy industrial service has a canonical slug, SEO metadata and quote scope", () => {
  assert.match(pages, /id: "solar-energy-industrial"/);
  assert.match(pages, /Solar Energy Project Support Philippines/);
  assert.match(pages, /metaDescription:/);
  assert.ok(pages.includes("scope: ["));
  assert.ok(pages.includes("faqs: ["));
  assert.match(pages, /enquiryLabel: "Solar Energy & Industrial Services"/);
});

test("migrates only the known legacy solar SEO fields and preserves custom edits", () => {
  const base = {
    id: "solar-energy-industrial",
    title: "Solar Energy Project Support Philippines | NEAS",
    h1: "Solar Energy & Industrial Services in the Philippines",
    metaDescription: "Specialist access, solar site inspection and cleaning support, structural assessment and industrial maintenance for Philippine solar EPC and O&M projects.",
  };
  const migrated = normalizeLegacySolarServiceMetadata({
    ...base,
    title: "Solar Energy & Industrial Services Philippines | NEAS",
    h1: "Solar Energy & Industrial Services",
    metaDescription: "NEAS supports solar energy and industrial projects in the Philippines with specialist access, project support, inspection, maintenance and industrial services.",
  }, base);
  assert.equal(migrated.title, base.title);
  assert.equal(migrated.h1, base.h1);
  assert.equal(migrated.metaDescription, base.metaDescription);

  const custom = normalizeLegacySolarServiceMetadata({
    ...base,
    title: "Custom solar service title",
    h1: "Custom solar heading",
    metaDescription: "Custom solar description.",
  }, base);
  assert.equal(custom.title, "Custom solar service title");
  assert.equal(custom.h1, "Custom solar heading");
  assert.equal(custom.metaDescription, "Custom solar description.");
});

test("solar service is linked from homepage and has matching service metadata", () => {
  assert.ok(home.includes('href="/services/solar-energy-industrial"'));
  assert.match(services, /"solar-energy-industrial"/);
});

test("sitemap tests require the new service page to be indexed", () => {
  assert.match(sitemapTest, /solar-energy-industrial/);
});
