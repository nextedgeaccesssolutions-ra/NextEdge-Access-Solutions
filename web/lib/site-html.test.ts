import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COOKIE_CONSENT_HTML, HOME_HTML } from "./site-html.generated";

// Workers has no site/ folder at runtime, so the homepage HTML is embedded at build
// time. This fails if site/ was edited without re-running scripts/embed-site.mjs.
const site = (name: string) => readFileSync(fileURLToPath(new URL(`../site/${name}`, import.meta.url)), "utf8");

describe("embedded site HTML", () => {
  it("matches site/home.html", () => expect(HOME_HTML).toBe(site("home.html")));
  it("matches site/cookie-consent.html", () => expect(COOKIE_CONSENT_HTML).toBe(site("cookie-consent.html")));
});
