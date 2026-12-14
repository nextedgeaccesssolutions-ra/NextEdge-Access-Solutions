/** Shared, bounded metadata for catalogue product pages. */
const clean = (value: string) => value.trim().replace(/\\s+/g, " ");

export function buildProductMetaTitle(name: string): string {
  const productName = clean(name);
  // Leave room for the brand suffix while keeping the complete title <= 60 chars.
  const compactName = productName.length > 50
    ? `${productName.slice(0, 49).trimEnd()}…`
    : productName;
  return `${compactName} | NEAS`;
}

export function buildProductMetaDescription(name: string, category: string): string {
  const productName = clean(name);
  const productCategory = clean(category);
  const base = `${productName}${productCategory ? ` – ${productCategory}` : ""}. Check details and order online from NEAS Philippines.`;
  if (base.length <= 160) return base;

  // Trim on a word boundary so snippets do not end halfway through a word.
  const candidate = base.slice(0, 159);
  const boundary = candidate.lastIndexOf(" ");
  const end = boundary >= Math.min(productName.length, 100) ? boundary : 159;
  return `${candidate.slice(0, end).trimEnd()}…`;
}
