// Permanent (301/308) redirects for addresses from earlier versions of the NEAS
// website (the Shopify store and the previous site builder) that Google still
// shows or crawls. Each source was taken from Search Console's page report
// (Aug 2025 to Dec 2026) and returns "not found" on the current site.
//
// Rules:
// - Point each old address at the closest current page, never at a page that
//   does not exist (scripts/test-legacy-redirects.mjs checks this).
// - Never redirect an address the current site still serves.
// - Certificate verification addresses (/verified-certificates/*,
//   /pages/certificate-verifier-inspector) are left alone on purpose: sending a
//   verifier to an unrelated page could be mistaken for a failed check.
//
// Next.js removes a trailing slash before these rules run, so "/company/about/"
// reaches the "/company/about" rule.

/** @typedef {{ source: string, destination: string, permanent: true }} Redirect */

/** @type {Array<[string, string]>} */
const RULES = [
  // Company pages
  ["/about-us", "/about"],
  ["/company/about", "/about"],
  ["/company/certifications-partners", "/about"],
  ["/vision-mission/:path*", "/about"],
  ["/our-team/:path*", "/about"],
  ["/nextedge-access-solutions/:path*", "/about"],

  // Duplicate section views of the homepage
  ["/home", "/"],
  ["/partners", "/"],

  // Service pages from the previous site
  ["/industrial-services/ndt-works-via-rope-access", "/services/ndt-inspection"],
  ["/industrial-services/:path*", "/services"],
  ["/commercial-services", "/services"],
  ["/wind-turbine-maintenance-services-1-1", "/services/wind-turbine"],
  ["/telecommunication-services", "/services/metmast-telecom"],
  ["/training-consultancy", "/services/training"],
  ["/structural-design", "/services"],
  ["/structural-certification-and-assessment", "/services"],
  ["/engineering-design-and-signed-and-sealed", "/services"],
  ["/lifeline-tanks-certification", "/services"],
  ["/industries/:path*", "/services"],
  ["/resources/rope-access-safety-guide", "/services/rope-access"],
  ["/resources/:path*", "/services"],
  ["/services/telecom-services", "/services/metmast-telecom"],
  ["/services/telecom-tower-services", "/services/metmast-telecom"],
  ["/services/met-mast-tower-services", "/services/metmast-telecom"],
  ["/services/high-rise-repainting", "/services/coatings"],
  ["/services/high-rise-window-cleaning", "/services/rope-access"],
  ["/services/window-resealing", "/services/rope-access"],
  ["/services/industrial-rope-access", "/services/rope-access"],
  ["/services/training-consultancy", "/services/training"],
  ["/services/industrial-services", "/services"],
  ["/services/construction-services", "/services"],
  ["/services/engineering-services", "/services"],
  ["/services/residential-services", "/services"],
  ["/services/signed-sealed-engineering-design", "/services"],

  // Contact and booking
  ["/pages/contact-us", "/contact"],
  ["/schedule-booking", "/contact"],
  ["/jobs/:path*", "/contact"],

  // Old store and Shopify product addresses
  ["/shop-1", "/store"],
  ["/pages/ppe-supplies", "/store"],
  ["/products/:path*", "/store"],
  // The old Shopify harness collection now has a page of its own.
  ["/collections/harness", "/store/harnesses"],
  ["/collections/harnesses", "/store/harnesses"],
  ["/collections/:path+", "/store"],
  ["/anchor-bolts-system/:path*", "/store"],
  ["/davit-arm-lifeline-system/:path*", "/store"],
  // Old store category pages, e.g. /store/ropes. A single segment only, so
  // product pages at /store/p/<id> are not affected (bare /store/p was never a page).
  // /store/harnesses is a live category page: the singular form goes there, and
  // the catch-all below must not capture it.
  ["/store/harness", "/store/harnesses"],
  ["/store/:category((?!harnesses$)[^/]+)", "/store"],
];

/** @type {Redirect[]} */
export const LEGACY_REDIRECTS = RULES.map(([source, destination]) => ({ source, destination, permanent: true }));
