export const dynamic = "force-dynamic";

/**
 * /contact duplicates the homepage's contact section verbatim. Keep the
 * homepage as the single indexable document and preserve the visitor's intent
 * by sending the old URL to the contact section on the canonical homepage.
 */
export async function GET(request: Request) {
  return new Response(null, {
    status: 301,
    headers: {
      location: new URL("/#contact", request.url).toString(),
      "cache-control": "public, max-age=3600",
    },
  });
}
