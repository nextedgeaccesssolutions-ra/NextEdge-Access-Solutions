import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { buildProductPageContent } from "../lib/product-page-content.ts";
import { buildProductMetaDescription, buildProductMetaTitle } from "../lib/product-metadata.ts";

test("builds a product-specific overview and buying guidance from catalogue fields", () => {
  const content = buildProductPageContent({
    name: "Rope Access Harness X",
    category: "Harnesses",
    brand: "Example Maker",
    code: "NEAS-H01",
    description: "",
    features: "",
    specs_url: "",
  });

  assert.match(content.overview, /Rope Access Harness X/);
  assert.match(content.overview, /Harnesses/);
  assert.match(content.overview, /Example Maker/);
  assert.match(content.overview, /NEAS-H01/);
  assert.ok(content.buyerChecklist.length >= 3);
  assert.match(content.orderingGuidance, /stock.*confirmed after payment/i);
});

test("marks missing technical specifications clearly without inventing values", () => {
  const content = buildProductPageContent({
    name: "Work Positioning Belt",
    category: "Belts",
    brand: "",
    code: "",
    description: "",
    features: "",
    specs_url: "",
  });

  assert.match(content.specificationStatus, /not included in the current catalogue/i);
  assert.match(content.specificationStatus, /Ask NEAS to confirm/i);
  assert.doesNotMatch(content.specificationStatus, /\b\d+\s?(kN|kg|mm|cm)\b/i);
});

test("recognizes populated description, features and datasheet as confirmed catalogue content", () => {
  const content = buildProductPageContent({
    name: "Rope Device",
    category: "Rope Access",
    brand: "Maker",
    code: "RD-01",
    description: "Manufacturer description supplied in the catalogue.",
    features: "Feature supplied by catalogue.",
    specs_url: "https://example.com/datasheet.pdf",
  });

  assert.equal(content.hasDescription, true);
  assert.equal(content.hasFeatures, true);
  assert.equal(content.hasDatasheet, true);
  assert.match(content.specificationStatus, /catalogue lists technical features and links a datasheet/i);
});

test("handles blank optional catalogue fields without blank labels", () => {
  const content = buildProductPageContent({
    name: "Generic Product",
    category: "General",
    brand: "   ",
    code: "",
    description: "",
    features: "",
    specs_url: "",
  });

  assert.doesNotMatch(content.overview, /Brand:|Item code:/i);
  assert.ok(content.overview.length > 40);
});

test("shared product route renders the server-generated buyer content sections", () => {
  const page = readFileSync(new URL("../app/store/p/[id]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /buildProductPageContent/);
  assert.match(page, /Product overview/);
  assert.match(page, /Specifications and compatibility/);
  assert.match(page, /Before you order/);
  assert.match(page, /orderingGuidance/);
});

test("product metadata stays within search snippet length limits for long catalogue names", () => {
  const products = [
    { name: "LEGER -Alloy Brilock Gate HMS Carabiner (New)", category: "Carabiners" },
    { name: "TONDO ELECTRICBLUE/ANTHRACITE - Alloy Screw Gate HMS Carabiner (New)", category: "Carabiners" },
    { name: "Quick Roll Left Hand Ascender with Integrated Pulley", category: "Ascenders" },
    { name: "150cm – 19.0mm Red Webbing Loops", category: "Anchors & Slings" },
  ];

  for (const product of products) {
    const title = buildProductMetaTitle(product.name);
    const description = buildProductMetaDescription(product.name, product.category);
    assert.ok(title.length <= 60, `title too long (${title.length}): ${title}`);
    assert.ok(description.length <= 160, `description too long (${description.length}): ${description}`);
    assert.ok(title.endsWith(" | NEAS"));
    assert.ok(description.endsWith("…") || description.endsWith("order online from NEAS Philippines."));
  }
});
