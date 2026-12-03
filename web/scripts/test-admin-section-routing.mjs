import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAdminSection } from "../lib/admin-section.ts";

test("direct admin URLs select the requested section before hydration", () => {
  assert.equal(parseAdminSection("website"), "website");
  assert.equal(parseAdminSection("analytics"), "analytics");
  assert.equal(parseAdminSection("solar"), "solar");
});

test("invalid, missing and array-valued section parameters safely default to orders", () => {
  assert.equal(parseAdminSection(undefined), "orders");
  assert.equal(parseAdminSection("unknown"), "orders");
  assert.equal(parseAdminSection(["website"]), "orders");
});
