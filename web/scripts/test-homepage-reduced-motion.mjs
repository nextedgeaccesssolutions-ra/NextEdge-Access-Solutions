import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../site/home.html", import.meta.url), "utf8");
const start = html.indexOf("var slides=[].slice.call(document.querySelectorAll('.hero-slide'))");
const end = html.indexOf("</script>", start);
const slideshow = start >= 0 && end > start ? html.slice(start, end) : "";

test("hero slideshow keeps the static high-rise fallback for reduced-motion visitors", () => {
  assert.ok(start >= 0, "homepage hero slideshow script should exist");
  assert.match(slideshow, /var reduced=window\.matchMedia && window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches;/);
  const schedule = slideshow.indexOf("function schedule(delay)");
  const reducedGuard = slideshow.indexOf("if(reduced)return;", schedule);
  assert.ok(schedule >= 0, "slideshow scheduler should exist");
  assert.ok(reducedGuard > schedule, "reduced-motion visitors must not receive automatic slide timers");
  assert.match(slideshow, /setActive\(0\);[\s\S]*?schedule\(5000\);/);
  assert.match(slideshow, /names=\['High-Rise Facades'\]/);
});

test("manual carousel controls remain available when automatic motion is disabled", () => {
  assert.match(slideshow, /previous\.addEventListener\('click'/);
  assert.match(slideshow, /nextButton\.addEventListener\('click'/);
  assert.match(slideshow, /button\.addEventListener\('click'/);
});

test("normal-motion visitors retain the six-slide sequence and five/six-second timing", () => {
  assert.equal((html.match(/class="hero-slide"/g) || []).length, 6);
  assert.match(slideshow, /schedule\(5000\)/);
  assert.match(slideshow, /schedule\(6000\)/);
  assert.match(slideshow, /setTimeout\(function\(\)\{setActive\(state\+1\);schedule\(6000\);\},delay\)/);
});
