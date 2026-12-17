import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => jar.set(k, v), delete: (k: string) => jar.delete(k) }) }));
vi.mock("./config", () => ({ loadConfig: async () => {} }));
const key = new TextEncoder().encode("x".repeat(48));
vi.mock("./session-key", () => ({ signingKey: () => key, verifyKeys: () => [key] }));
const userById = vi.fn();
vi.mock("./accounts", () => ({ accountStore: () => (process.env.ACCOUNTS_STORE === "d1" ? "d1" : "pg"), userById: (id: number) => userById(id) }));

const sign = (claims: Record<string, unknown>) => new SignJWT(claims).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("1h").sign(key);

describe("sessions are tied to the account store that issued them", () => {
  beforeEach(() => { jar.clear(); userById.mockReset(); userById.mockResolvedValue({ id: 5, email: "a@x.ph", name: "A", phone: null, role: "customer" }); delete process.env.ACCOUNTS_STORE; vi.resetModules(); });

  it("Postgres store accepts its own sessions and ignores Cloudflare ones", async () => {
    const { getUser } = await import("./auth");
    jar.set("neas_session", await sign({ uid: 5 }));
    expect((await getUser())?.id).toBe(5);
    jar.set("neas_session", await sign({ uid: 5, st: "d1" }));
    expect(await getUser()).toBeNull();
  });

  it("Cloudflare store accepts its own sessions and ignores old Postgres ones", async () => {
    process.env.ACCOUNTS_STORE = "d1";
    const { getUser, createSession } = await import("./auth");
    jar.set("neas_session", await sign({ uid: 5 }));
    expect(await getUser()).toBeNull();
    expect(userById).not.toHaveBeenCalled();
    await createSession(1_000_000);
    expect(await getUser()).not.toBeNull();
    expect(userById).toHaveBeenCalledWith(1_000_000);
  });
});
