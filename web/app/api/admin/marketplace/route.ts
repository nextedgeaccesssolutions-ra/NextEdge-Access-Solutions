import { requireAdmin } from "@/lib/admin";
import { storeSql } from "@/lib/store-db";
import { bad, ok } from "@/lib/http";
import { listProducts, sql } from "@/lib/db";
import { ensureMarketplaceSchema, getMarketplaceRows } from "@/lib/marketplace";
import { isHttpsImageReference } from "@/lib/marketplace-image";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) return bad("Admin access required.", 403);
  try {
    return ok(await getMarketplaceRows());
  } catch (error) {
    console.error("[marketplace] admin list failed", error);
    return bad("Could not load marketplace inventory.", 500);
  }
}

export async function PATCH(req: Request) {
  if (!(await requireAdmin())) return bad("Admin access required.", 403);
  try {
    await ensureMarketplaceSchema();
    const body = await req.json().catch(() => ({}));
    const id = String(body.productId || "").trim();
    if (!id || id.length > 160) return bad("A valid product ID is required.");
    const [product] = await storeSql`select id, active from products where id = ${id}`;
    if (!product) return bad("Product not found.", 404);

    if (body.action === "stock") {
      const qty = body.stockQuantity === null || body.stockQuantity === "" ? null : Number(body.stockQuantity);
      if (qty !== null && (!Number.isInteger(qty) || qty < 0 || qty > 1000000)) return bad("Stock must be a whole number from 0 to 1,000,000.");
      await sql`insert into neas_marketplace_products (product_id, stock_quantity, updated_at)
        values (${id}, ${qty}, now()) on conflict (product_id) do update set stock_quantity = excluded.stock_quantity, updated_at = now()`;
      return ok({ saved: true });
    }

    if (body.action === "approve") {
      const [current] = await listProducts(true).then((items) => items.filter((p) => p.id === id));
      if (!current || !current.active) return bad("Only active website products can be approved.");
      const [state] = await sql`select stock_quantity from neas_marketplace_products where product_id = ${id}`;
      if (state?.stock_quantity == null || Number(state.stock_quantity) <= 0) return bad("Enter verified physical stock above zero before approval.");
      if (!isHttpsImageReference(current.image)) return bad("A valid public HTTPS product image URL is required before approval.");
      await sql`insert into neas_marketplace_products (product_id, approved_price, approved_at, approved, meta_status, updated_at)
        values (${id}, ${current.price}, now(), true, 'feed_ready', now())
        on conflict (product_id) do update set approved_price = excluded.approved_price, approved_at = now(), approved = true, meta_status = 'feed_ready', updated_at = now()`;
      return ok({ approved: true, approvedPrice: current.price });
    }

    if (body.action === "revoke") {
      await sql`update neas_marketplace_products set approved = false, meta_status = 'paused', updated_at = now() where product_id = ${id}`;
      return ok({ approved: false });
    }

    if (body.action === "status") {
      const meta = String(body.metaStatus || "");
      const personal = String(body.personalStatus || "");
      const url = String(body.personalUrl || "").trim();
      const metaAllowed = ["not_submitted", "feed_ready", "listed", "rejected", "paused"];
      const personalAllowed = ["not_listed", "draft", "pending_review", "active", "sold", "removed"];
      if (!metaAllowed.includes(meta) || !personalAllowed.includes(personal)) return bad("Invalid listing status.");
      if (url && !/^https:\/\/([a-z0-9-]+\.)?facebook\.com\//i.test(url)) return bad("Marketplace listing URL must be a Facebook HTTPS URL.");
      await sql`insert into neas_marketplace_products (product_id, meta_status, personal_status, personal_url, updated_at)
        values (${id}, ${meta}, ${personal}, ${url || null}, now())
        on conflict (product_id) do update set meta_status = excluded.meta_status, personal_status = excluded.personal_status, personal_url = excluded.personal_url, updated_at = now()`;
      return ok({ saved: true });
    }
    return bad("Unsupported marketplace action.");
  } catch (error) {
    console.error("[marketplace] admin update failed", error);
    return bad("Marketplace update failed. No product price or website catalog data was changed.", 500);
  }
}
