import { afterEach, describe, expect, it } from "vitest";
import { isProduction } from "./is-production";

const saved = { v: process.env.VERCEL_ENV, n: process.env.NEAS_ENV };
afterEach(() => { process.env.VERCEL_ENV = saved.v; process.env.NEAS_ENV = saved.n; });

describe("isProduction", () => {
  it("is true on Cloudflare production (NEAS_ENV)", () => {
    delete process.env.VERCEL_ENV; process.env.NEAS_ENV = "production";
    expect(isProduction()).toBe(true);
  });
  it("is true on Vercel production", () => {
    process.env.VERCEL_ENV = "production"; delete process.env.NEAS_ENV;
    expect(isProduction()).toBe(true);
  });
  it("is false for previews and local runs", () => {
    process.env.VERCEL_ENV = "preview"; delete process.env.NEAS_ENV;
    expect(isProduction()).toBe(false);
    delete process.env.VERCEL_ENV;
    expect(isProduction()).toBe(false);
  });
});
