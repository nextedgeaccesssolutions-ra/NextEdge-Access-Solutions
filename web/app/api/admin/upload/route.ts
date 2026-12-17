import { randomBytes } from "node:crypto";
import { storeSql as sql } from "@/lib/store-db";
import { writePhoto } from "@/lib/photo-store";
import { requireAdmin } from "@/lib/admin";
import { getMkUser } from "@/lib/marketing";
import { bad, ok } from "@/lib/http";
import { rateLimitRequest } from "@/lib/rate-limit";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
/** Staff-only image upload (logo, marketing media). Returns a site-relative URL. */
export async function POST(req: Request) {
  const limited = rateLimitRequest(req, "admin-upload", 10, 60_000);
  if (limited) return limited;
  if (!(await requireAdmin()) && !(await getMkUser())) return bad("Please log in.", 403);
  const f = (await req.formData().catch(() => null))?.get("file");
  if (!(f instanceof File) || !f.size) return bad("Choose an image to upload.");
  if (!TYPES.includes(f.type)) return bad("Image must be JPG, PNG, WebP or GIF.");
  if (f.size > 3 * 1024 * 1024) return bad("Image must be 3 MB or smaller.");
  const key = randomBytes(8).toString("hex");
  const bytes = Buffer.from(await f.arrayBuffer());
  await writePhoto(key, f.type, bytes);
  await sql`insert into product_images (id, mime, data) values (${key}, ${f.type}, ${bytes})`;
  return ok({ url: `/api/img/${key}` });
}
