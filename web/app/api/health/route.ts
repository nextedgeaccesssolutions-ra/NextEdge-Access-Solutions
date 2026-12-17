import { accountStore, d1 } from "@/lib/accounts";
import { storeBackend, storeSql } from "@/lib/store-db";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

const errCode = (error: unknown) =>
  error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code ?? "unknown").slice(0, 40) : "unknown";

/** Pings one store; never exposes connection details. */
async function ping(run: () => PromiseLike<unknown>, what: string): Promise<"ok" | "unavailable"> {
  try { await run(); return "ok"; } catch (error) {
    console.warn(`[health] ${what} connectivity check failed`, { code: errCode(error) });
    return "unavailable";
  }
}

export async function GET() {
  // `database` is the store database (products, settings, orders): Postgres, or
  // Cloudflare D1 once STORE_DATA=d1. `accounts` is the log in database.
  const storeOnD1 = storeBackend() === "d1";
  const database = await ping(() => storeSql`select 1 as ok`, storeOnD1 ? "D1 store" : "Postgres");
  const accounts = accountStore() === "d1"
    ? (storeOnD1 ? database : await ping(async () => (await d1()).prepare("select 1 as ok").first(), "D1 accounts"))
    : (storeOnD1 ? await ping(() => sql`select 1 as ok`, "Postgres accounts") : database);
  const ok = database === "ok" && accounts === "ok";
  return Response.json(
    { ok, service: "neas-web", database, accounts, timestamp: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "cache-control": "no-store, max-age=0" } },
  );
}

