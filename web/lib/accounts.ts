import { sql } from "./db";

/**
 * Customer and staff accounts (log in, sign up, social sign-in, password reset).
 *
 * Two stores share one interface:
 * - "pg": the `users` / `password_resets` tables in Postgres (Neon). Default.
 * - "d1": the same tables in the Cloudflare D1 database bound as ACCOUNTS_DB
 *   (database `neas-accounts`). Chosen by the variable ACCOUNTS_STORE=d1.
 *
 * Sessions record which store issued them (see lib/auth.ts), so a session from
 * one store is never accepted by the other. Accounts created in D1 get ids from
 * 1,000,000 up, so they can never collide with ids copied over from Postgres.
 */

export type AccountStore = "pg" | "d1";
export type Provider = "google" | "facebook";
export type AccountUser = { id: number; email: string; name: string; phone: string | null; role: "customer" | "admin" };
export type LoginRow = { id: number; password_hash: string | null; role: string };
export type IdRole = { id: number; role: string };

export const D1_FIRST_ID = 1_000_000;

export function accountStore(): AccountStore {
  return process.env.ACCOUNTS_STORE === "d1" ? "d1" : "pg";
}

// ---------- D1 ----------

type D1Stmt = { bind(...v: unknown[]): D1Stmt; first<T = Record<string, unknown>>(): Promise<T | null>; all<T = Record<string, unknown>>(): Promise<{ results: T[] }>; run(): Promise<{ meta?: { changes?: number } }> };
export type D1Like = { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown[]> };

let testD1: D1Like | null = null;
/** Tests only: use this database instead of the Cloudflare binding. */
export function setD1ForTests(db: D1Like | null) { testD1 = db; }

/** The Cloudflare D1 database bound as ACCOUNTS_DB (also holds the store tables, see lib/store-db.ts). */
export async function d1(): Promise<D1Like> {
  if (testD1) return testD1;
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as Record<string, unknown>).ACCOUNTS_DB as D1Like | undefined;
  if (!db) throw Object.assign(new Error("ACCOUNTS_DB binding is not configured"), { code: "NO_D1" });
  return db;
}

const nowIso = () => new Date().toISOString();
const providerCol = (p: Provider) => (p === "google" ? "google_id" : "facebook_id");

// ---------- shared API ----------

export async function userById(id: number): Promise<AccountUser | null> {
  if (accountStore() === "d1") {
    return (await (await d1()).prepare("select id, email, name, phone, role from users where id = ?").bind(id).first<AccountUser>()) ?? null;
  }
  const rows = await sql`select id, email, name, phone, role from users where id = ${id}`;
  return (rows[0] as unknown as AccountUser) ?? null;
}

/** For password log in: exact (lower-cased) email. */
export async function loginRowByEmail(email: string): Promise<LoginRow | null> {
  if (accountStore() === "d1") {
    return (await (await d1()).prepare("select id, password_hash, role from users where email = ?").bind(email).first<LoginRow>()) ?? null;
  }
  return ((await sql`select id, password_hash, role from users where email = ${email}`)[0] as LoginRow) ?? null;
}

export async function idRoleByEmail(email: string, caseInsensitive = false): Promise<IdRole | null> {
  if (accountStore() === "d1") {
    const q = caseInsensitive ? "select id, role from users where lower(email) = ? limit 1" : "select id, role from users where email = ?";
    return (await (await d1()).prepare(q).bind(email).first<IdRole>()) ?? null;
  }
  const rows = caseInsensitive
    ? await sql`select id, role from users where lower(email) = ${email} limit 1`
    : await sql`select id, role from users where email = ${email}`;
  return (rows[0] as IdRole) ?? null;
}

export async function idRoleByProvider(provider: Provider, providerId: string): Promise<IdRole | null> {
  if (accountStore() === "d1") {
    return (await (await d1()).prepare(`select id, role from users where ${providerCol(provider)} = ?`).bind(providerId).first<IdRole>()) ?? null;
  }
  const col = provider === "google" ? sql`google_id` : sql`facebook_id`;
  return ((await sql`select id, role from users where ${col} = ${providerId}`)[0] as IdRole) ?? null;
}

export async function linkProvider(userId: number, provider: Provider, providerId: string): Promise<void> {
  if (accountStore() === "d1") {
    await (await d1()).prepare(`update users set ${providerCol(provider)} = ? where id = ?`).bind(providerId, userId).run();
    return;
  }
  const col = provider === "google" ? sql`google_id` : sql`facebook_id`;
  await sql`update users set ${col} = ${providerId} where id = ${userId}`;
}

export type NewUser = { email: string; name: string; phone?: string | null; passwordHash?: string | null; role?: "customer" | "admin"; provider?: { name: Provider; id: string } };

/** Creates an account and returns its id and role. */
export async function createUser(u: NewUser): Promise<IdRole> {
  const role = u.role ?? "customer";
  if (accountStore() === "d1") {
    const db = await d1();
    const g = u.provider?.name === "google" ? u.provider.id : null;
    const f = u.provider?.name === "facebook" ? u.provider.id : null;
    const row = await db
      .prepare(
        `insert into users (id, email, name, phone, password_hash, role, google_id, facebook_id, created_at)
         values ((select coalesce(max(id), ${D1_FIRST_ID - 1}) + 1 from users where id >= ${D1_FIRST_ID}), ?, ?, ?, ?, ?, ?, ?, ?)
         returning id, role`,
      )
      .bind(u.email, u.name, u.phone ?? null, u.passwordHash ?? null, role, g, f, nowIso())
      .first<IdRole>();
    if (!row) throw new Error("Account was not created");
    return row;
  }
  if (u.provider) {
    const col = u.provider.name === "google" ? sql`google_id` : sql`facebook_id`;
    return (await sql`insert into users (email, name, role, ${col}) values (${u.email}, ${u.name}, ${role}, ${u.provider.id}) returning id, role`)[0] as IdRole;
  }
  return (await sql`insert into users (email, name, phone, password_hash, role) values (${u.email}, ${u.name}, ${u.phone ?? null}, ${u.passwordHash ?? null}, ${role}) returning id, role`)[0] as IdRole;
}

export async function passwordHashOf(userId: number): Promise<string | null> {
  if (accountStore() === "d1") {
    const r = await (await d1()).prepare("select password_hash from users where id = ?").bind(userId).first<{ password_hash: string | null }>();
    return r?.password_hash ?? null;
  }
  return ((await sql`select password_hash from users where id = ${userId}`)[0]?.password_hash as string | null) ?? null;
}

export async function setPasswordHash(userId: number, hash: string): Promise<void> {
  if (accountStore() === "d1") {
    await (await d1()).prepare("update users set password_hash = ? where id = ?").bind(hash, userId).run();
    return;
  }
  await sql`update users set password_hash = ${hash} where id = ${userId}`;
}

// ---------- password reset tokens (token is stored as its SHA-256 hash) ----------

export async function storeResetToken(userId: number, tokenHash: string, hours: number): Promise<void> {
  if (accountStore() === "d1") {
    const db = await d1();
    const now = nowIso();
    const expires = new Date(Date.now() + hours * 3_600_000).toISOString();
    await db.batch([
      db.prepare("delete from password_resets where user_id = ? and (used_at is not null or expires_at < ?)").bind(userId, now),
      db.prepare("insert into password_resets (token_hash, user_id, expires_at, created_at) values (?, ?, ?, ?)").bind(tokenHash, userId, expires, now),
    ]);
    return;
  }
  await sql`delete from password_resets where user_id = ${userId} and (used_at is not null or expires_at < now())`;
  await sql`insert into password_resets (token_hash, user_id, expires_at) values (${tokenHash}, ${userId}, now() + make_interval(hours => ${hours}))`;
}

/** Claims a reset token once and sets the new password. Returns the account role, or null when the token is invalid, expired or used. */
export async function consumeResetToken(tokenHash: string, newPasswordHash: string): Promise<{ role: string } | null> {
  if (accountStore() === "d1") {
    const db = await d1();
    const now = nowIso();
    // A single UPDATE ... RETURNING is atomic in D1, so a token can be claimed only once.
    const claimed = await db
      .prepare("update password_resets set used_at = ? where token_hash = ? and used_at is null and expires_at > ? returning user_id")
      .bind(now, tokenHash, now)
      .first<{ user_id: number }>();
    if (!claimed) return null;
    const user = await db.prepare("select role from users where id = ?").bind(claimed.user_id).first<{ role: string }>();
    if (!user) throw new Error("Reset token account no longer exists.");
    await db.batch([
      db.prepare("update users set password_hash = ? where id = ?").bind(newPasswordHash, claimed.user_id),
      db.prepare("update password_resets set used_at = ? where user_id = ? and used_at is null").bind(now, claimed.user_id),
    ]);
    return { role: user.role };
  }
  return sql.begin(async (tx) => {
    // Claim the token atomically. Concurrent requests can consume it only once.
    const claimed = await tx`update password_resets set used_at = now()
      where token_hash = ${tokenHash} and used_at is null and expires_at > now()
      returning user_id`;
    if (!claimed.length) return null;
    const userId = claimed[0].user_id;
    const user = (await tx`select role from users where id = ${userId} for update`)[0];
    if (!user) throw new Error("Reset token account no longer exists.");
    await tx`update users set password_hash = ${newPasswordHash} where id = ${userId}`;
    await tx`update password_resets set used_at = now() where user_id = ${userId} and used_at is null`;
    return { role: user.role as string };
  });
}
