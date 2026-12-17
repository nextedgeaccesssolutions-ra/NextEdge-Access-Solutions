import { beforeEach, describe, expect, it, vi } from "vitest";

const store = { mode: "d1" as "d1" | "postgres" };
const users = new Map<string, { id: number; role: string }>();
const sent: Array<{ to: string; link: string }> = [];

vi.mock("@/lib/accounts", () => ({
  accountStore: () => store.mode,
  idRoleByEmail: async (email: string) => users.get(email) ?? null,
  createUser: async (u: { email: string; role: string }) => {
    const r = { id: 1_000_000 + users.size, role: u.role };
    users.set(u.email, r);
    return r;
  },
}));
vi.mock("@/lib/reset", () => ({
  originOf: () => "https://example.test",
  createResetLink: async (id: number) => `https://example.test/reset?u=${id}`,
  sendResetEmail: async (to: string, link: string) => { sent.push({ to, link }); },
}));
vi.mock("@/lib/rate-limit", () => ({ rateLimitRequest: () => null }));
// The repo-root test gate has no next/server, so answer with plain Responses.
vi.mock("@/lib/http", () => ({
  ok: (data: unknown = { ok: true }) => Response.json(data),
  bad: (message: string, status = 400) => Response.json({ error: message }, { status }),
  str: (v: unknown, max: number) => (typeof v === "string" && v.trim().length && v.trim().length <= max ? v.trim() : null),
}));

const { POST } = await import("./route");
const call = (email: string) => POST(new Request("https://example.test/api/auth/forgot", { method: "POST", body: JSON.stringify({ email }) }));

describe("forgot password", () => {
  beforeEach(() => {
    users.clear(); sent.length = 0; store.mode = "d1";
    process.env.ADMIN_GOOGLE_EMAILS = "Owner@Example.ph, other@example.ph";
  });

  it("sets up an allowlisted admin with no account and emails the link", async () => {
    const res = await call("owner@example.ph");
    expect(res.status).toBe(200);
    expect(users.get("owner@example.ph")).toEqual({ id: 1_000_000, role: "admin" });
    expect(sent).toEqual([{ to: "owner@example.ph", link: "https://example.test/reset?u=1000000" }]);
  });

  it("sets up a customer who registered before the move, with the same answer", async () => {
    const res = await call("customer@example.ph");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(users.get("customer@example.ph")).toEqual({ id: 1_000_000, role: "customer" });
    expect(sent).toHaveLength(1);
  });

  it("creates nothing while accounts are still on Postgres", async () => {
    store.mode = "postgres";
    await call("owner@example.ph");
    expect(users.size).toBe(0);
    expect(sent).toEqual([]);
  });

  it("reuses an existing account", async () => {
    users.set("other@example.ph", { id: 7, role: "admin" });
    await call("other@example.ph");
    expect(users.size).toBe(1);
    expect(sent[0].link).toContain("u=7");
  });
});
