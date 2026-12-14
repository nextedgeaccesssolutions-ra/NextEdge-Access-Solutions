// Regression test for lib/legacy-redirects.mjs: every old address must land on a
// page that exists, and no rule may capture an address the site still serves.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { LEGACY_REDIRECTS } from "../lib/legacy-redirects.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const servicePages = read("../lib/service-pages.ts");
const serviceIds = [...servicePages.matchAll(/^    id: "([a-z0-9-]+)",$/gm)].map((m) => m[1]);
const appDir = new URL("../app/", import.meta.url);

// Use the same matcher Next.js uses for redirects.
const regexpModule = await import("next/dist/compiled/path-to-regexp/index.js").catch(() => import("path-to-regexp"));
const pathToRegexp = regexpModule.pathToRegexp ?? regexpModule.default?.pathToRegexp ?? regexpModule.default;
assert.equal(typeof pathToRegexp, "function", "could not load path-to-regexp");
const matches = (source, path) => pathToRegexp(source, [], { strict: false, sensitive: false, end: true }).test(path);
const redirectFor = (path) => LEGACY_REDIRECTS.find((rule) => matches(rule.source, path));

const DESTINATIONS = new Set(["/", "/about", "/services", "/store", "/store/harnesses", "/contact", ...serviceIds.map((id) => `/services/${id}`)]);

test("service catalogue is readable", () => {
  assert.ok(serviceIds.includes("rope-access") && serviceIds.includes("metmast-telecom"), "could not read service IDs");
});

test("every redirect is permanent and lands on a page that exists", () => {
  for (const rule of LEGACY_REDIRECTS) {
    assert.equal(rule.permanent, true, rule.source);
    assert.ok(DESTINATIONS.has(rule.destination), `${rule.source} points at ${rule.destination}, which is not a known page`);
  }
});

test("old addresses from Search Console are redirected to the closest page", () => {
  const expected = {
    "/about-us": "/about",
    "/company/about": "/about",
    "/company/certifications-partners": "/about",
    "/vision-mission/mission": "/about",
    "/nextedge-access-solutions": "/about",
    "/nextedge-access-solutions/year-1-foundation-market-positioning": "/about",
    "/our-team/julius-d-romero": "/about",
    "/home": "/",
    "/partners": "/",
    "/industrial-services": "/services",
    "/industrial-services/ndt-works-via-rope-access": "/services/ndt-inspection",
    "/industrial-services/commissioning-de-commissioning": "/services",
    "/commercial-services": "/services",
    "/wind-turbine-maintenance-services-1-1": "/services/wind-turbine",
    "/telecommunication-services": "/services/metmast-telecom",
    "/services/telecom-services": "/services/metmast-telecom",
    "/services/high-rise-repainting": "/services/coatings",
    "/services/window-resealing": "/services/rope-access",
    "/services/training-consultancy": "/services/training",
    "/industries": "/services",
    "/industries/telecom": "/services",
    "/resources/rope-access-safety-guide": "/services/rope-access",
    "/jobs/freelance-sales-engineer": "/contact",
    "/pages/contact-us": "/contact",
    "/pages/ppe-supplies": "/store",
    "/products/spark": "/store",
    "/collections/harness": "/store/harnesses",
    "/collections/harnesses": "/store/harnesses",
    "/collections/helmets": "/store",
    "/store/harness": "/store/harnesses",
    "/shop-1": "/store",
    "/anchor-bolts-system/hanger-plate": "/store",
    "/davit-arm-lifeline-system": "/store",
    "/store/ropes": "/store",
    "/store/back-up-device": "/store",
  };
  for (const [from, to] of Object.entries(expected)) {
    assert.equal(redirectFor(from)?.destination, to, from);
  }
});

test("pages the site still serves are never redirected", () => {
  const live = ["/", "/about", "/services", "/store", "/contact", "/our-clients", "/privacy-policy", "/cookie-policy",
    "/returns-policy", "/locations/marilao-bulacan", "/login", "/cart", "/links", "/admin", "/api/health",
    "/store/p/s6d9dea72b0", "/store/p/p009", "/store/harnesses", "/sitemap.xml", "/robots.txt", "/llms.txt",
    // Certificate checks are deliberately left alone.
    "/verified-certificates/neas-1-0001", "/pages/certificate-verifier-inspector",
    ...serviceIds.map((id) => `/services/${id}`)];
  for (const path of live) assert.equal(redirectFor(path), undefined, `${path} must not be redirected`);
});

test("redirect sources do not shadow an app route", () => {
  const removed = new Set(["home", "partners"]);
  const routeDirs = new Set(readdirSync(appDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name));
  for (const name of removed) assert.ok(!existsSync(new URL(name, appDir)), `app/${name} should be removed; it is redirected`);
  for (const rule of LEGACY_REDIRECTS) {
    const first = rule.source.split("/")[1].split(/[:(]/)[0];
    if (first === "services" || first === "store") continue; // nested paths are checked above
    assert.ok(!routeDirs.has(first), `${rule.source} would hide app/${first}`);
  }
});
