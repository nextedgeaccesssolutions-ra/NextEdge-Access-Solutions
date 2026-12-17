import { describe, expect, it } from "vitest";
import { fallbackPhoto, photoManifestKey, photoManifestNameKey } from "./photo-manifest";

describe("photo manifest keys", () => {
  it("normalises case and spacing", () => {
    expect(photoManifestKey("  Work Shell  Helmet #5 ", "6X945")).toBe("6x945|work shell helmet #5");
    expect(photoManifestNameKey("Work Shell  Helmet")).toBe("work shell helmet");
  });
  it("returns an empty string when no photo is known", () => {
    expect(fallbackPhoto("No Such Product", "X1")).toBe("");
  });
});
