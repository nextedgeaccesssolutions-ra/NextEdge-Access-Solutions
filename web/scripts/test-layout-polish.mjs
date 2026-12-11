import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../site/home.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/layout-polish.css", import.meta.url), "utf8");

test("layout polish stylesheet loads after every inline homepage style block", () => {
  const link = html.indexOf('<link rel="stylesheet" href="/layout-polish.css">');
  assert.ok(link > 0, "stylesheet link missing");
  assert.ok(link > html.lastIndexOf("</style>", html.indexOf("</head>")), "stylesheet must come after the last inline <style> in <head>");
  assert.ok(link < html.indexOf("</head>"), "stylesheet must be inside <head>");
});

test("phone quick-contact bar keeps the verified numbers and clean routes", () => {
  const bar = html.match(/<nav class="quick-contact"[\s\S]*?<\/nav>/)?.[0] ?? "";
  assert.match(bar, /href="tel:\+639914265886"/);
  assert.match(bar, /href="https:\/\/api\.whatsapp\.com\/send\?phone=639914265886"/);
  assert.match(bar, /href="\/contact"/);
  assert.doesNotMatch(bar, /href="#/);
});

test("quick-contact bar only shows on phones", () => {
  assert.match(css, /@media \(min-width: 769px\) \{ \.quick-contact \{ display: none !important; \} \}/);
});

test("emergency bar keeps both phone numbers in the markup", () => {
  const bar = html.match(/<div class="topbar">[\s\S]*?<\/div>/)?.[0] ?? "";
  assert.match(bar, /tel:\+639914265886/);
  assert.match(bar, /tel:\+639957708144/);
  assert.match(bar, /<span class="tb-label"> Emergency Line<\/span>/);
});
