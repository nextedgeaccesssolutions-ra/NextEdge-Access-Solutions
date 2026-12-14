import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { listProducts } from "@/lib/db";
import ShareBar from "@/components/ShareBar";
import { productJsonLd } from "@/lib/product-schema";
import { buildProductPageContent } from "@/lib/product-page-content";

export const dynamic = "force-dynamic";
const ORIGIN = "https://www.nextedge-access-solutions.com";
const peso = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");
async function find(id: string) { return (await listProducts().catch(() => [])).find((p) => p.id === id); }

/**
 * Product IDs change when the catalogue is re-imported, and Google still sends
 * visitors to old IDs (for example /store/p/s6d9dea72b0). Send those to the store
 * with a permanent redirect instead of a "not found" page, but only when the
 * catalogue actually loaded: a database error must never become a cached 308.
 */
async function findOrRedirect(id: string) {
  let products: Awaited<ReturnType<typeof listProducts>>;
  try {
    products = await listProducts();
  } catch {
    notFound();
  }
  const product = products.find((p) => p.id === id);
  if (product) return product;
  if (products.length > 0) permanentRedirect("/store");
  notFound();
}
const abs = (img: string) => (img ? (img.startsWith("/") ? ORIGIN + img : img) : ORIGIN + "/img/hero-city.jpg");

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await find((await params).id);
  if (!p) return { title: "Product not found — NEAS" };
  // Keep product intent first and every generated product title within 60 characters.
  const productTitle = p.name.length > 50 ? `${p.name.slice(0, 50).trimEnd()}…` : p.name;
  const title = `${productTitle} | NEAS`;
  const description = `${p.name}${p.code ? ` (code ${p.code})` : ""} · ${p.category}. Genuine height-safety equipment from NextEdge Access Solutions. Order online, pay by bank transfer.`;
  const url = `${ORIGIN}/store/p/${p.id}`;
  return { title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", siteName: "NEAS Online Store", images: [{ url: abs(p.image) }] },
    twitter: { card: "summary_large_image", title, description, images: [abs(p.image)] } };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const p = await findOrRedirect((await params).id);
  const content = buildProductPageContent(p);
  const ld = productJsonLd({ id: p.id, name: p.name, code: p.code, category: p.category, price: p.price, brand: p.brand, description: p.description, features: p.features, image: abs(p.image) });
  return <div className="wrap" style={{ padding: "36px 20px", maxWidth: 980 }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <a href="/store" className="muted" style={{ fontSize: 14 }}>← Back to Online Store</a>
    <div className="card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 28, marginTop: 14 }}>
      <div style={{ background: "#f8fafc", borderRadius: 12, display: "grid", placeItems: "center", minHeight: 280, overflow: "hidden" }}>
        {p.image ? <img src={p.image} alt={p.name} style={{ width: "100%", maxHeight: 420, objectFit: "contain" }} /> : <span style={{ fontSize: 64, opacity: .3 }}>🛡️</span>}
      </div>
      <div>
        <div className="eyebrow">{p.category}</div>
        <h1 style={{ fontSize: 28 }}>{p.name}</h1>
        {p.brand && <p className="muted" style={{ margin: "0 0 4px" }}>Brand: {p.brand}</p>}
        {p.code && <p className="muted" style={{ margin: "0 0 8px" }}>Item code: {p.code}</p>}
        <div style={{ fontSize: 30, fontWeight: 800, margin: "8px 0 14px" }}>{peso(p.price)}</div>
        <a className="btn btn-primary" href={`/store?p=${p.id}`} style={{ background: "#15803d" }}>Buy now in Online Store</a>
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>Prices in PHP. Payment by bank transfer to Security Bank. Stock confirmed after payment.</p>

        <section aria-labelledby="product-overview">
          <h2 id="product-overview" style={{ fontSize: 18, margin: "18px 0 6px" }}>Product overview</h2>
          <p style={{ lineHeight: 1.65 }}>{content.overview}</p>
        </section>

        {p.description && <section aria-labelledby="product-description">
          <h2 id="product-description" style={{ fontSize: 18, margin: "18px 0 6px" }}>Product description</h2>
          <p style={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>{p.description}</p>
        </section>}

        {p.features && <section aria-labelledby="technical-features">
          <h2 id="technical-features" style={{ fontSize: 18, margin: "18px 0 6px" }}>Technical features</h2>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>{p.features.split("\n").filter((l) => l.trim()).map((l, i) => <li key={i}>{l.replace(/^[-•*]\s*/, "")}</li>)}</ul>
        </section>}

        {p.specs_url && <p><a className="btn btn-ghost" href={p.specs_url} target="_blank" rel="noopener">📄 View technical specs ↗</a></p>}

        <section aria-labelledby="specifications-compatibility">
          <h2 id="specifications-compatibility" style={{ fontSize: 18, margin: "18px 0 6px" }}>Specifications and compatibility</h2>
          <p style={{ lineHeight: 1.65 }}>{content.specificationStatus}</p>
        </section>

        <section aria-labelledby="before-you-order">
          <h2 id="before-you-order" style={{ fontSize: 18, margin: "18px 0 6px" }}>Before you order</h2>
          <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.65 }}>
            {content.buyerChecklist.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
          <p style={{ lineHeight: 1.65 }}>{content.orderingGuidance}</p>
        </section>

        <ShareBar path={`/store/p/${p.id}`} title={p.name} price={peso(p.price)} />
      </div>
    </div>
  </div>;
}
