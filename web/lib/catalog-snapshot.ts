import snapshot from "./catalog-snapshot.json";
import type { Product } from "./db";

/**
 * The store's last known catalogue, read from the "NEAS Website Catalog" tab that the
 * site writes back to the KH Trading Google Sheet (see lib/sheet-writeback.ts).
 * Used only when the product database can't be reached, so the store, product pages,
 * cart and sitemap keep their real products, prices and photos.
 *
 * Regenerate: export the sheet as .xlsx, then
 *   python3 scripts/catalog-snapshot-from-sheet.py <file.xlsx> lib/catalog-snapshot.json
 */
type Row = { id: string; code: string; name: string; category: string; price: number | null; image: string; description: string; features: string; specs_url: string };

export const catalogSnapshotDate: string = (snapshot as { lastSynced: string }).lastSynced;

export function catalogSnapshot(): Product[] {
  return (snapshot as { products: Row[] }).products
    .filter((p) => p.id && p.name && p.price != null && p.price > 0)
    .map((p) => ({
      id: p.id, category: p.category, code: p.code, name: p.name,
      name_sheet: p.name, code_sheet: p.code, category_sheet: p.category,
      name_override: null, code_override: null, category_override: null,
      // Dealer (cost) prices are left out on purpose: this file is in a public repository.
      dealer_price_sheet: null, dealer_override: null,
      dealer_price: 0, price_override: null, active: true,
      price: Math.ceil(Number(p.price)),
      image: p.image, description: p.description, features: p.features, specs_url: p.specs_url, brand: "",
    }));
}
