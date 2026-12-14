// Regression checks for the OpenSEO site audit of 11 Dec 2026: titles and meta
// descriptions within search-result limits, no skipped heading levels on the
// static homepage document, and the thin cookie settings page kept out of the index.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");

const TITLE_MAX = 60;
const DESCRIPTION_MIN = 70;
const DESCRIPTION_MAX = 160;

const layout = read("../app/layout.tsx");
const template = layout.match(/template:\s*"([^"]+)"/)?.[1];
assert.ok(template?.includes("%s"), "layout must declare a title template");

/** First top-level `title` and `description` in a page's metadata export. */
function pageMetadata(path) {
  const source = read(path);
  const block = source.slice(source.indexOf("metadata"));
  const absolute = block.match(/title:\s*\{\s*absolute:\s*"([^"]+)"/)?.[1];
  const plain = block.match(/title:\s*"([^"]+)"/)?.[1];
  const description = block.match(/description:\s*"([^"]+)"/)?.[1];
  assert.ok(absolute || plain, `${path} must declare a title`);
  assert.ok(description, `${path} must declare a description`);
  return { title: absolute ?? template.replace("%s", plain), description };
}

const PAGES = [
  "../app/about/page.tsx",
  "../app/services/page.tsx",
  "../app/store/page.tsx",
  "../app/locations/marilao-bulacan/page.tsx",
  "../app/cookie-policy/page.tsx",
  "../app/cookie-preferences/page.tsx",
  "../app/privacy-policy/page.tsx",
  "../app/returns-policy/page.tsx",
  "../app/our-clients/page.tsx",
];

for (const path of PAGES) {
  test(`${path} title and description fit search results`, () => {
    const { title, description } = pageMetadata(path);
    assert.ok(title.length <= TITLE_MAX, `title is ${title.length} characters: ${title}`);
    assert.ok(description.length >= DESCRIPTION_MIN, `description is ${description.length} characters: ${description}`);
    assert.ok(description.length <= DESCRIPTION_MAX, `description is ${description.length} characters: ${description}`);
  });
}

test("homepage headings descend one level at a time", () => {
  const { HOME_HTML } = { HOME_HTML: JSON.parse(read("../lib/site-html.generated.ts").match(/export const HOME_HTML = (".*");\n/)[1]) };
  // Only the server-rendered markup counts; script templates build modal content later,
  // so headings that sit inside a <script> block are skipped.
  const lower = HOME_HTML.toLowerCase();
  const scriptRanges = [];
  for (let start = lower.indexOf("<script"); start !== -1; start = lower.indexOf("<script", start + 1)) {
    const end = lower.indexOf("</script", start);
    scriptRanges.push([start, end === -1 ? lower.length : end]);
  }
  const inScript = (index) => scriptRanges.some(([start, end]) => index > start && index < end);
  let previous = 0;
  for (const match of HOME_HTML.matchAll(/<h([1-6])\b/gi)) {
    if (inScript(match.index)) continue;
    const level = Number(match[1]);
    assert.ok(level <= previous + 1, `h${level} follows h${previous} near: ${HOME_HTML.slice(match.index, match.index + 80)}`);
    previous = level;
  }
});

test("cookie preferences page is noindex, follow", () => {
  const source = read("../app/cookie-preferences/page.tsx");
  assert.match(source, /robots:\s*\{\s*index:\s*false,\s*follow:\s*true\s*\}/);
});

// Site audit, 11 Dec 2026 (live check): images without alt text. Every public
// image needs a description that crawlers and screen readers can use.
test("public pages and the homepage document give every image alt text", () => {
  const sources = {
    "components/Header.tsx": read("../components/Header.tsx"),
    "app/store/StorePromoBanner.tsx": read("../app/store/StorePromoBanner.tsx"),
    "app/about/page.tsx": read("../app/about/page.tsx"),
    "site/home.html": read("../site/home.html"),
  };
  for (const [path, source] of Object.entries(sources)) {
    assert.doesNotMatch(source, /alt=""/, `${path} has an image with empty alt text`);
  }
  const about = sources["app/about/page.tsx"];
  const block = about.slice(about.indexOf("const capabilities"), about.indexOf("];", about.indexOf("const capabilities")));
  const images = block.match(/image:/g)?.length ?? 0;
  const alts = block.match(/alt: "[^"]+"/g)?.length ?? 0;
  assert.ok(images > 0 && images === alts, `about capabilities: ${images} images, ${alts} alt texts`);
});
