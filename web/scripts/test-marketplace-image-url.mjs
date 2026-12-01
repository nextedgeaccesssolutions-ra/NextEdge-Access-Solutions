import assert from "node:assert/strict";
import test from "node:test";
import { isHttpsImageReference } from "../lib/marketplace-image.ts";

test("accepts absolute HTTPS image URLs", () => {
  assert.equal(isHttpsImageReference("https://cdn.example.com/products/ppe.jpg"), true);
});

test("accepts root-relative image paths resolved on the HTTPS NEAS origin", () => {
  assert.equal(isHttpsImageReference("/images/products/ppe.jpg"), true);
});

test("rejects insecure HTTP image URLs", () => {
  assert.equal(isHttpsImageReference("http://cdn.example.com/products/ppe.jpg"), false);
});

test("rejects protocol-relative and non-HTTPS schemes", () => {
  assert.equal(isHttpsImageReference("//cdn.example.com/ppe.jpg"), false);
  assert.equal(isHttpsImageReference("javascript:alert(1)"), false);
  assert.equal(isHttpsImageReference("data:image/png;base64,AAAA"), false);
});

test("rejects blank and non-string image references", () => {
  assert.equal(isHttpsImageReference("  "), false);
  assert.equal(isHttpsImageReference(null), false);
  assert.equal(isHttpsImageReference(42), false);
});
