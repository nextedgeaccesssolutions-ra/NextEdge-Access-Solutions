import { readFileSync } from "node:fs";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ sql: () => { throw new Error("Postgres must not be used in D1 mode"); } }));

// node:sqlite stands in for Cloudflare D1 (same SQLite dialect).
const { DatabaseSync } = await import("node:sqlite");
type Stmt = { bind(...v: unknown[]): Stmt; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> };
function shim(db: InstanceType<typeof DatabaseSync>) {
  const prepare = (q: string): Stmt => {
    let args: unknown[] = [];
    const s: Stmt = {
      bind: (...v) => { args = v.map((x) => (x === undefined ? null : x)); return s; },
      first: async <T,>() => ((db.prepare(q).all(...(args as never[]))[0] as T) ?? null),
      all: async <T,>() => ({ results: db.prepare(q).all(...(args as never[])) as T[] }),
      run: async () => ({ meta: { changes: Number(db.prepare(q).run(...(args as never[])).changes) } }),
    };
    return s;
  };
  return { prepare, batch: async (stmts: Stmt[]) => { db.exec("BEGIN"); try { const r = []; for (const s of stmts) r.push(await s.run()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}

const acc = await import("./accounts");
let db: InstanceType<typeof DatabaseSync>;

describe("accounts on Cloudflare D1", () => {
  beforeEach(() => {
    process.env.ACCOUNTS_STORE = "d1";
    db = new DatabaseSync(":memory:");
    db.exec(readFileSync(new URL("../d1/accounts/0001_accounts.sql", import.meta.url), "utf8"));
    acc.setD1ForTests(shim(db) as never);
  });
  afterAll(() => { delete process.env.ACCOUNTS_STORE; acc.setD1ForTests(null); });

  it("creates accounts with ids from 1,000,000 up and finds them", async () => {
    const a = await acc.createUser({ email: "a@x.ph", name: "A", phone: "0917", passwordHash: "h1" });
    const b = await acc.createUser({ email: "b@x.ph", name: "B", provider: { name: "google", id: "g-1" } });
    expect(a).toEqual({ id: 1_000_000, role: "customer" });
    expect(b.id).toBe(1_000_001);
    expect(await acc.userById(a.id)).toEqual({ id: a.id, email: "a@x.ph", name: "A", phone: "0917", role: "customer" });
    expect(await acc.loginRowByEmail("a@x.ph")).toEqual({ id: a.id, password_hash: "h1", role: "customer" });
    expect(await acc.idRoleByProvider("google", "g-1")).toEqual({ id: b.id, role: "customer" });
    expect(await acc.idRoleByEmail("A@X.PH", false)).toBeNull();
    expect(await acc.idRoleByEmail("a@x.ph", true)).toEqual({ id: a.id, role: "customer" });
  });

  it("keeps copied Postgres ids below 1,000,000 untouched", async () => {
    db.exec("insert into users (id, email, name, role) values (42, 'old@x.ph', 'Old', 'customer')");
    const n = await acc.createUser({ email: "new@x.ph", name: "New" });
    expect(n.id).toBe(1_000_000);
  });

  it("rejects a second account with the same email", async () => {
    await acc.createUser({ email: "a@x.ph", name: "A" });
    await expect(acc.createUser({ email: "a@x.ph", name: "A2" })).rejects.toThrow();
  });

  it("links a social sign-in and changes passwords", async () => {
    const a = await acc.createUser({ email: "a@x.ph", name: "A", passwordHash: "h1" });
    await acc.linkProvider(a.id, "facebook", "fb-9");
    expect(await acc.idRoleByProvider("facebook", "fb-9")).toEqual({ id: a.id, role: "customer" });
    await acc.setPasswordHash(a.id, "h2");
    expect(await acc.passwordHashOf(a.id)).toBe("h2");
  });

  it("lets a reset token be used once, then never again", async () => {
    const a = await acc.createUser({ email: "a@x.ph", name: "A", passwordHash: "h1" });
    await acc.storeResetToken(a.id, "tok", 1);
    expect(await acc.consumeResetToken("tok", "h2")).toEqual({ role: "customer" });
    expect(await acc.passwordHashOf(a.id)).toBe("h2");
    expect(await acc.consumeResetToken("tok", "h3")).toBeNull();
    expect(await acc.passwordHashOf(a.id)).toBe("h2");
  });

  it("refuses an expired reset token", async () => {
    const a = await acc.createUser({ email: "a@x.ph", name: "A", passwordHash: "h1" });
    await acc.storeResetToken(a.id, "old", -1);
    expect(await acc.consumeResetToken("old", "h2")).toBeNull();
  });
});
