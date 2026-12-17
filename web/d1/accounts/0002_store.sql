-- Store tables on Cloudflare D1 (database `neas-accounts`, binding ACCOUNTS_DB), used when STORE_DATA=d1.
-- Mirrors the Postgres products, product_images, settings, orders and order_items tables (web/scripts/migrate.mjs),
-- in the same database as users so orders can join accounts. Times are ISO-8601 UTC text; booleans are 0/1.
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  dealer_price REAL NOT NULL,
  price_override REAL,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  sheet_price REAL,
  image_url TEXT,
  description TEXT,
  features TEXT,
  specs_url TEXT,
  name_sheet TEXT,
  code_sheet TEXT,
  category_sheet TEXT,
  name_override TEXT,
  code_override TEXT,
  category_override TEXT,
  dealer_price_sheet REAL,
  dealer_override REAL,
  brand TEXT
);
CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  mime TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- user_id has no foreign key: orders copied from Postgres may name accounts not yet copied.
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN ('awaiting_payment','paid','processing','shipped','completed','cancelled')),
  total REAL NOT NULL,
  delivery_name TEXT NOT NULL,
  delivery_phone TEXT NOT NULL,
  delivery_email TEXT,
  delivery_address TEXT NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  payment_slip_name TEXT,
  payment_slip_type TEXT,
  payment_slip_data TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL DEFAULT '',
  unit_price REAL NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);
INSERT INTO settings (key, value) VALUES ('markup_percent', '20') ON CONFLICT (key) DO NOTHING;
-- New D1 orders get ids from 1,000,000 up, so they never collide with order ids copied from Postgres.
INSERT INTO orders (id, reference, user_id, total, delivery_name, delivery_phone, delivery_address)
  SELECT 999999, '__id_floor__', 0, 0, '', '', '' WHERE NOT EXISTS (SELECT 1 FROM orders WHERE id >= 999999);
DELETE FROM orders WHERE reference = '__id_floor__';
