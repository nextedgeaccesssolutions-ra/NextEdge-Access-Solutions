import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
  new URL("../.github/workflows/store-autofix.yml", import.meta.url),
  "utf8"
);
const probe = readFileSync(
  new URL("./production-health-check.mjs", import.meta.url),
  "utf8"
);

test("production health watch is scheduled every 30 minutes and can be run manually", () => {
  assert.match(workflow, /schedule:\s*\n\s*- cron: ["']\*\/30 \* \* \* \*["']/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /issues:\s*write/);
});

test("production health watch uses least-privilege read-only repository access", () => {
  assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/);
  assert.doesNotMatch(workflow, /^\s+contents:\s*write\s*$/m);
});

test("production health probe covers core pages, SEO endpoints and database health", () => {
  const paths = [
    "/",
    "/services",
    "/about",
    "/contact",
    "/partners",
    "/our-clients",
    "/store",
    "/sitemap.xml",
    "/robots.txt",
    "/api/health",
  ];
  for (const path of paths) {
    assert.ok(
      probe.includes('path: "' + path + '"'),
      "missing probe for " + path
    );
  }
  assert.match(probe, /data\.database === "ok"/);
  assert.match(probe, /product JSON-LD seller field missing/);
});

test("production probe retries transient failures and has bounded request timeouts", () => {
  assert.match(probe, /maxAttempts = 3/);
  assert.match(probe, /AbortSignal\.timeout\(timeoutMs\)/);
  assert.match(probe, /redirect: "follow"/);
});

test("production health probe reports a machine-readable result to GitHub Actions", () => {
  assert.match(probe, /GITHUB_OUTPUT/);
  assert.match(probe, /GITHUB_STEP_SUMMARY/);
  assert.match(workflow, /node scripts\/production-health-check\.mjs/);
  assert.match(workflow, /steps\.probe\.outcome == 'failure'/);
});

test("Cloudflare challenges are reported as monitor access failures, not confirmed origin outages", () => {
  assert.match(probe, /origin health is UNVERIFIED, not confirmed down/);
  assert.match(probe, /do not bypass WAF by User-Agent/);
  assert.doesNotMatch(probe, /http\.user_agent contains/);
});


test("Cloudflare challenge produces a blocked monitoring verdict, not an outage verdict", () => {
  assert.match(probe, /const monitorBlocked = failures\.some/);
  assert.match(probe, /verdict === "blocked" \? "MONITORING BLOCKED — ORIGIN UNVERIFIED"/);
  assert.match(workflow, /steps\.probe\.outputs\.verdict == 'blocked'/);
  assert.match(workflow, /NEAS production monitor access blocked/);
  assert.match(workflow, /Do not bypass WAF or disable security/);
});
