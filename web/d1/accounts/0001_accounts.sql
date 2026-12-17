-- Cloudflare D1 database `neas-accounts` (binding ACCOUNTS_DB): customer and staff accounts.
-- Mirrors the Postgres `users` and `password_resets` tables. Times are ISO-8601 UTC text.
-- Ids below 1,000,000 are reserved for accounts copied over from Postgres; new D1 accounts start at 1,000,000.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  google_id TEXT UNIQUE,
  facebook_id TEXT UNIQUE,
  marketing_role TEXT,
  mk_access TEXT,
  mk_access_ref TEXT,
  mk_access_at TEXT,
  mk_access_until TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets (user_id);
