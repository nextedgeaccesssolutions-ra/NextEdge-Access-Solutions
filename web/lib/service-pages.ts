/**
 * Content for the standalone service landing pages at /services/<id>.
 *
 * Every fact here comes from the NEAS company profile (services, credentials,
 * projects, partners, testimonials). Do not add prices, figures, clients or
 * certifications that the profile does not state: these pages are indexed by
 * search engines and quoted by AI search, so an invented claim spreads.
 *
 * The ids match SERVICE_META in lib/services.ts, so homepage share links
 * (/?service=<id>) and these pages describe the same service catalogue.
 */
import { SERVICE_META } from "./services";
import { normalizeLegacySolarServiceMetadata } from "./service-page-seo-normalization";

export type ServicePage = {
  id: string;
  image?: string;
  /** Page <title> and H1: leads with the search phrase buyers use. */
  title: string;
  h1: string;
  /** ~150 characters, shown in Google results. */
  metaDescription: string;
  eyebrow: string;
  intro: string;
  /** What NEAS does under this service, from the company profile. */
  scope: string[];
  /** Who typically buys it. */
  industries: string[];
  /** Project experience relevant to this service. */
  experience: string[];
  testimonial?: { quote: string; author: string };
  /** Extra content sections shown under "What we do", each with its own H2. */
  sections?: { heading: string; paragraphs: string[]; points?: string[] }[];
  /** Courses described with schema.org Course markup (training page). */
  courses?: { name: string; description: string }[];
  faqs: { q: string; a: string }[];
  /** Pre-filled in the quote form's service field and the email subject. */
  enquiryLabel: string;
};

const CREDENTIALS =
  "NEAS holds IRATA certification (No. 2/2322), with ARAA and SRAA rope access certification and OPITO offshore certification. Individual technicians hold IRATA, OPITO BOSIET, first aid, COSH/BOSH and IOSH certificates.";

const PRICING_ANSWER =
  "Pricing depends on the scope, location, access method and duration of the work. Send the project details through the form on this page or call (+63) 991 426 5886, and the team will prepare a quotation.";

export const SERVICE_PAGES: ServicePage[] = [
  {
    id: "rope-access",
    title: "Rope Access & Facade Services Philippines | NEAS",
    h1: "Rope Access & Facade Services in the Philippines",
    metaDescription:
      "IRATA rope access for high-rise facade cleaning, inspection, resealing, AAMA leak testing, glass and ACP works, repainting and anchor systems.",
    eyebrow: "IRATA No. 2/2322 · Facade & building works at height",
    intro:
      "Rope access lets IRATA-certified technicians reach any part of a building facade without scaffolding, gondolas or cranes. Work starts faster, costs less to set up, and causes little disruption to the people using the building.",
    scope: [
      "Window cleaning and glass buffing",
      "Facade audit, inspection and cleaning",
      "Resealing, waterproofing and AAMA leak testing",
      "Glass, frame and ACP (aluminium composite panel) installation",
      "Repainting and protective painting",
      "Anchor bolt and lifeline installation",
      "Facade LED installation and window tinting",
      "Residential gutter, roof and window cleaning",
    ],
    industries: [
      "High-rise commercial buildings",
      "Condominiums and residential towers",
      "Hotels and malls",
      "Curtainwall and facade contractors",
    ],
    experience: [
      "Burj Khalifa, Dubai",
      "King Abdullah Financial District (KAFD), Saudi Arabia",
      "Princess Noura University, Saudi Arabia",
      "Zigzag Tower, Qatar",
    ],
    sections: [
      {
        heading: "Rope access contractor for facade inspection and maintenance",
        paragraphs: [
          "NEAS provides rope access services for building owners, property managers, facade contractors and facilities teams that need technicians to reach elevated or restricted areas. Typical scopes include facade condition checks, window and glass cleaning, sealant replacement, waterproofing support, AAMA water-leak testing, repainting and selected facade repair works.",
          "Before mobilization, the work scope is reviewed against the building layout, access and anchor arrangements, site rules, weather exposure and the required exclusion zone. The proposed method, equipment and crew requirements are then aligned with the client and site team."
        ],
        points: [
          "High-rise facade inspection, cleaning and maintenance",
          "Sealant, waterproofing and AAMA leak-testing support",
          "Glass, aluminium frame and ACP-related works",
          "Roof, gutter and difficult-to-reach building maintenance"
        ]
      },
      {
        heading: "A practical alternative to scaffolding for selected work-at-height scopes",
        paragraphs: [
          "Rope access can reduce the time and space needed to reach a work area compared with installing extensive scaffolding or mobilising a gondola or crane. It is particularly useful for localized inspection, maintenance and repair where the structure and site conditions allow a rope access method.",
          "Rope access is not automatically the right solution for every task. NEAS reviews the work area, rescue arrangements, environmental conditions and project requirements before confirming whether the method is suitable."
        ]
      },
      {
        heading: "Serving commercial and industrial clients across the Philippines",
        paragraphs: [
          "NEAS is based in Marilao, Bulacan and can discuss facade and rope access requirements across Metro Manila, Luzon, Visayas and Mindanao, subject to project scope, mobilization and resource availability. For a quotation, provide the site location, building height, photographs, work description and preferred schedule."
        ]
      }
    ],
    testimonial: {
      quote:
        "We needed urgent facade repairs on a high-rise building, and NEAS responded quickly with a cost-effective rope access solution.",
      author: "Engr. Manuel Marfil",
    },
    faqs: [
      {
        q: "Is rope access cheaper than scaffolding or a gondola?",
        a: "For most facade work it is, because there is no scaffold to erect or gondola to install. Technicians rig from roof anchors and reach the work area directly, which shortens set-up time and keeps the ground floor clear.",
      },
      { q: "Are your rope access technicians certified?", a: CREDENTIALS },
      {
        q: "Can you work on an occupied building?",
        a: "Yes. Rope access needs only a small exclusion zone below the work area, so offices, shops and residents can carry on using the building while the work is done.",
      },
      { q: "How much does facade rope access work cost?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Rope Access & Facade Works",
  },
  {
    id: "wind-turbine",
    title: "Wind Turbine Blade Inspection & Repair Philippines | NEAS",
    h1: "Wind Turbine Blade Inspection, Repair & Maintenance in the Philippines",
    metaDescription:
      "Rope access wind turbine blade inspection, repair, cleaning, repainting, Gurney flap installation, lifelines and LiDAR support for Philippine wind projects.",
    eyebrow: "Onshore wind · Rope access blade services",
    intro:
      "NEAS reaches turbine blades and towers by rope access, so inspection and repair can go ahead without large cranes or blade removal. That means less downtime for the turbine and a lower cost per intervention.",
    scope: [
      "Blade inspection and blade repair",
      "Nacelle and blade cleaning",
      "Repainting",
      "G90 Gurney flap / Anakata installation",
      "Lifeline system installation",
      "Anchor bolt installation",
      "Lidar services",
    ],
    industries: [
      "Wind farm owners and operators",
      "Wind energy developers",
      "Turbine O&M contractors",
    ],
    experience: [
      "Wind turbine inspection, repair and maintenance in the Philippines",
      "Wind-sector client relationships with Triconti ECC Renewables and Atimonan Windkraft",
      "Partnership with ProfEC Ventus, a wind energy testing and calibration laboratory",
    ],
    faqs: [
      {
        q: "Do you need a crane to repair turbine blades?",
        a: "Not for most inspection and repair work. Technicians descend from the nacelle on ropes and work directly on the blade, which avoids mobilising a large crane.",
      },
      {
        q: "Are your technicians certified for work at height?",
        a: CREDENTIALS,
      },
      {
        q: "Do you install aerodynamic add-ons such as Gurney flaps?",
        a: "Yes. NEAS installs G90 Gurney flaps (Anakata) on turbine blades, as well as lifeline systems and anchor bolts.",
      },
      { q: "How is wind turbine work priced?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Wind Turbine Services",
  },
  {
    id: "metmast-telecom",
    title: "Met Mast & Telecom Tower Services Philippines | NEAS",
    h1: "Met Mast and Telecom Tower Services in the Philippines",
    metaDescription:
      "Met mast erection, LiDAR supply and installation, telecom tower civil works, antenna installation, commissioning and maintenance in the Philippines.",
    eyebrow: "Wind measurement & telecom infrastructure",
    intro:
      "From civil works to the last antenna, NEAS erects, equips and maintains met masts and telecom towers, and its rope access teams handle the work at height safely.",
    scope: [
      "Met mast civil works and tower erection",
      "Met mast apparatus supply",
      "Lidar supply and installation",
      "Telecom tower civil works and tower erection",
      "Antenna installation",
      "Commissioning and decommissioning",
      "Annual and quarterly tower maintenance",
      "Met mast and telecom consultancy",
    ],
    industries: [
      "Wind energy developers",
      "Geodetic and survey firms",
      "Telecom operators and tower companies",
    ],
    experience: [
      "Met mast tower erections in the Philippines",
      "Telecom tower installations in the Philippines",
      "Work with PhilSurv Geodetic (land surveying and LiDAR)",
    ],
    faqs: [
      {
        q: "Do you supply the met mast equipment as well as install it?",
        a: "Yes. NEAS covers civil works, apparatus supply, tower erection, and Lidar supply and installation.",
      },
      {
        q: "Can you maintain existing telecom towers?",
        a: "Yes. NEAS offers annual and quarterly maintenance, plus commissioning and decommissioning of telecom towers.",
      },
      { q: "Is your team certified to climb towers?", a: CREDENTIALS },
      { q: "How do I get a price for a tower project?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Met Mast & Telecom Tower Services",
  },
  {
    id: "ndt-inspection",
    title: "NDT & Industrial Inspection Philippines | NEAS",
    h1: "NDT and Industrial Inspection by Rope Access in the Philippines",
    metaDescription:
      "NDT and welding inspection, third-party and drone inspection, plus rope access for offshore, onshore, power plant and industrial assets in the Philippines.",
    eyebrow: "Offshore · Onshore · Industrial assets",
    intro:
      "Combining NDT expertise with rope access lets NEAS inspect hard-to-reach parts of plants, tanks, structures and offshore assets without the cost and delay of scaffolding.",
    scope: [
      "NDT via rope access, and ground NDT",
      "Welding and weld inspection",
      "Third-party inspection",
      "Drone inspection",
      "Torquing, cable pulling, and mechanical and electrical work",
      "Pipe repair",
      "Lifting operations and standby rescue",
    ],
    industries: [
      "Oil and gas, offshore and onshore",
      "Power plants",
      "Petrochemical and industrial plants",
      "Marine assets",
    ],
    experience: ["Offshore projects in Dubai and Qatar", "RasGas, Qatar"],
    faqs: [
      {
        q: "Why use rope access for NDT?",
        a: "It puts a certified inspector at the test point without scaffolding, which cuts set-up time and shutdown duration, especially on tall or offshore structures.",
      },
      { q: "What certifications does your team hold?", a: CREDENTIALS },
      {
        q: "Do you provide standby rescue?",
        a: "Yes. NEAS provides standby rescue cover alongside its industrial rope access and lifting operations.",
      },
      { q: "How is inspection work priced?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "NDT & Industrial Inspection",
  },
  {
    id: "coatings",
    title: "Industrial Blasting & Painting Philippines | NEAS",
    h1: "Industrial Blasting, Painting & Protective Coatings in the Philippines",
    metaDescription:
      "Rope-access blasting, surface preparation, protective coatings, industrial painting, waterproofing and concrete repair for facilities across the Philippines.",
    eyebrow: "Surface preparation · Protective coatings",
    intro:
      "NEAS prepares and coats structures that are hard to reach, from industrial plant and offshore platforms to building exteriors, using rope access instead of full scaffolding.",
    scope: [
      "Blasting and surface preparation",
      "Protective coating and industrial painting",
      "Building repainting",
      "Waterproofing",
      "Concrete repair",
    ],
    industries: [
      "Industrial plants",
      "Offshore platforms",
      "Commercial buildings",
    ],
    experience: [
      "Offshore projects in Dubai and Qatar",
      "International high-rise projects in the Middle East",
    ],
    faqs: [
      {
        q: "Can you paint or coat a structure without scaffolding?",
        a: "Yes. Rope access technicians reach the surface directly, which suits tall structures, tanks, towers and facades where scaffolding is slow or costly.",
      },
      {
        q: "Are your painters certified?",
        a: "Yes. Among the team's individual certifications are painter certifications, alongside IRATA rope access, OPITO offshore and industrial safety training.",
      },
      { q: "How is coating work priced?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Blasting, Painting & Coatings",
  },
  {
    id: "training",
    title: "IRATA & Working at Heights Training Philippines | NEAS",
    h1: "IRATA Rope Access and Working at Heights Training in the Philippines",
    metaDescription:
      "IRATA rope access training (Levels 1 to 3) and working at heights training in the Philippines, plus rope rescue and PPE inspection courses from NEAS.",
    eyebrow: "IRATA member training company · Work at height · Rope rescue",
    intro:
      "NEAS is an IRATA member training company based in Marilao, Bulacan. We run our own IRATA rope access courses and working at heights (WAH) training for crews who work on roofs, facades, towers and industrial sites. Courses are taught by working rope access technicians, and certified PPE is available from the NEAS store.",
    scope: [
      "IRATA rope access training, levels 1, 2 and 3",
      "Work at height (WAH) training",
      "Rope rescue training",
      "PPE inspection training",
      "Met mast tower and telecom tower training",
      "Rope access, met mast and telecom consultancy",
      "Certified PPE from Skylotec, Singing Rock, Cousin Trestec, SMC, Climbing Technology, FallProtec, Harken and KStrong",
    ],
    sections: [
      {
        heading: "Working at heights training",
        paragraphs: [
          "Working at heights training is for anyone whose job puts them at risk of a fall: construction and facade crews, maintenance staff, tower and telecom technicians, and the supervisors and safety officers who plan the work.",
          "The course covers how to plan work at height, choose and check the right equipment, and respond if something goes wrong. Contact the team with your headcount and site, and they will confirm the course content and schedule for your crew.",
        ],
        points: [
          "Spotting fall hazards and planning the work",
          "Choosing, inspecting and wearing harnesses and lanyards",
          "Anchor points, lifelines and fall arrest systems",
          "Working safely on ladders, roofs, platforms and edges",
          "Rescue planning if a worker falls",
        ],
      },
      {
        heading: "IRATA rope access training",
        paragraphs: [
          "As an IRATA member training company, NEAS runs its own IRATA rope access courses at Level 1, Level 2 and Level 3. Level 1 is the starting point for new technicians. Technicians move up to Level 2 and Level 3 once they have the experience and logged hours that IRATA requires.",
          "Each course ends with an assessment under the IRATA scheme. Ask the team for the next course dates and what to bring.",
        ],
      },
      {
        heading: "Rope rescue, PPE inspection and tower courses",
        paragraphs: [
          "NEAS also runs rope rescue training, PPE inspection training, and training for met mast tower and telecom tower work. Employers can combine courses for a crew, and the team can advise on height-safety consultancy for your site.",
        ],
      },
    ],
    courses: [
      {
        name: "IRATA Rope Access Training (Levels 1, 2 and 3)",
        description:
          "IRATA rope access courses at Level 1, Level 2 and Level 3, run by NEAS as an IRATA member training company in the Philippines.",
      },
      {
        name: "Working at Heights (WAH) Training",
        description:
          "Training for workers and supervisors who work at height: hazard spotting, planning, harnesses and lanyards, anchor points, fall arrest and rescue planning.",
      },
      {
        name: "Rope Rescue Training",
        description: "Rope rescue training for rope access and work-at-height teams.",
      },
      {
        name: "PPE Inspection Training",
        description:
          "Training on inspecting height-safety and rope access PPE such as harnesses, ropes, connectors and descenders.",
      },
    ],
    industries: [
      "Construction and facade contractors",
      "Wind, telecom and tower companies",
      "Industrial and offshore employers",
      "Individual technicians",
    ],
    experience: [
      "Partnership with IRMAP (Integrated Risk Management Association of the Philippines)",
      "Training accreditations in rope access, offshore and onshore safety, first aid and health and safety",
    ],
    testimonial: {
      quote:
        "The company consistently delivers excellent product and service quality, dependable delivery and collection.",
      author: "Jesus Torrelino",
    },
    faqs: [
      {
        q: "Do you run IRATA training in the Philippines?",
        a: "Yes. NEAS is an IRATA member training company and runs its own IRATA rope access courses at Levels 1, 2 and 3. Contact the team for the next course dates.",
      },
      {
        q: "What is working at heights training?",
        a: "Working at heights (WAH) training teaches workers how to plan tasks where they could fall, and how to choose, check and use fall protection equipment such as harnesses, lanyards, anchor points and lifelines.",
      },
      {
        q: "Who needs working at heights training?",
        a: "Anyone whose work puts them at risk of a fall, such as roofers, facade and window crews, maintenance staff, tower technicians, and the supervisors who plan that work. Ask the team which course fits your crew.",
      },
      {
        q: "Which rope access levels do you train?",
        a: "NEAS offers IRATA rope access training at levels 1, 2 and 3, as well as work at height, rope rescue and PPE inspection courses.",
      },
      {
        q: "Can you train our whole team on site?",
        a: "Contact the team with your headcount, location and the course you need, and they will confirm the options.",
      },
      {
        q: "Do you sell the PPE as well?",
        a: "Yes. Certified height-safety and rope access PPE is available in the NEAS online store, with harnesses, helmets, ropes, descenders, ascenders, connectors, lanyards and more.",
      },
      {
        q: "How much does training cost?",
        a: "Course fees depend on the course, level and group size. Send your details through the form on this page and the team will reply with the schedule and fees.",
      },
    ],
    enquiryLabel: "Training, Consultancy & PPE",
  },
  {
    id: "renewable-energy",
    image: SERVICE_META["wind-turbine"].image,
    title: "Renewable Energy Project Support Philippines | NEAS",
    h1: "Renewable Energy Project Support in the Philippines",
    metaDescription:
      "Wind turbine access, blade inspection and repair, met mast erection and LiDAR installation support for renewable energy projects across the Philippines.",
    eyebrow: "Renewable energy · Wind measurement · Field services",
    intro:
      "NEAS supports renewable energy projects through specialist wind turbine, met mast and Lidar services. Our teams provide field support for wind measurement infrastructure and work at height across the project lifecycle.",
    scope: [
      "Wind turbine blade inspection and repair",
      "Blade and nacelle cleaning and repainting",
      "Gurney flap installation",
      "Met mast civil works and tower erection",
      "Met mast apparatus supply",
      "Lidar supply and installation",
      "Lifeline and anchor bolt installation",
    ],
    industries: [
      "Wind energy developers",
      "Wind farm owners and operators",
      "Renewable energy project contractors",
      "Wind measurement and survey teams",
    ],
    experience: [
      "Wind-sector relationships with Triconti ECC Renewables and Atimonan Windkraft",
      "Partnership with ProfEC Ventus, a wind energy testing and calibration laboratory",
      "Met mast tower erection and Lidar installation services in the Philippines",
    ],
    faqs: [
      {
        q: "What renewable energy services does NEAS provide?",
        a: "NEAS provides wind turbine blade inspection and repair, blade cleaning and repainting, Gurney flap installation, met mast erection, and Lidar supply and installation.",
      },
      {
        q: "Can NEAS support wind measurement campaigns?",
        a: "NEAS provides met mast civil works, tower erection, apparatus supply, and Lidar supply and installation. Share your project location and measurement requirements for a scope review.",
      },
      {
        q: "Does NEAS provide wind turbine blade maintenance?",
        a: "Yes. The listed scope includes blade inspection and repair, cleaning, repainting, and Gurney flap installation.",
      },
      { q: "How can I request a project quotation?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Renewable Energy Project Services",
  },
  {
    id: "offshore-onshore",
    image: SERVICE_META["ndt-inspection"].image,
    title: "Offshore & Onshore Rope Access Services Philippines | NEAS",
    h1: "Offshore and Onshore Rope Access & Industrial Services",
    metaDescription:
      "Rope access, NDT, welding inspection, protective coatings, maintenance, lifting and standby rescue support for offshore, onshore and industrial facilities.",
    eyebrow: "Offshore · Onshore · Power and industrial assets",
    intro:
      "NEAS combines specialist rope access with industrial inspection, maintenance and protective coating capabilities for hard-to-reach assets. Services can be scoped for offshore and onshore facilities, power plants and industrial sites.",
    scope: [
      "Rope access for inspection and maintenance",
      "Non-destructive testing and welding inspection",
      "Third-party and drone inspection",
      "Blasting, surface preparation and protective coatings",
      "Industrial painting, waterproofing and concrete repair",
      "Mechanical and electrical support, cable pulling and torquing",
      "Lifting operations and standby rescue",
    ],
    industries: [
      "Oil and gas facilities",
      "Offshore platforms and marine assets",
      "Power plants",
      "Petrochemical and industrial facilities",
    ],
    experience: [
      "Offshore project experience in Dubai and Qatar, as stated in the company profile",
      "RasGas, Qatar, listed in the company experience profile",
      "International high-rise and industrial project exposure in the Middle East",
    ],
    faqs: [
      {
        q: "What offshore and onshore services does NEAS offer?",
        a: "The service scope includes rope access, NDT and welding inspection, third-party and drone inspection, protective coatings, industrial painting, mechanical and electrical support, lifting operations and standby rescue.",
      },
      {
        q: "Can NEAS support hard-to-reach inspection points?",
        a: "Yes. NEAS combines rope access with inspection capabilities to reach difficult areas on industrial and marine assets. The final method is confirmed after reviewing the asset, hazards and work scope.",
      },
      {
        q: "Does NEAS provide protective coating services?",
        a: "Yes. The listed scope includes blasting, surface preparation, protective coatings, industrial painting, waterproofing and concrete repair.",
      },
      { q: "How do I request a quotation?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Offshore & Onshore Industrial Services",
  },
  {
    id: "solar-energy-industrial",
    image: "/img/hero-power.webp",
    title: "Solar Energy Project Support Philippines | NEAS",
    h1: "Solar Energy & Industrial Services in the Philippines",
    metaDescription: "Specialist access, solar site inspection and cleaning support, structural assessment and industrial maintenance for Philippine solar EPC and O&M projects.",
    eyebrow: "Solar PV · Renewable Energy · Industrial Support",
    intro: "NEAS provides specialist access and industrial field support for solar energy and power infrastructure projects. We work with project owners, EPC contractors and operations teams to scope practical support for site access, inspection, maintenance and industrial work packages.",
    scope: [
      "Solar PV project and site support",
      "Solar farm and rooftop PV inspection assistance",
      "Solar module and structure cleaning support",
      "Access planning and rope access for difficult-to-reach areas",
      "Structural inspection and condition assessment",
      "Industrial NDT and inspection support",
      "Surface preparation, protective coatings and maintenance",
      "Power infrastructure and electrical project support, subject to applicable licensing and approvals",
    ],
    industries: [
      "Utility-scale solar farms",
      "Commercial and industrial rooftop solar projects",
      "Solar EPC and O&M contractors",
      "Power plants and energy infrastructure operators",
      "Industrial facilities and maintenance contractors",
    ],
    experience: [
      "NEAS provides specialist rope access, inspection, maintenance and renewable-energy field support capabilities",
      "Project scope, workforce requirements and applicable technical approvals are confirmed before mobilization",
    ],
    faqs: [
      {
        q: "What solar energy services does NEAS provide?",
        a: "NEAS can scope solar project support, site access, inspection assistance, cleaning support, structural inspection and industrial maintenance work packages based on the project's requirements.",
      },
      {
        q: "Can NEAS support solar farm maintenance?",
        a: "NEAS can discuss inspection, cleaning support and industrial maintenance requirements with solar asset owners and O&M contractors. The exact scope is confirmed after reviewing the site, access conditions and work method.",
      },
      {
        q: "Does NEAS provide industrial rope access?",
        a: "Yes. NEAS provides rope access services for difficult-to-reach structures and industrial assets, subject to a site-specific access and safety assessment.",
      },
      {
        q: "Can NEAS support renewable energy contractors?",
        a: "NEAS can coordinate specialist access and industrial field support for renewable energy project owners, EPC contractors and O&M teams.",
      },
      {
        q: "Does NEAS undertake electrical installation and commissioning?",
        a: "Electrical work is subject to applicable Philippine licensing, competent personnel, project approvals and the agreed scope. Share your requirements so NEAS can confirm the appropriate delivery arrangement.",
      },
      { q: "How can clients request a project quotation?", a: PRICING_ANSWER },
    ],
    enquiryLabel: "Solar Energy & Industrial Services",
  },
];

/** Normalize known legacy solar metadata against the current source-controlled defaults. */
export function normalizeLegacyServicePageMetadata(page: ServicePage): ServicePage {
  if (page.id !== "solar-energy-industrial") return page;
  const defaults = SERVICE_PAGES.find(item => item.id === page.id);
  return defaults ? normalizeLegacySolarServiceMetadata(page, defaults) : page;
}

export function getServicePage(id: string): ServicePage | null {
  return SERVICE_PAGES.find(p => p.id === id) ?? null;
}
