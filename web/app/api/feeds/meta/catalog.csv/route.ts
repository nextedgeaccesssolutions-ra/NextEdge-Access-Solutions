import { timingSafeEqual } from "node:crypto";
import { getApprovedMetaFeed, csvField } from "@/lib/marketplace";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function validToken(candidate: string, expected: string) {
  if (!candidate || expected.length < 32 || candidate.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
}

export async function GET(req: Request) {
  const expected = process.env.META_CATALOG_FEED_TOKEN || "";
  const supplied = new URL(req.url).searchParams.get("key") || "";
  if (!validToken(supplied, expected)) return new Response("Not found", { status: 404 });
  try {
    const products = await getApprovedMetaFeed();
    const headers = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand"];
    const lines = [headers.map(csvField).join(","), ...products.map((p) =>
      [p.id, p.title, p.description, p.availability, p.condition, p.price, p.link, p.image_link, p.brand].map(csvField).join(",")
    )];
    return new Response("\uFEFF" + lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[meta-feed] generation failed", error);
    return new Response("Feed temporarily unavailable", { status: 503 });
  }
}
