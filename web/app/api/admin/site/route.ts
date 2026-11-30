import { requireAdmin } from "@/lib/admin";
import { setSetting, cleanText, cleanUrl, DEFAULT_SEO, DEFAULT_SOCIAL, DEFAULT_BUSINESS, DEFAULT_GEO_AEO, cleanExtraClients } from "@/lib/settings";
import { bad, ok } from "@/lib/http";
import { sanitizeHeroSlides } from "@/lib/hero-carousel";
import { sanitizeSolarServicePage } from "@/lib/service-page-validation";

export async function PUT(req: Request) {
  if (!(await requireAdmin())) return bad("Admin access required.", 403);
  const b = await req.json().catch(() => ({}));
  if (b.seo) {
    const s = b.seo;
    const ga = cleanText(s.gaMeasurementId, 20);
    if (ga && !/^G-[A-Z0-9]{4,15}$/.test(ga)) return bad("Google Analytics ID must look like G-XXXXXXXXXX.");
    await setSetting("seo", {
      title: cleanText(s.title, 70) || DEFAULT_SEO.title,
      description: cleanText(s.description, 170) || DEFAULT_SEO.description,
      keywords: cleanText(s.keywords, 400),
      ogImage: s.ogImage?.startsWith?.("/img/") ? cleanText(s.ogImage, 200) : cleanUrl(s.ogImage) || DEFAULT_SEO.ogImage,
      canonical: cleanUrl(s.canonical) || DEFAULT_SEO.canonical,
      googleVerification: cleanText(s.googleVerification, 120).replace(/[^A-Za-z0-9_\-]/g, ""),
      bingVerification: cleanText(s.bingVerification, 120).replace(/[^A-Za-z0-9_\-]/g, ""),
      semrushUrl: /^https:\/\/(www\.)?semrush\.com\//i.test(String(s.semrushUrl ?? "").trim()) ? String(s.semrushUrl).trim().slice(0, 500) : "",
      extraMeta: String(s.extraMeta ?? "").split("\n").map((l) => l.trim()).filter((l) => /^[A-Za-z0-9_.:\-]{1,60}=[^<>"]{1,200}$/.test(l)).slice(0, 10).join("\n"),
      gaMeasurementId: ga,
      robotsIndex: s.robotsIndex !== false,
    });
  }
  if (b.heroCarousel !== undefined) {
    const slides = sanitizeHeroSlides(b.heroCarousel);
    if (!slides) return bad("Carousel must contain 1–8 valid slides and at least one enabled slide.");
    await setSetting("hero_carousel", slides);
  }
  if (b.solarServicePage !== undefined) {
    const page = sanitizeSolarServicePage(b.solarServicePage);
    if (!page) return bad("Solar service page content is invalid. Check the SEO fields, image URL, lists and FAQs.");
    await setSetting("service_page_solar_energy_industrial", page);
  }
  if (b.social) {
    const out: Record<string, string> = {};
    for (const k of Object.keys(DEFAULT_SOCIAL)) out[k] = cleanUrl(b.social[k]);
    await setSetting("social", out);
  }
  if (b.sitePhotos && typeof b.sitePhotos === "object") {
    const allowed = ["hero", "ropeAccess", "inspection", "coatings", "metMast", "training", "windEnergy", "clientTriconti", "clientAtimonan", "clientPhilsurv"];
    const current = b.sitePhotos as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const key of allowed) {
      const value = String(current[key] ?? "").trim();
      if (!value) { out[key] = ""; continue; }
      if (/^\/api\/img\/[A-Za-z0-9_-]{1,40}$/.test(value) || /^https:\/\/[^\s"<>]{1,450}$/i.test(value)) out[key] = value;
      else return bad("Invalid image URL for " + key + ".");
    }
    await setSetting("site_photos", out);
  }
  if (Array.isArray(b.hiddenClients)) {
    const allowedClients = ["clientTriconti", "clientAtimonan", "clientPhilsurv"];
    await setSetting("hidden_clients", allowedClients.filter((k) => b.hiddenClients.includes(k)));
  }
  if (b.extraClients !== undefined) {
    const list = cleanExtraClients(b.extraClients);
    if (!list) return bad("Each client needs a name, and photos must be an uploaded image or HTTPS URL.");
    await setSetting("extra_clients", list);
  }
  if (b.geoAeo && typeof b.geoAeo === "object") {
    const g = b.geoAeo as Record<string, unknown>;
    const rawFaqs = Array.isArray(g.faqItems) ? g.faqItems.slice(0, 12) : DEFAULT_GEO_AEO.faqItems;
    const faqItems = rawFaqs.map((item) => {
      const faq = (item ?? {}) as Record<string, unknown>;
      return { question: cleanText(faq.question, 180), answer: cleanText(faq.answer, 700) };
    }).filter((faq) => faq.question && faq.answer);
    await setSetting("geo_aeo", {
      enabled: g.enabled !== false,
      aiSummary: cleanText(g.aiSummary, 1200) || DEFAULT_GEO_AEO.aiSummary,
      serviceAreas: cleanText(g.serviceAreas, 1000),
      expertise: cleanText(g.expertise, 1600),
      entityAliases: cleanText(g.entityAliases, 500),
      faqItems,
    });
  }
  if (b.business) {
    const out: Record<string, string> = {};
    for (const k of Object.keys(DEFAULT_BUSINESS)) out[k] = cleanText(b.business[k], 200);
    out.logo = /^(https:\/\/[^\s"<>]+|\/[A-Za-z0-9_\-./]+)$/.test(String(b.business.logo ?? "").trim()) ? String(b.business.logo).trim().slice(0, 500) : DEFAULT_BUSINESS.logo;
    await setSetting("business", out);
  }
  return ok();
}
