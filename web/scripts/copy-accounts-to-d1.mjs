#!/usr/bin/env node
/**
 * Copy customer and staff accounts from Postgres (Neon) into the Cloudflare D1
 * database `neas-accounts`, keeping each account's id so orders still match.
 *
 * Read-only on Postgres. Run from web/ once the database is reachable:
 *
 *   DATABASE_URL=... CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
 *     node scripts/copy-accounts-to-d1.mjs            # copy
 *   DATABASE_URL=... node scripts/copy-accounts-to-d1.mjs --dry-run   # count only
 *
 * Accounts already in D1 with the same email (for example someone who signed up
 * again on Cloudflare) are left as they are and listed, never overwritten.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) { console.error("Set DATABASE_URL to the Neon connection string."); process.exit(1); }
const dryRun = process.argv.includes("--dry-run");
const sql = neon(url);

const rows = await sql`select id, email, name, phone, password_hash, role, google_id, facebook_id, marketing_role,
  mk_access, mk_access_ref, mk_access_at, mk_access_until, created_at from users order by id`;
console.log(`${rows.length} accounts in Postgres (${rows.filter((r) => r.role === "admin").length} staff).`);
if (rows.some((r) => r.id >= 1_000_000)) { console.error("Postgres has ids at or above 1,000,000; they would clash with Cloudflare ids. Stopping."); process.exit(1); }
if (dryRun) process.exit(0);

const q = (v) => (v === null || v === undefined ? "NULL" : `'${String(v instanceof Date ? v.toISOString() : v).replace(/'/g, "''")}'`);
const lines = rows.map((r) =>
  `INSERT OR IGNORE INTO users (id, email, name, phone, password_hash, role, google_id, facebook_id, marketing_role, mk_access, mk_access_ref, mk_access_at, mk_access_until, created_at) VALUES (${Number(r.id)}, ${q(r.email)}, ${q(r.name)}, ${q(r.phone)}, ${q(r.password_hash)}, ${q(r.role)}, ${q(r.google_id)}, ${q(r.facebook_id)}, ${q(r.marketing_role)}, ${q(r.mk_access)}, ${q(r.mk_access_ref)}, ${q(r.mk_access_at)}, ${q(r.mk_access_until)}, ${q(r.created_at)});`);

const dir = mkdtempSync(join(tmpdir(), "neas-accounts-"));
try {
  const file = join(dir, "accounts.sql");
  writeFileSync(file, lines.join("\n") + "\n", { mode: 0o600 });
  execFileSync("npx", ["wrangler", "d1", "execute", "neas-accounts", "--remote", "--file", file], { stdio: "inherit" });
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log("Done. Accounts whose email was already in Cloudflare were skipped; check them with:");
console.log("  npx wrangler d1 execute neas-accounts --remote --command \"select id, email from users where id >= 1000000\"");
