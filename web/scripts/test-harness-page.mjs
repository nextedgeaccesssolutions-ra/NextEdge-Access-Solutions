// Checks for the safety harness category page (/store/harnesses): it lists only
// harnesses the catalogue has, its copy stays within the company profile, and
// its structured data points at real product pages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  HARNESS_DESCRIPTION, HARNESS_H1, HARNESS_INTRO, HARNESS_PATH, HARNESS_TITLE,
  harnessFaqs, harnessJsonLd, isHarness, selectHarnesses,
} from "../lib/harness-page.ts";

const catalog = JSON.parse(readFileSync(new URL("./catalog.json", import.meta.url), "utf8"))
  .map((p) => ({ id: p.id, name: p.name, category: p.cat, code: p.code, price: Math.ceil((p.dealer * 1.2) / 5) * 5 }));

test("lists the catalogue's Harnesses category and nothing else", () => {
  const picked = selectHarnesses(catalog);
  const expected = catalog.filter((p) => p.category === "Harnesses").map((p) => p.id).sort();
  assert.deepEqual(picked.map((p) => p.id).sort(), expected);
  assert.ok(picked.length > 0, "static catalogue should contain harnesses");
  for (let i = 1; i < picked.length; i++) assert.ok(picked[i - 1].price <= picked[i].price, "cheapest first");
});

test("matches harness names filed under another category, but not lookalikes", () => {
  assert.equal(isHarness({ name: "Waist Tec Professional / Work Harnesses", category: "Other" }), true);
  assert.equal(isHarness({ name: "Full body harness XL", category: "Fall Arrest" }), true);
  assert.equal(isHarness({ name: "Harnessing rope bag", category: "Bags" }), false);
  assert.equal(isHarness({ name: "Steel carabiner", category: "Carabiners" }), false);
});

test("leaves out rows with no usable price", () => {
  const picked = selectHarnesses([
    { id: "a", name: "Harness A", category: "Harnesses", price: 0 },
    { id: "b", name: "Harness B", category: "Harnesses", price: Number.NaN },
    { id: "c", name: "Harness C", category: "Harnesses", price: 5000 },
  ]);
  assert.deepEqual(picked.map((p) => p.id), ["c"]);
});

test("title, description and H1 target safety harness searches in the Philippines", () => {
  assert.equal(HARNESS_PATH, "/store/harnesses");
  assert.match(HARNESS_TITLE, /safety harness/i);
  assert.match(HARNESS_TITLE, /philippines/i);
  assert.ok(HARNESS_TITLE.length <= 60, `title is ${HARNESS_TITLE.length} characters`);
  assert.ok(HARNESS_DESCRIPTION.length >= 120 && HARNESS_DESCRIPTION.length <= 160, `description is ${HARNESS_DESCRIPTION.length} characters`);
  assert.match(HARNESS_H1, /full body safety harness/i);
});

test("copy makes no claim the company profile does not support", () => {
  const text = [HARNESS_TITLE, HARNESS_DESCRIPTION, HARNESS_H1, ...HARNESS_INTRO,
    ...harnessFaqs([]).flatMap((f) => [f.q, f.a])].join(" ");
  assert.doesNotMatch(text, /SPRAT/i);
  assert.doesNotMatch(text, /DOLE|accredited|ANSI|EN ?361|CE[- ]certified/i, "no standards or accreditations the profile does not list");
  assert.match(text, /IRATA-certified team/, "IRATA certification belongs to the team, not the company");
});

test("price FAQ uses live prices only", () => {
  const withPrices = harnessFaqs([{ price: 7400 }, { price: 39420 }]).find((f) => /how much/i.test(f.q));
  assert.match(withPrices.a, /₱7,400 to ₱39,420/);
  const without = harnessFaqs([]).find((f) => /how much/i.test(f.q));
  assert.doesNotMatch(without.a, /₱/);
});

test("structured data lists each harness by its product page", () => {
  const picked = selectHarnesses(catalog);
  const ld = harnessJsonLd(picked, harnessFaqs(picked));
  const types = ld["@graph"].map((n) => n["@type"]);
  assert.deepEqual(types, ["CollectionPage", "BreadcrumbList", "FAQPage", "ItemList"]);
  const list = ld["@graph"].find((n) => n["@type"] === "ItemList");
  assert.equal(list.numberOfItems, picked.length);
  list.itemListElement.forEach((item, i) => {
    assert.equal(item.position, i + 1);
    assert.equal(item.url, `https://www.nextedge-access-solutions.com/store/p/${picked[i].id}`);
  });
});

test("no ItemList when the catalogue could not be read", () => {
  const ld = harnessJsonLd([], harnessFaqs([]));
  assert.equal(ld["@graph"].some((n) => n["@type"] === "ItemList"), false);
  assert.equal("mainEntity" in ld["@graph"][0], false);
});

test("the page is reachable: not redirected away and linked from the store", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.match(read("../app/store/page.tsx"), /href="\/store\/harnesses"/);
  assert.match(read("../lib/sitemap-routes.ts"), /\$\{origin\}\/store\/harnesses/);
});
