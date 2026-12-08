import { afterEach, describe, expect, it, vi } from "vitest";

describe("lazy database client", () => {
  const saved = { DATABASE_URL: process.env.DATABASE_URL, POSTGRES_URL: process.env.POSTGRES_URL };
  afterEach(() => {
    process.env.DATABASE_URL = saved.DATABASE_URL;
    process.env.POSTGRES_URL = saved.POSTGRES_URL;
    vi.resetModules();
    delete (globalThis as { __neasSql?: unknown }).__neasSql;
  });

  it("uses DATABASE_URL set after the module loaded (Cloudflare Workers per-request env)", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_URL;
    delete (globalThis as { __neasSql?: unknown }).__neasSql;
    vi.resetModules();
    const { sql } = await import("@/lib/db");
    process.env.DATABASE_URL = "postgres://u:p@ep-example-pooler.neon.example/neas";
    expect(sql.options.host).toEqual(["ep-example-pooler.neon.example"]);
  });
});
