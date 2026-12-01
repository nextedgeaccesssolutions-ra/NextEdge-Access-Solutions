import { sql, listProducts } from "@/lib/db";
import { isHttpsImageReference } from "@/lib/marketplace-image";

export type MarketplaceStatus = {
  product_id: string;
  stock_quantity: number | null;
  approved_price: number | null;
  approved_at: string | null;
  approved: boolean;
  meta_status: string;
  personal_status: string;
  personal_url: string | null;
  updated_at: string;
};

let schemaReady: Promise<void> | null = null;
export function ensureMarketplaceSchema(): Promise<void> {
  schemaReady ??= sql`create table if not exists neas_marketplace_products (
    product_id text primary key,
    stock_quantity integer,
    approved_price numeric(12,2),
    approved_at timestamptz,
    approved boolean not null default false,
    meta_status text not null default 'not_submitted',
    personal_status text not null default 'not_listed',
    personal_url text,
    updated_at timestamptz not null default now(),
    constraint neas_marketplace_stock_nonnegative check (stock_quantity is null or stock_quantity >= 0),
    constraint neas_marketplace_meta_status check (meta_status in ('not_submitted','feed_ready','listed','rejected','paused')),
    constraint neas_marketplace_personal_status check (personal_status in ('not_listed','draft','pending_review','active','sold','removed'))
  )`.then(() => undefined).catch((err) => {
    schemaReady = null;
    throw err;
  });
  return schemaReady;
}

export async function getMarketplaceRows() {
  await ensureMarketplaceSchema();
  const products = await listProducts(true);
  const statuses = await sql`select * from neas_marketplace_products order by updated_at desc`;
  const byId = new Map(statuses.map((s) => [String(s.product_id), s]));
  return products.map((p) => {
    const s = byId.get(p.id);
    return {
      id: p.id, name: p.name, code: p.code, category: p.category, price: p.price,
      image: p.image, active: p.active,
      stock_quantity: s?.stock_quantity == null ? null : Number(s.stock_quantity),
      approved_price: s?.approved_price == null ? null : Number(s.approved_price),
      approved_at: s?.approved_at ? String(s.approved_at) : null,
      approved: Boolean(s?.approved),
      meta_status: s?.meta_status ?? "not_submitted",
      personal_status: s?.personal_status ?? "not_listed",
      personal_url: s?.personal_url ?? "",
      updated_at: s?.updated_at ? String(s.updated_at) : "",
    };
  });
}

export function csvField(value: unknown): string {
  let s = String(value ?? "");
  if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

/**
 * Approved products automatically use the current NEAS website product fields
 * and price. approved_price remains an initial approval/audit snapshot only;
 * later website price edits do not require per-change reapproval.
 */
export async function getApprovedMetaFeed() {
  const rows = await getMarketplaceRows();
  const base = "https://www.next-edge-access-solutions.com";
  return rows.filter((p) =>
    p.active && p.approved && p.stock_quantity !== null && p.stock_quantity > 0 &&
    Number.isFinite(Number(p.price)) && Number(p.price) > 0 &&
    isHttpsImageReference(p.image)
  ).map((p) => ({
    id: p.id,
    title: p.name,
    description: p.name + (p.code ? " | SKU: " + p.code : "") + " | NEAS PPE & Rope Access Equipment",
    availability: "in stock",
    condition: "new",
    price: Number(p.price).toFixed(2) + " PHP",
    link: base + "/store/p/" + encodeURIComponent(p.id),
    image_link: p.image.startsWith("/") ? base + p.image : p.image,
    brand: "NEAS",
    inventory: p.stock_quantity,
  }));
}
