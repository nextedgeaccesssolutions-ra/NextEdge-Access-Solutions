import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@neondatabase/serverless", () => ({ neon: () => { throw new Error("Postgres must not be used in D1 mode"); }, Pool: class { constructor() { throw new Error("no pg"); } } }));

const { DatabaseSync } = await import("node:sqlite");
type Stmt = { bind(...v: unknown[]): Stmt; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> };
function shim(db: InstanceType<typeof DatabaseSync>) {
  const prepare = (q: string): Stmt => {
    let args: unknown[] = [];
    const s: Stmt = {
      bind: (...v) => { args = v; return s; },
      first: async <T,>() => ((db.prepare(q).all(...(args as never[]))[0] as T) ?? null),
      all: async <T,>() => ({ results: db.prepare(q).all(...(args as never[])) as T[] }),
      run: async () => ({ meta: { changes: Number(db.prepare(q).run(...(args as never[])).changes) } }),
    };
    return s;
  };
  return { prepare, batch: async (stmts: Stmt[]) => { db.exec("BEGIN"); try { const r = []; for (const st of stmts) r.push(await st.run()); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } } };
}

const store = await import("./store-db");
const { storeSql: sql, toSqlite } = store;
const { listProducts, getMarkup } = await import("./db");
const { getSetting, setSetting } = await import("./settings");
let db: InstanceType<typeof DatabaseSync>;

describe("store data on Cloudflare D1", () => {
  beforeAll(() => {
    process.env.STORE_DATA = "d1";
    db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(readFileSync(new URL("../d1/accounts/0001_accounts.sql", import.meta.url), "utf8"));
    db.exec(readFileSync(new URL("../d1/accounts/0002_store.sql", import.meta.url), "utf8"));
    db.exec("insert into users (id, email, name, role) values (1000000, 'c@x.ph', 'Cust', 'customer')");
    store.setStoreD1ForTests(shim(db) as never);
  });
  afterAll(() => { delete process.env.STORE_DATA; store.setStoreD1ForTests(null); });

  it("translates the Postgres constructs the store uses", () => {
    expect(toSqlite("select count(*)::int as n from orders where created_at > now() - interval '30 days' and id = $1"))
      .toBe("select count(*) as n from orders where created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days') and id = ?1");
    expect(toSqlite("update orders set updated_at = now() where id = $2")).toBe("update orders set updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = ?2");
  });

  it("fills the empty catalogue from the snapshot once, at the snapshot's sell prices", async () => {
    const products = await listProducts();
    expect(await store.seedStoreFromSnapshotIfEmpty()).toBe(0);
    expect(products.length).toBeGreaterThan(100);
    const p = products.find((x) => x.id === "p004")!;
    expect(p.price).toBe(5280);
    expect(p.active).toBe(true);
    expect(p.image).toMatch(/^https:\/\//);
    expect(await getMarkup()).toBe(20);
  });

  it("saves settings and admin product edits", async () => {
    await setSetting("business", { name: "NEAS test" });
    expect((await getSetting<{ name: string }>("business", { name: "x" })).name).toBe("NEAS test");
    await sql`update products set price_override = ${5000} where id = ${"p004"}`;
    await sql`update products set active = ${false} where id = ${"p001"}`;
    await sql`update products set dealer_price = round(dealer_price * ${1.1}, 2) ${sql`where category = ${"Helmets"}`}`;
    const all = await listProducts(true);
    expect(all.find((x) => x.id === "p004")!.price).toBe(5000);
    expect(all.find((x) => x.id === "p001")!.active).toBe(false);
    expect((await listProducts()).some((x) => x.id === "p001")).toBe(false);
    await sql`update products set price_override = null where id = ${"p004"}`;
    await sql`update products set active = ${true} where id = ${"p001"}`;
  });

  it("creates, lists, cancels and deletes an order with ids from 1,000,000", async () => {
    const order = await sql.begin(async (tx) => {
      const [o] = await tx`insert into orders (reference, user_id, total, delivery_name, delivery_phone, delivery_email, delivery_address, payment_method, payment_slip_name, payment_slip_type, payment_slip_data, notes)
        values (${"NEAS-T1"}, ${1000000}, ${5280}, ${"C"}, ${"0917"}, ${"c@x.ph"}, ${"Manila"}, ${"bank_transfer"}, ${null}, ${null}, ${null}, ${null}) returning id, reference, total, status`;
      await tx`insert into order_items (order_id, product_id, name, code, unit_price, quantity) values (${o.id}, ${"p004"}, ${"Aries"}, ${"X"}, ${5280}, ${1})`;
      return o;
    });
    expect(order).toMatchObject({ id: 1000000, reference: "NEAS-T1", status: "awaiting_payment" });
    const mine = await sql`select id, reference, status, total, created_at from orders where user_id = ${1000000} order by created_at desc`;
    const items = await sql`select order_id, name, quantity, unit_price from order_items where order_id in ${sql(mine.map((o) => o.id))}`;
    expect(items).toHaveLength(1);
    const admin = await sql`select o.*, u.email, u.name as customer_name from orders o join users u on u.id = o.user_id order by o.created_at desc limit 500`;
    expect(admin[0].email).toBe("c@x.ph");
    const customers = await sql`select u.id, u.name, u.email, u.phone, u.created_at, count(o.id)::int as orders from users u left join orders o on o.user_id = u.id where u.role = 'customer' group by u.id order by u.created_at desc`;
    expect(customers[0].orders).toBe(1);
    const [stats] = await sql`select count(*)::int as n, coalesce(sum(total),0)::float as total from orders where created_at > now() - interval '30 days'`;
    expect(stats).toEqual({ n: 1, total: 5280 });
    await sql`update orders set status = ${"paid"}, updated_at = now() where id = ${order.id}`;
    expect((await sql`update orders set status = 'cancelled', updated_at = now() where id = ${order.id} and user_id = ${1000000} and status = 'awaiting_payment' returning id`).length).toBe(0);
    await sql`update orders set status = 'cancelled' where id = ${order.id}`;
    const del = await sql`delete from orders where id = ${order.id} and user_id = ${1000000} and status = 'cancelled' returning id`;
    expect(del).toHaveLength(1);
    expect((await sql`select count(*)::int as n from order_items`)[0].n).toBe(0);
  });

  it("stores and reads uploaded photos", async () => {
    const bytes = new Uint8Array([137, 80, 78, 71]);
    await sql`insert into product_images (id, mime, data) values (${"img1"}, ${"image/png"}, ${bytes})`;
    const [r] = await sql`select mime, data from product_images where id = ${"img1"}`;
    expect(r.mime).toBe("image/png");
    expect(new Uint8Array(r.data)).toEqual(bytes);
  });

  it("runs the sheet sync upsert", async () => {
    const { applyRows } = await import("./sheet");
    const r = await applyRows([{ id: "new1", category: "Ropes", code: "R1", name: "Rope", dealer: 100, sell: 150, image: "" }], false);
    expect(r).toMatchObject({ added: 1, updated: 0 });
    const r2 = await applyRows([{ id: "zzz", category: "Helmets", code: "6X945", name: "Helmet", dealer: 3000, sell: 4200, image: "" }], false);
    expect(r2).toMatchObject({ added: 0, updated: 1 });
    expect((await sql`select dealer_price from products where id = 'p001'`)[0].dealer_price).toBe(3000);
  });
});
