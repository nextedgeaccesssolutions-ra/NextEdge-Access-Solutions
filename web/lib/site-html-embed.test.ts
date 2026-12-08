import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COOKIE_CONSENT_HTML, HOME_HTML } from "./site-html.generated";

const web = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

// Cloudflare Workers has no site/ folder at runtime, so the homepage must not read files.
describe("embedded homepage HTML (Cloudflare Workers)", () => {
  it("matches site/ exactly, so a stale generated file is caught", () => {
    expect(HOME_HTML).toBe(readFileSync(web("site/home.html"), "utf8"));
    expect(COOKIE_CONSENT_HTML).toBe(readFileSync(web("site/cookie-consent.html"), "utf8"));
  });

  it("renderHomepage does not use the filesystem", () => {
    const src = readFileSync(web("lib/homepage.ts"), "utf8");
    expect(src).not.toMatch(/node:fs|readFile|process\.cwd\(\)/);
  });
});
