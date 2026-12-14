export type ProductPageContentInput = {
  name: string;
  category: string;
  brand?: string | null;
  code?: string | null;
  description?: string | null;
  features?: string | null;
  specs_url?: string | null;
};

export type ProductPageContent = {
  overview: string;
  specificationStatus: string;
  buyerChecklist: string[];
  orderingGuidance: string;
  hasDescription: boolean;
  hasFeatures: boolean;
  hasDatasheet: boolean;
};

const clean = (value?: string | null) => (value ?? "").trim();

/**
 * Builds buyer guidance from fields already present in the product catalogue.
 * It deliberately does not infer product performance, standards, ratings,
 * materials, fitment or safe-use claims.
 */
export function buildProductPageContent(product: ProductPageContentInput): ProductPageContent {
  const name = clean(product.name) || "This product";
  const category = clean(product.category) || "General";
  const brand = clean(product.brand);
  const code = clean(product.code);
  const hasDescription = Boolean(clean(product.description));
  const hasFeatures = Boolean(clean(product.features));
  const hasDatasheet = Boolean(clean(product.specs_url));

  const identifiers = [
    brand ? `The catalogue lists the brand as ${brand}.` : "",
    code ? `The catalogue item code is ${code}.` : "",
  ].filter(Boolean).join(" ");

  const overview = [
    `This NEAS Online Store listing is for ${name}, classified under ${category}.`,
    identifiers,
    "Review the listing information against the requirements of your task and work environment before placing an order.",
  ].filter(Boolean).join(" ");

  const specificationStatus = hasFeatures || hasDatasheet
    ? `The current catalogue ${hasFeatures && hasDatasheet ? "lists technical features and links a datasheet" : hasFeatures ? "lists technical features" : "links a technical datasheet"} for this item. Check the available details against the manufacturer's current documentation. Confirm the exact application, compatibility, dimensions or fit, capacity or ratings, and applicable standards required for your work; this page does not assume details that are not stated in the catalogue.`
    : "Detailed technical specifications are not included in the current catalogue for this item. Ask NEAS to confirm the manufacturer's current datasheet, intended application, compatibility, dimensions or fit, capacity or ratings, and applicable standards before purchase or use. No technical values or certifications are assumed on this page.";

  const buyerChecklist = [
    "Match the product name, category, brand and item code to the item requested for your job.",
    "Confirm that the product is suitable for the intended task and work environment using manufacturer documentation.",
    "Check compatibility with the equipment or system it will be used with; do not rely on the product name alone.",
    "Verify required dimensions, fit, capacity or ratings, and applicable standards with the manufacturer or NEAS before purchase.",
  ];

  const orderingGuidance = "Use the Buy now link to continue through the NEAS Online Store and review the selected item before checkout. If the item code, specification, or compatibility is unclear, contact NEAS for confirmation before ordering. Stock is confirmed after payment.";

  return {
    overview,
    specificationStatus,
    buyerChecklist,
    orderingGuidance,
    hasDescription,
    hasFeatures,
    hasDatasheet,
  };
}
