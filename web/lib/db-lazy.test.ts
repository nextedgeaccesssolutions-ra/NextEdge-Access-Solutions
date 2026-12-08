import { afterEach, describe, expect, it, vi } from "vitest";

// Mocked so the root test job (which does not install web/ packages) can run it.
const postgres = vi.fn((url: string) => Object.assign(vi.fn(), { url, unsafe: vi.fn() }));
vi.mock("postgres", () => ({ default: postgres }));

describe("lazy database client", () => {
  const saved = process.env.DATABASE_URL;
  afterEach(() => {
    process.env.DATABASE_URL = saved;
    delete (globalThis as { __neasSql?: unknown }).__neasSql;
  });

  it("does not connect at import and uses DATABASE_URL set later (Cloudflare Workers per-request env)", async () => {
    delete process.env.DATABASE_URL;
    delete (globalThis as { __neasSql?: unknown }).__neasSql;
    const { sql } = await import("@/lib/db");
    expect(postgres).not.toHaveBeenCalled();
    process.env.DATABASE_URL = "postgres://u:p@ep-example-pooler.neon.example/neas";
    void sql.unsafe;
    expect(postgres).toHaveBeenCalledTimes(1);
    expect(postgres.mock.calls[0][0]).toBe("postgres://u:p@ep-example-pooler.neon.example/neas");
  });
});
