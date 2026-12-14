/**
 * Safety harness category page (/store/harnesses).
 *
 * The page lists only harnesses the store actually has: it filters the live
 * catalogue (the same rows /store shows) and never adds products, prices or
 * specifications of its own. The copy below may only make claims the NEAS
 * company profile supports: the team is IRATA-certified (no SPRAT), and the
 * store's own ordering terms (bank transfer, stock confirmed after payment).
 */
export const HARNESS_ORIGIN = "https://www.nextedge-access-solutions.com";
export const HARNESS_PATH = "/store/harnesses";

export const HARNESS_TITLE = "Safety Harness Philippines | Full Body Harnesses | NEAS";
export const HARNESS_DESCRIPTION =
  "Full body safety harnesses for rope access and work at height, with PHP prices. Order from NEAS online and get delivery across the Philippines.";
export const HARNESS_H1 = "Full Body Safety Harnesses in the Philippines";

export const HARNESS_INTRO = [
  "NEAS stocks full body safety harnesses for rope access technicians and for anyone who works at height: construction, telecom and met mast towers, wind turbines, facade maintenance and industrial plants. Every harness on this page is a genuine product from our online store, listed with its item code and price in Philippine pesos.",
  "Our IRATA-certified team uses this kind of equipment on our own rope access work, so we can help you check that a harness suits the job, the rest of your system and the people who will wear it before you order.",
];

export type HarnessCandidate = {
  id: string;
  name: string;
  category: string;
  code?: string | null;
  price: number;
  image?: string | null;
  brand?: string | null;
};

/** A product belongs on the page when the store files it under Harnesses, or its name says harness. */
export function isHarness(p: Pick<HarnessCandidate, "name" | "category">): boolean {
  const category = String(p.category ?? "").trim().toLowerCase();
  if (category === "harnesses" || category === "harness") return true;
  return /\bharness(es)?\b/i.test(String(p.name ?? ""));
}

/** Harnesses from the catalogue, cheapest first, with priceless rows left out. */
export function selectHarnesses<T extends HarnessCandidate>(products: readonly T[]): T[] {
  return products
    .filter((p) => isHarness(p) && Number.isFinite(p.price) && p.price > 0)
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
}

export const peso = (n: number) => "₱" + Math.round(n).toLocaleString("en-PH");

export const productPath = (id: string) => `/store/p/${encodeURIComponent(id)}`;

export type HarnessFaq = { q: string; a: string };

/** FAQ shown on the page and sent as FAQPage data. The price answer uses live prices only. */
export function harnessFaqs(harnesses: readonly Pick<HarnessCandidate, "price">[]): HarnessFaq[] {
  const prices = harnesses.map((h) => h.price).filter((n) => Number.isFinite(n) && n > 0);
  const priceAnswer = prices.length
    ? `The harnesses on this page currently range from ${peso(Math.min(...prices))} to ${peso(Math.max(...prices))}. Prices are in Philippine pesos and come straight from the NEAS online store. For several units or a full equipment package, message us for a quotation.`
    : "Prices are shown in Philippine pesos in the NEAS online store. For several units or a full equipment package, message us for a quotation.";
  return [
    {
      q: "What is a full body safety harness?",
      a: "A full body safety harness holds the wearer at the chest, waist and thighs, so the load of a fall or of hanging in the harness is spread across the body. It connects to a lanyard, rope or fall arrest device through the attachment points that its manufacturer marks for each use.",
    },
    {
      q: "Which harness do I need: rope access or fall arrest?",
      a: "It depends on the work. Rope access and work positioning need a harness made for sitting in the harness for long periods, with the attachment points the rope system calls for. Fall arrest needs attachment points rated for arresting a fall. Check the markings and manufacturer instructions of each harness, and ask us if you are unsure which suits your task.",
    },
    {
      q: "How much is a safety harness in the Philippines?",
      a: priceAnswer,
    },
    {
      q: "How do I order a harness from NEAS?",
      a: "Add the harness to your order in the NEAS online store and pay by bank transfer. We confirm stock and delivery once payment is received. You can also buy through our Shopee shop, or message us on WhatsApp for stock and bulk prices.",
    },
    {
      q: "How often should a safety harness be inspected?",
      a: "Check your harness before every use, and have it inspected in detail by a competent person at the intervals its manufacturer and your site rules set. Take a harness out of service after a fall or if you find damage, and follow the manufacturer's limits on its service life.",
    },
    {
      q: "Does NEAS offer training on using harnesses?",
      a: "Yes. NEAS runs working at heights and rope access training that covers choosing, inspecting and wearing harnesses and lanyards. See our training page for courses.",
    },
  ];
}

/** Structured data: the page as a CollectionPage whose ItemList points at each product page. */
export function harnessJsonLd(harnesses: readonly HarnessCandidate[], faqs: readonly HarnessFaq[]) {
  const url = HARNESS_ORIGIN + HARNESS_PATH;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "CollectionPage",
      "@id": url + "#page",
      url,
      name: HARNESS_H1,
      description: HARNESS_DESCRIPTION,
      isPartOf: { "@type": "WebSite", url: HARNESS_ORIGIN, name: "NextEdge Access Solutions (NEAS)" },
      ...(harnesses.length ? { mainEntity: { "@id": url + "#harnesses" } } : {}),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: HARNESS_ORIGIN + "/" },
        { "@type": "ListItem", position: 2, name: "Online Store", item: HARNESS_ORIGIN + "/store" },
        { "@type": "ListItem", position: 3, name: "Safety Harnesses", item: url },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  // Summary list (url + name only): each product page carries its own Product
  // and Offer data, which is where Google reads prices from.
  if (harnesses.length) {
    graph.push({
      "@type": "ItemList",
      "@id": url + "#harnesses",
      name: "Safety harnesses",
      numberOfItems: harnesses.length,
      itemListElement: harnesses.map((h, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: HARNESS_ORIGIN + productPath(h.id),
        name: h.name,
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
