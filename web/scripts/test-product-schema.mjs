import assert from "node:assert/strict";
import { test } from "node:test";
import { productJsonLd } from "../lib/product-schema.ts";

const base = { id: "abc", name: "Test Harness", code: "2D639SJ", category: "Harnesses", price: 1234, image: "https://www.nextedge-access-solutions.com/img/x.jpg" };

test("sends brand as a schema.org Brand and the item code as mpn", () => {
  const ld = JSON.parse(JSON.stringify(productJsonLd({ ...base, brand: "  Singing Rock " })));
  assert.deepEqual(ld.brand, { "@type": "Brand", name: "Singing Rock" });
  assert.equal(ld.mpn, "2D639SJ");
  assert.equal(ld.sku, "2D639SJ");
  assert.equal(ld.offers.url, "https://www.nextedge-access-solutions.com/store/p/abc");
});

test("leaves out brand and mpn instead of sending blanks", () => {
  for (const brand of [undefined, null, "", "   "]) {
    const ld = JSON.parse(JSON.stringify(productJsonLd({ ...base, code: " ", brand })));
    assert.equal("brand" in ld, false);
    assert.equal("mpn" in ld, false);
    assert.equal("sku" in ld, false);
  }
});
test("includes the actual product description and technical features", () => {
  const ld = JSON.parse(JSON.stringify(productJsonLd({
    ...base,
    description: "Mechanical rope ascender with integrated pulley.",
    features: "For compatible rope systems.\nFollow manufacturer instructions.",
  })));
  assert.equal(
    ld.description,
    "Mechanical rope ascender with integrated pulley.\n\nFor compatible rope systems.\nFollow manufacturer instructions.",
  );
});

test("omits description when the product has no description or features", () => {
  const ld = JSON.parse(JSON.stringify(productJsonLd(base)));
  assert.equal("description" in ld, false);
});
