import { storeSql as sql } from "@/lib/store-db";
import { readPhoto } from "@/lib/photo-store";

const headers = (mime: string) => ({ "content-type": mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{16}$/.test(id)) return new Response("Not found", { status: 404 });
  // Cloudflare R2 first: it keeps working when the database is unreachable.
  const stored = await readPhoto(id);
  if (stored) return new Response(stored.data, { headers: headers(stored.mime) });
  try {
    const [r] = await sql`select mime, data from product_images where id = ${id}`;
    if (!r) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(r.data), { headers: headers(r.mime) });
  } catch (err) {
    console.error("[img] photo not in R2 and database unavailable", { id, err: String(err).slice(0, 200) });
    return new Response("Photo temporarily unavailable", { status: 503, headers: { "cache-control": "no-store" } });
  }
}
