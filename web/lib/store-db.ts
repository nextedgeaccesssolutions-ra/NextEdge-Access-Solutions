import { sql as pgSql, Query, type Row, type RowList, type Sql, type Tag } from "./db";
import { d1, type D1Like } from "./accounts";

/**
 * Store data (products, product photos, settings, orders, order items).
 *
 * Two stores share the `storeSql` tag:
 * - "pg": Postgres (Neon) through lib/db.ts. Default.
 * - "d1": the Cloudflare D1 database bound as ACCOUNTS_DB, next to the accounts tables
 *   so orders can join users. Chosen by the variable STORE_DATA=d1.
 *
 * Callers keep writing Postgres-flavoured SQL; for D1 it is translated by `toSqlite`,
 * which covers only the constructs the store code uses (see store-db.test.ts).
 */
export type StoreBackend = "pg" | "d1";
export function storeBackend(): StoreBackend {
  return process.env.STORE_DATA === "d1" ? "d1" : "pg";
}

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

/** Postgres text with $n placeholders -> SQLite text with ?n placeholders. */
export function toSqlite(text: string): string {
  return text
    .replace(/\$(\d+)/g, "?$1")
    .replace(/now\(\)\s*-\s*interval\s*'(\d+)\s+(day|days|hour|hours|minute|minutes)'/gi, (_m, n, unit) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${n} ${unit.replace(/s?$/, "s")}')`)
    .replace(/now\(\)/gi, NOW)
    .replace(/::(int|integer|float|numeric|text|bigint)\b/gi, "");
}

/** Values D1 can bind: booleans become 0/1, dates ISO text, everything else as is. */
export function toD1Param(v: unknown): unknown {
  if (v === undefined) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(v)) return new Uint8Array(v);
  return v;
}

async function d1Run(db: D1Like, text: string, params: unknown[]): Promise<{ rows: Row[]; rowCount: number | null }> {
  const stmt = db.prepare(toSqlite(text)).bind(...params.map(toD1Param));
  if (/^\s*(select|with)\b/i.test(text) || /\breturning\b/i.test(text)) {
    const { results } = await stmt.all<Row>();
    return { rows: results, rowCount: results.length };
  }
  const r = await stmt.run();
  return { rows: [], rowCount: r.meta?.changes ?? 0 };
}

let testDb: D1Like | null = null;
/** Tests only: run D1 queries against this database. */
export function setStoreD1ForTests(db: D1Like | null) { testDb = db; }

const runD1 = async (text: string, params: unknown[]) => d1Run(testDb ?? (await d1()), text, params);

function makeTag(run: (text: string, params: unknown[]) => Promise<{ rows: Row[]; rowCount: number | null }>): Tag {
  return ((first: TemplateStringsArray | readonly unknown[], ...values: unknown[]) =>
    "raw" in first ? new Query(first, values, run) : pgSql(first as readonly unknown[])) as Tag;
}

const d1Tag = makeTag(runD1);
const d1Sql: Sql = Object.assign(d1Tag, {
  unsafe: (text: string, params: unknown[] = []) =>
    runD1(text, params).then(({ rows, rowCount }) => Object.assign(rows, { count: rowCount ?? rows.length }) as RowList),
  // D1 has no interactive transactions. Statements run one by one; callers that
  // need all-or-nothing (order creation) clean up themselves on failure.
  begin: async <T>(fn: (tx: Tag) => Promise<T>) => fn(d1Tag),
});

/** The store's SQL tag: Postgres or D1, chosen per call by STORE_DATA. */
export const storeSql: Sql = Object.assign(
  ((first: TemplateStringsArray | readonly unknown[], ...values: unknown[]) =>
    storeBackend() === "d1" ? (d1Sql as unknown as (...a: unknown[]) => unknown)(first, ...values) : (pgSql as unknown as (...a: unknown[]) => unknown)(first, ...values)) as Tag,
  {
    unsafe: (text: string, params?: unknown[]) => (storeBackend() === "d1" ? d1Sql : pgSql).unsafe(text, params),
    begin: <T>(fn: (tx: Tag) => Promise<T>) => (storeBackend() === "d1" ? d1Sql : pgSql).begin(fn),
  },
);

let seeded = false;
/**
 * The first time the D1 store is read and its products table is empty, fill it from the
 * catalogue snapshot (lib/catalog-snapshot.json). The snapshot holds sell prices only, no
 * dealer (cost) prices, so they go in sheet_price and the price source is set to "sheet".
 * A later sync from the source Google Sheet fills dealer prices in.
 */
export async function seedStoreFromSnapshotIfEmpty(): Promise<number> {
  if (seeded || storeBackend() !== "d1") return 0;
  const db = testDb ?? (await d1());
  const row = await db.prepare("select count(*) as n from products").first<{ n: number }>();
  if (Number(row?.n) > 0) { seeded = true; return 0; }
  const { default: snap } = await import("./catalog-snapshot.json");
  const products = (snap as { products: Array<{ id: string; code: string; name: string; category: string; price: number | null; image: string; description: string; features: string; specs_url: string }> }).products
    .filter((p) => p.id && p.name && Number(p.price) > 0);
  const stmts = products.map((p, i) => db.prepare(
    "insert into products (id, category, code, name, category_sheet, code_sheet, name_sheet, dealer_price, sheet_price, image_url, description, features, specs_url, active, sort) values (?1, ?2, ?3, ?4, ?2, ?3, ?4, 0, ?5, ?6, ?7, ?8, ?9, 1, ?10) on conflict (id) do nothing",
  ).bind(p.id, p.category, p.code ?? "", p.name, Number(p.price), p.image || null, p.description || null, p.features || null, p.specs_url || null, i));
  stmts.push(db.prepare("insert into settings (key, value) values ('sheet', ?1) on conflict (key) do nothing").bind(JSON.stringify({ priceSource: "sheet" })));
  await db.batch(stmts);
  seeded = true;
  console.log(`[store-db] filled the empty D1 catalogue with ${products.length} products from the snapshot`);
  return products.length;
}

/** Tests only. */
export function resetStoreSeedForTests() { seeded = false; }
