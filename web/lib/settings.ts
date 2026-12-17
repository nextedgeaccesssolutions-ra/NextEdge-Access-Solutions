import { storeSql as sql } from "./store-db";
import { normalizeLegacySeoSettings } from "./seo-normalization";

export type Seo = {
  title: string; description: string; keywords: string; ogImage: string; canonical: string;
  googleVerification: string; bingVerification: string; semrushUrl?: string; extraMeta?: string; gaMeasurementId: string; robotsIndex: boolean;
};
export type Social = {
  googleBusiness: string; googleMaps: string; googleReview: string; facebook: string; instagram: string; linkedin: string;
  youtube: string; tiktok: string; x: string;
};
export type Business = { name: string; phone: string; email: string; street: string; city: string; region: string; postal: string; country: string; hours: string; logo: string };

export type GeoAeo = {
  enabled: boolean;
  aiSummary: string;
  serviceAreas: string;
  expertise: string;
  entityAliases: string;
  faqItems: { question: string; answer: string }[];
};

export const DEFAULT_GEO_AEO: GeoAeo = {
  enabled: true,
  aiSummary: "NextEdge Access Solutions (NEAS) OPC is a Philippine specialist contractor providing rope access, work-at-height, industrial inspection, NDT support, façade maintenance, telecom tower services, met mast support and renewable energy field services for commercial, industrial and energy-sector clients.",
  serviceAreas: "Philippines\nBulacan\nMetro Manila\nLuzon\nVisayas\nMindanao",
  expertise: "Industrial rope access\nIRATA-aligned work-at-height services\nWind turbine access and maintenance support\nOffshore and onshore access support\nMet mast and telecom tower services\nIndustrial NDT and inspection support\nFaçade inspection and maintenance\nHeight safety and PPE solutions",
  entityAliases: "NextEdge Access Solutions\nNEAS\nNextEdge Access Solutions OPC",
  faqItems: [
    { question: "What services does NextEdge Access Solutions provide?", answer: "NEAS provides specialist rope access, work-at-height support, industrial inspection, NDT support, façade maintenance, telecom tower and met mast services, renewable energy field support, and height-safety solutions. Scope is confirmed against each project's requirements." },
    { question: "Where does NEAS provide rope access services?", answer: "NEAS is based in the Philippines and can discuss projects across Luzon, Visayas and Mindanao, subject to project scope, mobilization requirements and resource availability." },
    { question: "Does NEAS support wind energy and renewable energy projects?", answer: "NEAS can provide specialist access and field support for renewable energy projects, including wind turbine access, inspection and maintenance support, subject to technical review and agreed scope." },
  ],
};

export const DEFAULT_SEO: Seo = {
  title: "Rope Access Services Philippines | NextEdge Access Solutions",
  description: "NEAS delivers rope access, facade, NDT inspection, wind turbine, met mast and telecom services for industrial projects across the Philippines. Request a quote.",
  keywords: "rope access services Philippines, industrial rope access, facade maintenance Philippines, NDT inspection Philippines, wind turbine blade inspection, met mast services, telecom tower maintenance, offshore rope access, height safety PPE, NEAS",
  ogImage: "/img/hero-city.jpg", canonical: "https://www.nextedge-access-solutions.com/",
  googleVerification: "", bingVerification: "", gaMeasurementId: "", robotsIndex: true,
};
export const DEFAULT_SOCIAL: Social = {
  googleBusiness: "", googleMaps: "", googleReview: "",
  facebook: "https://www.facebook.com/NextEdgeAccessSolutionss",
  instagram: "https://www.instagram.com/nextedgeaccesssolutions",
  linkedin: "https://www.linkedin.com/company/nextedge-access-solutions-neas",
  youtube: "https://www.youtube.com/@NextEdgeAccessSolutions",
  tiktok: "https://www.tiktok.com/@nextedgeaccesssolutions",
  x: "",
};
export const DEFAULT_BUSINESS: Business = {
  name: "NextEdge Access Solutions OPC", phone: "+63 991 426 5886", email: "info@nextedge-access-solutions.com",
  street: "B 15 Lot 6, Marilao Grand Villas, Barangay Loma de Gato", city: "Marilao", region: "Bulacan", postal: "3019", country: "PH", hours: "Mo-Su 00:00-23:59", logo: "/img/logo.png",
};

export async function getSetting<T extends object>(key: string, fallback: T): Promise<T> {
  try {
    const rows = await sql`select value from settings where key = ${key}`;
    if (!rows[0]) return fallback;
    const v = JSON.parse(rows[0].value);
    if (!v || typeof v !== "object") return fallback;
    const merged = { ...fallback, ...v } as T;
    if (key === "seo") return normalizeLegacySeoSettings(merged as unknown as Seo, DEFAULT_SEO) as unknown as T;
    if (key === "business") {
      const business = merged as unknown as Business;
      business.street = "B 15 Lot 6, Marilao Grand Villas, Barangay Loma de Gato";
      business.city = "Marilao";
      business.region = "Bulacan";
      business.postal = "3019";
      business.country = "PH";
    }
    return merged;
  } catch { return fallback; }
}
export async function getStringSetting(key: string, fallback: string): Promise<string> {
  try {
    const rows = await sql`select value from settings where key = ${key}`;
    if (!rows[0]) return fallback;
    const value: unknown = JSON.parse(rows[0].value);
    return typeof value === "string" ? value : fallback;
  } catch {
    return fallback;
  }
}
/** Read a setting stored as a JSON array (getSetting would turn it into an object). */
export async function getSettingList<T>(key: string): Promise<T[]> {
  try {
    const rows = await sql`select value from settings where key = ${key}`;
    if (!rows[0]) return [];
    const v = JSON.parse(rows[0].value);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
export async function setSetting(key: string, value: unknown) {
  await sql`insert into settings (key, value) values (${key}, ${JSON.stringify(value)}) on conflict (key) do update set value = excluded.value`;
}
export async function getCategoryMarkup(): Promise<Record<string, number>> {
  try {
    const rows = await sql`select value from settings where key = 'category_markup'`;
    const v = rows[0] ? JSON.parse(rows[0].value) : {};
    return Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number" && n >= 0 && n <= 500)) as Record<string, number>;
  } catch { return {}; }
}

/** Only http(s) links, max 500 chars. */
export function cleanUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  const t = v.trim().slice(0, 500);
  if (!t) return "";
  try { const u = new URL(t); return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : ""; } catch { return ""; }
}
export function cleanText(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "";
}

export type ExtraClient = { id: string; name: string; sector: string; description: string; photo: string };

export function cleanExtraClients(v: unknown): ExtraClient[] | null {
  if (!Array.isArray(v)) return null;
  const out: ExtraClient[] = [];
  for (const raw of v.slice(0, 50)) {
    const c = (raw ?? {}) as Record<string, unknown>;
    const name = cleanText(c.name, 80);
    if (!name) return null;
    const photo = String(c.photo ?? "").trim();
    if (photo && !/^\/api\/img\/[A-Za-z0-9_-]{1,40}$/.test(photo) && !/^https:\/\/[^\s"<>]{1,450}$/i.test(photo)) return null;
    out.push({
      id: cleanText(c.id, 40).replace(/[^A-Za-z0-9_-]/g, "") || Math.random().toString(36).slice(2, 10),
      name,
      sector: cleanText(c.sector, 80),
      description: cleanText(c.description, 300),
      photo,
    });
  }
  return out;
}
