const LEGACY_TITLES = new Set([
  "NEAS - IRATA Rope Access & Height Safety, Philippines",
  "NEAS — IRATA Rope Access & Height Safety, Philippines",
  // Previous built-in default; it left the company name out of the homepage title.
  "Rope Access & Industrial Services Philippines | NEAS",
]);

const LEGACY_DESCRIPTIONS = new Set([
  "Rope access, NDT inspection, façade, telecom, met mast and wind turbine services, plus PPE supply. Supporting industrial and renewable-energy projects across the Philippines.",
  "Rope access, NDT inspection, façade, telecom, met mast and wind turbine services, plus PPE supply for industrial projects across the Philippines.",
]);

/** Upgrade only the exact legacy defaults; preserve any administrator-authored SEO copy. */
export function normalizeLegacySeoSettings<T extends { title: string; description: string }>(
  value: T,
  defaults: Pick<T, "title" | "description">,
): T {
  return {
    ...value,
    title: LEGACY_TITLES.has(value.title.trim()) ? defaults.title : value.title,
    description: LEGACY_DESCRIPTIONS.has(value.description.trim()) ? defaults.description : value.description,
  };
}
