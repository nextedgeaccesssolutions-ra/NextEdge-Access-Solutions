/**
 * schema.org Product JSON-LD for a store item page.
 *
 * Google Merchant listings flag "No global identifier provided (gtin, brand)"
 * when a product has neither a GTIN nor a brand. NEAS items have no barcodes in
 * the supplier sheet, so we send the brand the admin set for the item plus the
 * item code as the manufacturer part number (mpn). Empty values are left out
 * rather than sent as blank strings, which Google treats as invalid.
 */
export const STORE_ORIGIN = "https://www.nextedge-access-solutions.com";

export type ProductSchemaInput = {
  id: string;
  name: string;
  code: string;
  category: string;
  price: number;
  brand?: string | null;
  description?: string | null;
  features?: string | null;
  /** Absolute image URL. */
  image: string;
};

export function productJsonLd(p: ProductSchemaInput) {
  const code = (p.code ?? "").trim();
  const brand = (p.brand ?? "").trim();
  const description = [p.description?.trim(), p.features?.trim()]
    .filter((value): value is string => Boolean(value))
    .join("\n\n");
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: description || undefined,
    sku: code || undefined,
    mpn: code || undefined,
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    category: p.category,
    image: p.image,
    offers: {
      "@type": "Offer",
      priceCurrency: "PHP",
      price: p.price,
      availability: "https://schema.org/InStock",
      url: `${STORE_ORIGIN}/store/p/${p.id}`,
      seller: { "@type": "Organization", name: "NextEdge Access Solutions (NEAS) OPC", url: STORE_ORIGIN },
    },
  };
}
