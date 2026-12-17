import { describe, expect, it } from "vitest";
import { catalogSnapshot, catalogSnapshotDate } from "./catalog-snapshot";

describe("catalogue snapshot", () => {
  const products = catalogSnapshot();

  it("has the store's products with unique ids and real prices", () => {
    expect(products.length).toBeGreaterThan(100);
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
    for (const p of products) {
      expect(p.name.length).toBeGreaterThan(0);
      expect(p.price).toBeGreaterThan(0);
      expect(p.active).toBe(true);
      expect(p.code).not.toMatch(/\.0$/);
    }
  });

  it("only uses secure photo links", () => {
    const withPhotos = products.filter((p) => p.image);
    expect(withPhotos.length).toBeGreaterThan(100);
    for (const p of withPhotos) expect(p.image.startsWith("https://")).toBe(true);
  });

  it("keeps the ids the live store used, so old product links still open", () => {
    const ids = new Set(products.map((p) => p.id));
    for (const id of ["p001", "p004", "s7f2970d2bc", "p060"]) expect(ids.has(id)).toBe(true);
  });

  it("records when it was taken", () => {
    expect(Number.isNaN(Date.parse(catalogSnapshotDate))).toBe(false);
  });
});
