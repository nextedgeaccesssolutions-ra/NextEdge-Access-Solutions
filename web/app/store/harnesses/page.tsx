import type { Metadata } from "next";
import Link from "next/link";
import { listProducts } from "@/lib/db";
import { dedupePublicProducts } from "@/lib/catalog";
import {
  HARNESS_DESCRIPTION,
  HARNESS_H1,
  HARNESS_INTRO,
  HARNESS_ORIGIN,
  HARNESS_PATH,
  HARNESS_TITLE,
  harnessFaqs,
  harnessJsonLd,
  peso,
  productPath,
  selectHarnesses,
} from "@/lib/harness-page";

// Prices and stock come from the live catalogue, like /store.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: HARNESS_TITLE },
  description: HARNESS_DESCRIPTION,
  alternates: { canonical: HARNESS_ORIGIN + HARNESS_PATH },
  openGraph: {
    title: HARNESS_TITLE,
    description: HARNESS_DESCRIPTION,
    url: HARNESS_ORIGIN + HARNESS_PATH,
    type: "website",
    siteName: "NEAS Online Store",
  },
  twitter: { card: "summary_large_image", title: HARNESS_TITLE, description: HARNESS_DESCRIPTION },
};

const WHATSAPP =
  "https://api.whatsapp.com/send?phone=639914265886&text=Hi%20NEAS%2C%20I%27d%20like%20to%20ask%20about%20safety%20harnesses%20from%20your%20store.";

export default async function HarnessesPage() {
  // On a database error, show the copy and a link to the store, never a guessed list.
  const products = await listProducts().catch((err) => {
    console.error("[store/harnesses] listProducts failed; product list omitted:", err);
    return null;
  });
  const harnesses = products ? selectHarnesses(dedupePublicProducts(products)) : [];
  const faqs = harnessFaqs(harnesses);
  const ld = harnessJsonLd(harnesses, faqs);

  return <div className="wrap" style={{ padding: "40px 20px" }}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    <nav aria-label="Breadcrumb" className="muted" style={{ fontSize: 14, marginBottom: 10 }}>
      <Link href="/">Home</Link> › <Link href="/store">Online Store</Link> › <span aria-current="page">Safety Harnesses</span>
    </nav>
    <div className="eyebrow">Online Store · Harnesses</div>
    <h1>{HARNESS_H1}</h1>
    {HARNESS_INTRO.map((text, i) => <p key={i} className="muted" style={{ maxWidth: 760, lineHeight: 1.7 }}>{text}</p>)}
    <p style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "8px 0 26px" }}>
      <a className="btn btn-primary" href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp for stock &amp; bulk prices</a>
      <a className="btn" href="https://shopee.ph/nextedgeaccesssolutionsneas" target="_blank" rel="noopener noreferrer" aria-label="Buy on Shopee (opens our Shopee shop in a new tab)" style={{ background: "#EE4D2D", borderColor: "#EE4D2D", color: "#fff" }}>Buy on Shopee</a>
      <a className="btn" href="tel:+639914265886">Call +63 991 426 5886</a>
    </p>

    <section aria-labelledby="harness-list">
      <h2 id="harness-list">Harnesses in stock at NEAS</h2>
      {harnesses.length ? <ul style={{ listStyle: "none", padding: 0, margin: "16px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(230px,1fr))", gap: 18 }}>
        {harnesses.map((h) => <li key={h.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <a href={productPath(h.id)} style={{ background: "#f8fafc", borderRadius: 10, display: "grid", placeItems: "center", height: 200, overflow: "hidden" }}>
            {h.image ? <img src={h.image} alt={h.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <span aria-hidden="true" style={{ fontSize: 48, opacity: .3 }}>🛡️</span>}
          </a>
          <h3 style={{ fontSize: 16, margin: 0 }}><a href={productPath(h.id)}>{h.name}</a></h3>
          {h.brand ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>Brand: {h.brand}</p> : null}
          {h.code ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>Item code: {h.code}</p> : null}
          <p style={{ fontSize: 22, fontWeight: 800, margin: "4px 0" }}>{peso(h.price)}</p>
          <p style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "auto 0 0" }}>
            <a className="btn btn-primary" href={`/store?p=${encodeURIComponent(h.id)}`}>Buy now</a>
            <a className="btn btn-ghost" href={productPath(h.id)}>Details</a>
          </p>
        </li>)}
      </ul> : <p className="muted">The harness list could not be loaded just now. <Link href="/store">Browse the full online store</Link> or message us on WhatsApp for current stock.</p>}
      <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>Prices in PHP. Payment by bank transfer. Stock and delivery are confirmed after payment.</p>
    </section>

    <section aria-labelledby="harness-guide" style={{ maxWidth: 900, margin: "48px 0 20px", lineHeight: 1.75 }}>
      <h2 id="harness-guide">Choosing a safety harness for your worksite</h2>
      <p>Start with the task. Rope access and work positioning mean sitting in the harness for long periods, so comfort and the right attachment points for your rope system matter most. Fall arrest work needs attachment points rated to stop a fall. Then match the size to the wearer, check that the harness works with your lanyards, connectors and devices, and read the manufacturer's instructions and markings.</p>
      <p>Before each use, check the webbing, stitching, buckles and attachment points. Take a harness out of service after a fall or if you find damage, and keep a record of its detailed inspections. If you need help, our team can advise on harnesses, lanyards and complete fall protection kits, and our <Link href="/services/training">working at heights and rope access training</Link> covers choosing, inspecting and wearing harnesses.</p>
      <p>Looking for the rest of your kit? <Link href="/store">Browse the full online store</Link> for helmets, ropes, descenders, ascenders, connectors, lanyards and anchors.</p>
    </section>

    <section aria-labelledby="harness-faq" style={{ maxWidth: 900, margin: "40px 0 20px", lineHeight: 1.7 }}>
      <h2 id="harness-faq">Safety harness FAQs</h2>
      {faqs.map((f) => <details key={f.q} style={{ borderBottom: "1px solid #e2e8f0", padding: "12px 0" }}>
        <summary style={{ fontWeight: 700, cursor: "pointer" }}>{f.q}</summary>
        <p style={{ margin: "8px 0 0" }}>{f.a}</p>
      </details>)}
    </section>
  </div>;
}
