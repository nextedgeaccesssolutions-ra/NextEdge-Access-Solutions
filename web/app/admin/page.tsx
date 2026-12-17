import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { listProducts, getMarkup } from "@/lib/db";
import { storeSql as sql } from "@/lib/store-db";
import AdminClient from "./AdminClient";
import SettingsPanel from "./SettingsPanel";
import HeroCarouselManager from "./HeroCarouselManager";
import SolarServiceManager from "./SolarServiceManager";
import SheetSync from "./SheetSync";
import SheetWriteback from "./SheetWriteback";
import ShopeePanel from "./ShopeePanel";
import MarketplacePanel from "./MarketplacePanel";
import GoogleAnalytics from "./GoogleAnalytics";
import AdminShell from "./AdminShell";
import {
  getSetting,
  getSettingList,
  getCategoryMarkup,
  DEFAULT_SEO,
  DEFAULT_SOCIAL,
  DEFAULT_BUSINESS,
  DEFAULT_GEO_AEO,
  type GeoAeo,
  type Seo,
  type Social,
  type Business,
  type ExtraClient,
} from "@/lib/settings";
import { getWebsiteCatalogSyncStatus } from "@/lib/sheet-writeback";
import { getHeroSlides, type HeroCarouselSlide } from "@/lib/hero-carousel";
import { getManagedServicePage } from "@/lib/managed-service-pages";
import { parseAdminSection } from "@/lib/admin-section";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Admin Panel — NEAS",
  robots: { index: false, follow: false },
};

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { s } = await searchParams;
  const initialSection = parseAdminSection(s);
  const user = await getUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "admin")
    return (
      <div className="wrap" style={{ padding: 50 }}>
        <h1>Admins only</h1>
        <p className="muted">
          Your account doesn't have admin access.{" "}
          <a href="/admin/login">Log in with an admin account</a>.
        </p>
      </div>
    );
  const [
    products, markup, orders, items, customers, catMarkup, seo, social, business,
    sitePhotos, heroSlidesStored, solarServicePage, sheetCfg, sheetWritebackStatus, extraClients, hiddenClients, geoAeo,
  ] = await Promise.all([
    listProducts(true),
    getMarkup(),
    sql`select o.*, u.email, u.name as customer_name from orders o join users u on u.id = o.user_id order by o.created_at desc limit 500`,
    sql`select order_id, name, code, quantity, unit_price from order_items`,
    sql`select u.id, u.name, u.email, u.phone, u.created_at, count(o.id)::int as orders from users u left join orders o on o.user_id = u.id where u.role = 'customer' group by u.id order by u.created_at desc`,
    getCategoryMarkup(),
    getSetting<Seo>("seo", DEFAULT_SEO),
    getSetting<Social>("social", DEFAULT_SOCIAL),
    getSetting<Business>("business", DEFAULT_BUSINESS),
    getSetting<Record<string, string>>("site_photos", {}),
    getSettingList<HeroCarouselSlide>("hero_carousel"),
    getManagedServicePage("solar-energy-industrial"),
    getSetting("sheet", {
      url: "https://docs.google.com/spreadsheets/d/1fl4TGP5Jl-yvVrN2hheb7DMzLVPVKbpfRQEPgC30Vik/edit?gid=1469242798#gid=1469242798",
      priceSource: "markup" as "markup" | "sheet",
      hideMissing: true,
      lastSync: "",
      lastResult: "",
    }),
    getWebsiteCatalogSyncStatus(),
    getSettingList<ExtraClient>("extra_clients"),
    getSettingList<string>("hidden_clients"),
    getSetting<GeoAeo>("geo_aeo", DEFAULT_GEO_AEO),
  ]);
  const awaiting = orders.filter(o => o.status === "awaiting_payment").length;
  const heroSlides = getHeroSlides(heroSlidesStored, sitePhotos.hero);
  const AC = (v: "orders" | "products" | "customers") => (
    <AdminClient
      view={v}
      markup={markup}
      categoryMarkup={catMarkup}
      products={products}
      orders={orders.map(o => ({
        id: o.id,
        reference: o.reference,
        status: o.status,
        total: Number(o.total),
        created_at: String(o.created_at),
        email: o.email,
        customer: o.customer_name,
        delivery: `${o.delivery_name} · ${o.delivery_phone} · ${o.delivery_address}`,
        notes: o.notes ?? "",
        items: items
          .filter(i => i.order_id === o.id)
          .map(i => ({
            name: i.name,
            code: i.code,
            quantity: i.quantity,
            unit_price: Number(i.unit_price),
          })),
      }))}
      customers={customers.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone ?? "",
        created_at: String(c.created_at),
        orders: c.orders,
      }))}
    />
  );
  return (
    <AdminShell
      adminName={user.name}
      initialSection={initialSection}
      counts={{ awaiting, customers: customers.length, products: products.length }}
      sections={{
        orders: AC("orders"),
        products: AC("products"),
        customers: AC("customers"),
        sheet: <>
          <SheetSync initial={sheetCfg} />
          <SheetWriteback initial={sheetWritebackStatus} />
        </>,
        shopee: <ShopeePanel />,
        marketplace: <MarketplacePanel />,
        website: (
          <SettingsPanel
            seo={seo}
            social={social}
            business={business}
            sitePhotos={sitePhotos}
            extraClients={extraClients}
            hiddenClients={hiddenClients}
            geoAeo={geoAeo}
          />
        ),
        analytics: <GoogleAnalytics />,
        hero: <HeroCarouselManager initial={heroSlides} />,
        solar: solarServicePage ? <SolarServiceManager initial={solarServicePage} /> : <p>Solar service page defaults are unavailable.</p>,
      }}
    />
  );
}
