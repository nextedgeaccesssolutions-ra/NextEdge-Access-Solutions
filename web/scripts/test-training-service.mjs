import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const pages = readFileSync(new URL("../lib/service-pages.ts", import.meta.url), "utf8");
const template = readFileSync(new URL("../app/services/[slug]/page.tsx", import.meta.url), "utf8");
const start = pages.indexOf('id: "training"');
const block = pages.slice(start, pages.indexOf('enquiryLabel: "Training, Consultancy & PPE"', start));
const field = name => block.match(new RegExp(`${name}:\\s*"([^"]+)"`))?.[1] ?? "";

test("training page targets IRATA and working at heights searches", () => {
  assert.ok(start > 0, "training page must exist");
  const title = field("title");
  assert.match(title, /IRATA/);
  assert.match(title, /Working at Heights Training/);
  assert.ok(title.length <= 60, "title must stay within 60 characters");
  assert.match(field("h1"), /Working at Heights Training/);
  assert.match(field("metaDescription"), /working at heights training/i);
  assert.ok(field("metaDescription").length <= 165, "meta description must stay concise");
});

test("training page has a work-at-height section, courses and matching FAQs", () => {
  assert.match(block, /heading: "Working at heights training"/);
  assert.match(block, /heading: "IRATA rope access training"/);
  assert.match(block, /courses: \[/);
  assert.match(block, /name: "Working at Heights \(WAH\) Training"/);
  assert.match(block, /name: "IRATA Rope Access Training/);
  assert.match(block, /q: "What is working at heights training\?"/);
  assert.ok((block.match(/\bq: "/g) || []).length <= 10);
});

test("training copy states no prices or DOLE/TESDA accreditation", () => {
  assert.doesNotMatch(block, /₱|PHP\s?\d|\bP\d{3,}/, "no prices");
  assert.doesNotMatch(block, /DOLE|TESDA/, "no accreditation the company profile does not state");
});

test("service template renders extra sections and Course schema", () => {
  assert.match(template, /page\.sections\.map/);
  assert.match(template, /"@type": "Course"/);
});

test("site copy does not claim SPRAT training", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(pages, /SPRAT/, "service pages must not mention SPRAT");
  assert.doesNotMatch(layout, /SPRAT/, "site metadata must not mention SPRAT");
});
