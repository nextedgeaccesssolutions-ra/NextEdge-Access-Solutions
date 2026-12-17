import { neon, Pool } from "@neondatabase/serverless";
import { seedStoreFromSnapshotIfEmpty, storeBackend, storeSql } from "./store-db";

/**
 * Database access for the NEAS site, on the Neon serverless driver.
 *
 * Why not `postgres` (postgres.js): it opens a raw TCP connection and runs the
 * SCRAM-SHA-256 handshake in JavaScript on every cold request. On the Cloudflare
 * Workers free plan (~10 ms CPU per request) that alone exceeded the limit, so
 * every page or API route that touched the database failed with
 * "Worker exceeded CPU time limit". Neon's driver sends ordinary queries over
 * HTTPS (no handshake in the Worker) and uses a WebSocket pool only for the few
 * interactive transactions.
 *
 * The exported `sql` keeps the subset of the postgres.js API this app uses, so
 * call sites are unchanged:
 *   sql`select ... where id = ${id}`         parameterised query -> rows (with .count)
 *   sql`... in ${sql(list)}`                 list helper -> ($1, $2, ...)
 *   sql`... and ${sql`ws = ${ws}`}`          nested fragments
 *   sql.unsafe(text)                          raw statement
 *   sql.begin(async (tx) => { await tx`...` }) interactive transaction
 */

export type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- rows are untyped, as with postgres.js
export type RowList = Row[] & { count: number };

/** Reads DATABASE_URL when a query runs, not when this module loads: on
 *  Cloudflare Workers the env is only populated per request. */
export function databaseUrl(): string {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

class List { constructor(readonly items: readonly unknown[]) {} }

type Runner = (text: string, params: unknown[]) => Promise<{ rows: Row[]; rowCount: number | null }>;

/** A built query: awaitable (runs it) and embeddable as a fragment in another query. */
export class Query implements PromiseLike<RowList> {
  constructor(readonly strings: readonly string[], readonly values: readonly unknown[], private readonly run: Runner) {}

  compile(params: unknown[] = []): string {
    let text = this.strings[0];
    this.values.forEach((value, i) => {
      if (value instanceof Query) text += value.compile(params);
      else if (value instanceof List) {
        if (value.items.length === 0) text += "(null)"; // `in (null)` matches nothing, like an empty list
        else text += "(" + value.items.map((item) => { params.push(item); return "$" + params.length; }).join(", ") + ")";
      } else { params.push(value === undefined ? null : value); text += "$" + params.length; }
      text += this.strings[i + 1];
    });
    return text;
  }

  private exec(): Promise<RowList> {
    const params: unknown[] = [];
    const text = this.compile(params);
    return this.run(text, params).then(({ rows, rowCount }) => Object.assign(rows, { count: rowCount ?? rows.length }));
  }

  then<A = RowList, B = never>(ok?: ((v: RowList) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
    return this.exec().then(ok, fail);
  }
  catch<B = never>(fail?: ((e: unknown) => B | PromiseLike<B>) | null): Promise<RowList | B> { return this.exec().catch(fail); }
}

export type Tag = {
  (strings: TemplateStringsArray, ...values: unknown[]): Query;
  (list: readonly unknown[]): List;
};
export type Sql = Tag & {
  unsafe(text: string, params?: unknown[]): Promise<RowList>;
  begin<T>(fn: (tx: Tag) => Promise<T>): Promise<T>;
};

function makeTag(run: Runner): Tag {
  return ((first: TemplateStringsArray | readonly unknown[], ...values: unknown[]) =>
    "raw" in first ? new Query(first, values, run) : new List(first)) as Tag;
}

const httpRun: Runner = async (text, params) => {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set");
  const result = await neon(url, { fullResults: true }).query(text, params);
  return { rows: result.rows as Row[], rowCount: result.rowCount };
};

async function begin<T>(fn: (tx: Tag) => Promise<T>): Promise<T> {
  // A pool per transaction: Workers cannot keep sockets between requests.
  const pool = new Pool({ connectionString: databaseUrl() });
  const client = await pool.connect();
  try {
    await client.query("begin");
    const tx = makeTag(async (text, params) => {
      const r = await client.query(text, params);
      return { rows: r.rows as Row[], rowCount: r.rowCount };
    });
    const out = await fn(tx);
    await client.query("commit");
    return out;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end().catch(() => {});
  }
}

export const sql: Sql = Object.assign(makeTag(httpRun), {
  unsafe: (text: string, params: unknown[] = []) =>
    httpRun(text, params).then(({ rows, rowCount }) => Object.assign(rows, { count: rowCount ?? rows.length })),
  begin,
});

export type Product = { id: string; category: string; code: string; name: string; dealer_price: number; price_override: number | null; active: boolean; price: number; image: string; description: string; features: string; specs_url: string;
  /** What the Google Sheet last supplied, shown as the placeholder when an override is cleared. */
  name_sheet: string; code_sheet: string; category_sheet: string; dealer_price_sheet: number | null; dealer_override: number | null;
  /** Admin overrides. Non-null wins over the sheet and survives every sync. */
  name_override: string | null; code_override: string | null; category_override: string | null;
  /** Maker's brand, set per item in the admin. The sheet sync never touches it. Empty when not set. */
  brand: string };

export async function getMarkup(): Promise<number> {
  const rows = await storeSql`select value from settings where key = 'markup_percent'`;
  const n = Number(rows[0]?.value);
  return Number.isFinite(n) && n >= 0 ? n : 20;
}

export function sellPrice(dealer: number, override: number | null, markup: number): number {
  if (override != null) return Number(override);
  return Math.ceil((Number(dealer) * (1 + markup / 100)) / 5) * 5;
}

// Additive, idempotent schema repair for the admin item-override columns (#52).
// Cache only the completed state, never an in-flight Promise. Cloudflare Workers
// can cancel a request-scoped Promise when its originating request ends; sharing
// that Promise with a later request can leave subsequent requests permanently pending.
let productColumnsReady = false;
export async function ensureProductColumns(): Promise<void> {
  if (productColumnsReady || storeBackend() === "d1") return; // the D1 schema already has every column
  try {
    // One idempotent DDL round-trip avoids eight sequential database calls on
    // cold Worker isolates and prevents concurrent catalogue requests from
    // exhausting the small per-isolate connection pool.
    await sql`
      alter table products
        add column if not exists name_sheet text,
        add column if not exists code_sheet text,
        add column if not exists category_sheet text,
        add column if not exists name_override text,
        add column if not exists code_override text,
        add column if not exists category_override text,
        add column if not exists dealer_price_sheet numeric(12,2),
        add column if not exists dealer_override numeric(12,2),
        add column if not exists brand text
    `;
    productColumnsReady = true;
  } catch (err) {
    console.error("[db] could not add product override columns (run `npm run migrate`):", err);
  }
}

/**
 * Products for the site. Public reads (active products only) fall back to the last
 * catalogue snapshot (lib/catalog-snapshot.ts) when the database can't be reached, so the
 * store and product pages keep working. Admin reads (includeInactive) never fall back, so
 * nothing edits or writes back a snapshot by mistake.
 */
export async function listProducts(includeInactive = false): Promise<Product[]> {
  try {
    return await listProductsFromDatabase(includeInactive);
  } catch (err) {
    if (includeInactive) throw err;
    const e = err as { name?: string; code?: string };
    console.error("[db] products unavailable; serving the catalogue snapshot", { errorName: e?.name || "UnknownError", errorCode: e?.code || "NO_CODE" });
    const { catalogSnapshot } = await import("./catalog-snapshot");
    return catalogSnapshot();
  }
}

async function listProductsFromDatabase(includeInactive: boolean): Promise<Product[]> {
  await ensureProductColumns();
  await seedStoreFromSnapshotIfEmpty();
  const markup = await getMarkup();
  const { getCategoryMarkup } = await import("./settings");
  const catMarkup = await getCategoryMarkup();
  const { getSetting } = await import("./settings");
  const sheetCfg = await getSetting<{ priceSource: string }>("sheet", { priceSource: "markup" });
  const useSheet = sheetCfg.priceSource === "sheet";
  let rows;
  try {
    rows = includeInactive
      ? await storeSql`select id, category, code, name, dealer_price, price_override, active, sort, image_url, sheet_price, description, features, specs_url, name_sheet, code_sheet, category_sheet, name_override, code_override, category_override, dealer_price_sheet, dealer_override, brand from products order by active desc, sort`
      : await storeSql`select id, category, code, name, dealer_price, price_override, active, sort, image_url, sheet_price, description, features, specs_url, name_sheet, code_sheet, category_sheet, name_override, code_override, category_override, dealer_price_sheet, dealer_override, brand from products where active order by sort`;
  } catch (err) {
    // 42703 = undefined_column: the item-override migration has not been applied yet. Serve the real catalogue without overrides.
    if ((err as { code?: string }).code !== "42703") throw err;
    console.error("[db] products override columns missing — run `npm run migrate`. Falling back to legacy query.");
    rows = includeInactive
      ? await storeSql`select id, category, code, name, dealer_price, price_override, active, sort, image_url, sheet_price, description, features, specs_url from products order by active desc, sort`
      : await storeSql`select id, category, code, name, dealer_price, price_override, active, sort, image_url, sheet_price, description, features, specs_url from products where active order by sort`;
  }
  return rows.map((r) => {
    const dealer = Number(r.dealer_price);
    const override = r.price_override == null ? null : Number(r.price_override);
    return { id: r.id, category: r.category, code: r.code, name: r.name,
      name_sheet: r.name_sheet ?? r.name, code_sheet: r.code_sheet ?? r.code, category_sheet: r.category_sheet ?? r.category,
      name_override: r.name_override ?? null, code_override: r.code_override ?? null, category_override: r.category_override ?? null, dealer_price_sheet: r.dealer_price_sheet == null ? null : Number(r.dealer_price_sheet), dealer_override: r.dealer_override == null ? null : Number(r.dealer_override), dealer_price: dealer, price_override: override, active: Boolean(r.active), image: r.image_url ?? "", description: r.description ?? "", features: r.features ?? "", specs_url: r.specs_url ?? "", brand: r.brand ?? "", price: useSheet && r.sheet_price != null && override == null ? Math.ceil(Number(r.sheet_price)) : sellPrice(dealer, override, catMarkup[r.category] ?? markup) };
  });
}
