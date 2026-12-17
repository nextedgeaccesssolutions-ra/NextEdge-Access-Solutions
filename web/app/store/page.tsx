import { listProducts, type Product } from "@/lib/db";
import { dedupePublicProducts } from "@/lib/catalog";
import { getUser } from "@/lib/auth";
import { BANK } from "@/lib/http";
import StoreClient from "./StoreClient";
import StorePromoBanner from "./StorePromoBanner";
import { findShopeeListing, shopeeItemUrl } from "@/lib/shopee-listings";
import catalog from "../../scripts/catalog.json";
import { fallbackPhoto } from "@/lib/photo-manifest";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rope Access & Height Safety Equipment", description: "Shop Skylotec, Singing Rock and Trestec height-safety and rope-access equipment from NEAS. Request availability and delivery across the Philippines.", alternates: { canonical: "https://www.nextedge-access-solutions.com/store" } };

export default async function Store() {
  let live = true;
  const [products, user] = await Promise.all([
    listProducts().catch((err): Product[] => { live = false; console.error("[store] listProducts failed; serving static fallback catalog:", err); return catalog.map((p) => ({
      id: p.id,
      category: p.cat,
      code: p.code,
      name: p.name,
      dealer_price: p.dealer,
      price_override: null,
      active: true,
      price: Math.ceil((Number(p.dealer) * 1.2) / 5) * 5,
      image: fallbackPhoto(p.name, p.code),
      description: "",
      features: "",
      specs_url: "",
      name_sheet: p.name,
      code_sheet: p.code,
      category_sheet: p.cat,
      name_override: null,
      code_override: null,
      category_override: null, dealer_price_sheet: null, dealer_override: null, brand: "",
    })); }),
    getUser().catch(() => null),
  ]);
  const pub = dedupePublicProducts(products).map((p) => ({ id: p.id, category: p.category, code: p.code, name: p.name, price: p.price, image: (p as { image?: string }).image ?? "", description: (p as { description?: string }).description ?? "", features: (p as { features?: string }).features ?? "", specs_url: (p as { specs_url?: string }).specs_url ?? "", shopee_url: (() => { const l = findShopeeListing(p.name); return l ? shopeeItemUrl(l.itemId) : ""; })() }));
  const origin = "https://www.nextedge-access-solutions.com";
  const itemList = live && pub.length ? {
    "@context": "https://schema.org", "@type": "ItemList", name: "NEAS Online Store",
    itemListElement: pub.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${origin}/store/p/${encodeURIComponent(p.id)}`, name: p.name })),
  } : null;
  return <div className="wrap" style={{ padding: "40px 20px" }}>
    {itemList && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList).replace(/</g, "\\u003c") }} />}
    <StorePromoBanner />
    <div className="eyebrow reveal">Online Store · PPE &amp; Rope Access Equipment</div>
    <h1 className="reveal">Shop Certified Height-Safety Gear</h1>
    <p className="muted reveal" style={{ maxWidth: 680 }}>Genuine Skylotec, Singing Rock and Trestec equipment. Order online and pay by bank transfer. We confirm stock and delivery once payment is received.</p>
    <p className="reveal" style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "4px 0 18px" }}>
      <a className="btn btn-primary" href="https://api.whatsapp.com/send?phone=639914265886&text=Hi%20NEAS%2C%20I%27d%20like%20to%20ask%20about%20equipment%20from%20your%20store." target="_blank" rel="noopener noreferrer">WhatsApp for stock &amp; bulk prices</a>
      <a className="btn" href="https://shopee.ph/nextedgeaccesssolutionsneas" target="_blank" rel="noopener noreferrer" aria-label="Buy on Shopee (opens our Shopee shop in a new tab)" style={{ background: "#EE4D2D", borderColor: "#EE4D2D", color: "#fff" }}>Buy on Shopee</a>
      <a className="btn" href="tel:+639914265886">Call +63 991 426 5886</a>
      <a className="btn" href="mailto:info@nextedge-access-solutions.com?subject=Inquiry">Email us</a>
    </p>
    <StoreClient linkable={live} products={pub} user={user ? { name: user.name, phone: user.phone, email: user.email } : null} bank={BANK} />
    <section aria-labelledby="store-guide" style={{ maxWidth: 900, margin: "56px auto 20px", lineHeight: 1.75 }}>
      <h2 id="store-guide">Rope Access and Height-Safety Equipment for Philippine Worksites</h2>
      <p>NEAS supplies selected personal protective equipment and work-at-height products for rope access technicians, industrial maintenance teams, construction contractors, renewable-energy operators, telecom crews, and facility managers in the Philippines. The online catalogue includes equipment categories such as helmets, full-body harnesses, ropes, descenders, ascenders, connectors, lanyards, pulleys, anchors, slings, rope-protection products, bags, and accessories. Looking for a harness? See our <a href="/store/harnesses">full body safety harnesses</a> with prices.</p>
      <p>Choosing equipment requires more than comparing prices. Confirm that each item is appropriate for the task, compatible with the rest of the system, within its inspection and service life, and compliant with the applicable manufacturer instructions and workplace requirements. Product specifications, certification markings, intended use, user weight limits, compatibility, and environmental conditions should be reviewed by a competent person before purchase or deployment. Never substitute a product solely because it appears similar.</p>
      <p>Use the catalogue search and category filters to identify products, then add items to your enquiry or checkout. Stock, final pricing, delivery arrangements, and product suitability are confirmed by NEAS before an order is finalized. For project quantities, technical questions, equipment packages, or procurement support, contact the NEAS team with your required product, intended application, quantity, and delivery location.</p>
      <h3>Equipment selection and ordering</h3>
      <p>NEAS supports customers seeking rope-access PPE and height-safety equipment for industrial, commercial, construction, telecom, and renewable-energy applications. Orders are subject to stock confirmation. Where a product requires a specific technical document or manufacturer reference, request the latest information from NEAS before use. All equipment must be selected, inspected, maintained, and used in accordance with its manufacturer instructions and the site's approved risk assessment and safe system of work.</p>
      <p>For bulk requirements or specialist project scopes, <a href="/contact">request a quotation from NEAS</a>. For information about handling customer and order information, read our <a href="/privacy-policy">Privacy Policy</a>.</p>
    </section>
  </div>;
}
