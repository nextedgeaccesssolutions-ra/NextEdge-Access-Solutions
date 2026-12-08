import { afterEach, describe, expect, it, vi } from "vitest";

// Mocked so the root test job (which does not install web/ packages) can run it.
const query = vi.fn(async () => ({ rows: [{ id: 1 }], rowCount: 1 }));
const neon = vi.fn(() => ({ query }));
vi.mock("@neondatabase/serverless", () => ({ neon, Pool: vi.fn() }));

describe("database client (Neon serverless driver)", () => {
  const saved = process.env.DATABASE_URL;
  afterEach(() => { process.env.DATABASE_URL = saved; vi.clearAllMocks(); });

  it("reads DATABASE_URL per query, not at import (Workers per-request env)", async () => {
    delete process.env.DATABASE_URL;
    const { sql } = await import("@/lib/db");
    expect(neon).not.toHaveBeenCalled();
    process.env.DATABASE_URL = "postgres://u:p@ep-x-pooler.neon.example/neas";
    await sql`select 1`;
    expect(neon).toHaveBeenCalledWith("postgres://u:p@ep-x-pooler.neon.example/neas", { fullResults: true });
  });

  it("compiles postgres.js-style values, lists and fragments into numbered parameters", async () => {
    process.env.DATABASE_URL = "postgres://u:p@h/db";
    const { sql } = await import("@/lib/db");
    const ws = 7;
    const rows = await sql`select * from t where a = ${"x"} and b in ${sql(["p", "q"])} and ${sql`ws = ${ws}`} and c = any(${[1, 2]}::bigint[])`;
    expect(query).toHaveBeenCalledWith(
      "select * from t where a = $1 and b in ($2, $3) and ws = $4 and c = any($5::bigint[])",
      ["x", "p", "q", 7, [1, 2]],
    );
    expect(rows.count).toBe(1);
    expect(rows[0]).toEqual({ id: 1 });
  });

  it("renders an empty list as (null) so `in` matches nothing instead of a syntax error", async () => {
    process.env.DATABASE_URL = "postgres://u:p@h/db";
    const { sql } = await import("@/lib/db");
    await sql`select 1 where x in ${sql([])}`;
    expect(query).toHaveBeenCalledWith("select 1 where x in (null)", []);
  });
});
