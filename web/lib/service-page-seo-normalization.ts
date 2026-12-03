type SolarServiceMetadata = {
  id: string;
  title: string;
  h1: string;
  metaDescription: string;
};

const LEGACY_SOLAR_METADATA = {
  title: "Solar Energy & Industrial Services Philippines | NEAS",
  h1: "Solar Energy & Industrial Services",
  metaDescription: "NEAS supports solar energy and industrial projects in the Philippines with specialist access, project support, inspection, maintenance and industrial services.",
};

/** Upgrade only known legacy solar SEO values; preserve administrator-authored edits. */
export function normalizeLegacySolarServiceMetadata<T extends SolarServiceMetadata>(
  page: T,
  defaults: Pick<T, "title" | "h1" | "metaDescription">,
): T {
  if (page.id !== "solar-energy-industrial") return page;
  return {
    ...page,
    title: page.title === LEGACY_SOLAR_METADATA.title ? defaults.title : page.title,
    h1: page.h1 === LEGACY_SOLAR_METADATA.h1 ? defaults.h1 : page.h1,
    metaDescription: page.metaDescription === LEGACY_SOLAR_METADATA.metaDescription
      ? defaults.metaDescription
      : page.metaDescription,
  };
}
