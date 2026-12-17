import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { accounts: "d1", store: "pg", pgUp: false, d1Up: true };
vi.mock("@/lib/accounts", () => ({
  accountStore: () => state.accounts,
  d1: async () => ({ prepare: () => ({ first: async () => { if (!state.d1Up) throw new Error("d1 down"); return { ok: 1 }; } }) }),
}));
vi.mock("@/lib/db", () => ({ sql: async () => { if (!state.pgUp) throw Object.assign(new Error("pg down"), { code: "ECONN" }); return [{ ok: 1 }]; } }));
vi.mock("@/lib/store-db", () => ({
  storeBackend: () => state.store,
  storeSql: async () => {
    const up = state.store === "d1" ? state.d1Up : state.pgUp;
    if (!up) throw new Error("down");
    return [{ ok: 1 }];
  },
}));
const { GET } = await import("./route");

describe("/api/health", () => {
  beforeEach(() => Object.assign(state, { accounts: "d1", store: "pg", pgUp: false, d1Up: true }));

  it("reports Postgres down while the store still uses it", async () => {
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, database: "unavailable", accounts: "ok" });
  });

  it("is healthy without Postgres once the store runs on D1", async () => {
    state.store = "d1";
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, database: "ok", accounts: "ok" });
  });

  it("reports D1 down", async () => {
    Object.assign(state, { store: "d1", d1Up: false });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, database: "unavailable", accounts: "unavailable" });
  });

  it("keeps the old all-Postgres behaviour", async () => {
    Object.assign(state, { accounts: "pg", store: "pg", pgUp: true });
    const res = await GET();
    expect(res.status).toBe(200);
  });
});
