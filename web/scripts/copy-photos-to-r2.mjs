#!/usr/bin/env node
/**
 * Copy every stored product photo from the Postgres database (Neon) into the
 * Cloudflare R2 bucket `neas-product-photos`, and write lib/photo-manifest.json
 * so the store's fallback catalogue can show photos without the database.
 *
 * Read-only on the database. Run from web/ when the database is reachable:
 *
 *   DATABASE_URL=... CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
 *     node scripts/copy-photos-to-r2.mjs            # copy + manifest
 *   DATABASE_URL=... node scripts/copy-photos-to-r2.mjs --dry-run   # list only
 *
 * Photos are uploaded with `wrangler r2 object put --remote` under
 * products/<id>, matching the public address /api/img/<id>. Re-running is safe:
 * objects are overwritten with the same bytes.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

const BUCKET = process.env.R2_PHOTO_BUCKET || "neas-product-photos";
const dryRun = process.argv.includes("--dry-run");
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) { console.error("Set DATABASE_URL to the Neon connection string."); process.exit(1); }
const sql = neon(url);

const key = (name, code = "") => `${String(code).trim().toLowerCase()}|${String(name).trim().toLowerCase().replace(/\s+/g, " ")}`;
const nameKey = (name) => String(name).trim().toLowerCase().replace(/\s+/g, " ");

const products = await sql`select id, name, code, image_url from products where image_url is not null and image_url <> ''`;
console.log(`${products.length} products have a photo.`);

const manifest = {};
const storedIds = new Set();
for (const p of products) {
  const img = String(p.image_url);
  manifest[key(p.name, p.code ?? "")] = img;
  manifest[nameKey(p.name)] ??= img;
  const m = img.match(/^\/api\/img\/([a-f0-9]{16})$/);
  if (m) storedIds.add(m[1]);
}
console.log(`${storedIds.size} photos are stored inside the database; the rest are links to other sites.`);

let copied = 0, missing = 0;
if (!dryRun) {
  const dir = mkdtempSync(join(tmpdir(), "neas-photos-"));
  try {
    for (const id of storedIds) {
      const [r] = await sql`select mime, data from product_images where id = ${id}`;
      if (!r) { missing++; console.warn(`missing in database: ${id}`); continue; }
      const file = join(dir, id);
      writeFileSync(file, Buffer.from(r.data));
      execFileSync("npx", ["wrangler", "r2", "object", "put", `${BUCKET}/products/${id}`, "--file", file, "--content-type", r.mime, "--remote"], { stdio: "inherit" });
      copied++;
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

writeFileSync(new URL("../lib/photo-manifest.json", import.meta.url), JSON.stringify(manifest, Object.keys(manifest).sort(), 2) + "\n");
console.log(`Copied ${copied} photos to R2 (${missing} missing). Wrote lib/photo-manifest.json with ${Object.keys(manifest).length} entries.`);
