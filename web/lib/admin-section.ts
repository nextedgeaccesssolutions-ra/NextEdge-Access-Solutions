export const ADMIN_SECTIONS = [
  "orders",
  "products",
  "customers",
  "sheet",
  "shopee",
  "marketplace",
  "website",
  "analytics",
  "hero",
  "solar",
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number];

/** Parse the requested admin panel section before the page is rendered. */
export function parseAdminSection(value: unknown): AdminSection {
  return typeof value === "string" && (ADMIN_SECTIONS as readonly string[]).includes(value)
    ? value as AdminSection
    : "orders";
}
