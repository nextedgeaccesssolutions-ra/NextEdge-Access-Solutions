import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeLegacySeoSettings } from "../lib/seo-normalization.ts";

const defaults = {
  title: "Rope Access Services Philippines | NextEdge Access Solutions",
  description: "NEAS delivers rope access, facade, NDT inspection, wind turbine, met mast and telecom services for industrial projects across the Philippines. Request a quote.",
};

test("upgrades only the exact legacy homepage SEO defaults", () => {
  const legacy = normalizeLegacySeoSettings({
    title: "NEAS - IRATA Rope Access & Height Safety, Philippines",
    description: "Rope access, NDT inspection, façade, telecom, met mast and wind turbine services, plus PPE supply for industrial projects across the Philippines.",
    canonical: "https://www.nextedge-access-solutions.com/",
    robotsIndex: true,
  }, defaults);
  assert.equal(legacy.title, defaults.title);
  assert.equal(legacy.description, defaults.description);
  assert.equal(legacy.canonical, "https://www.nextedge-access-solutions.com/");
  assert.equal(legacy.robotsIndex, true);
});

test("preserves administrator-authored SEO metadata", () => {
  const custom = normalizeLegacySeoSettings({
    title: "NEAS specialist project services",
    description: "Custom approved company description.",
  }, defaults);
  assert.equal(custom.title, "NEAS specialist project services");
  assert.equal(custom.description, "Custom approved company description.");
});

test("upgrades the previous built-in title so the homepage names the company", () => {
  const previous = normalizeLegacySeoSettings({
    title: "Rope Access & Industrial Services Philippines | NEAS",
    description: "Custom approved company description.",
  }, defaults);
  assert.equal(previous.title, defaults.title);
  assert.ok(previous.title.includes("NextEdge Access Solutions"));
  assert.ok(previous.title.length <= 60, "homepage title should fit in Google's results");
  assert.equal(previous.description, "Custom approved company description.");
});
