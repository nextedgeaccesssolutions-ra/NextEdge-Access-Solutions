import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_HERO_SLIDES,
  renderHeroSlidesMarkup,
  replaceHeroSlidesWrapper,
} from "../lib/hero-carousel.ts";

test("homepage renderer replaces the complete slide wrapper and removes stale slides", () => {
  const html = '<section><div class="hero-bg"><div class="hero-slides"><div class="hero-slide">old one</div><div class="hero-slide">old two</div></div></div><div class="neas-fog"></div></section>';
  const markup = renderHeroSlidesMarkup(DEFAULT_HERO_SLIDES.slice(0, 2));
  const rendered = replaceHeroSlidesWrapper(html, markup);
  const wrapper = rendered.match(/<div class="hero-bg"><div class="hero-slides">([\s\S]*?)<\/div><\/div><div class="neas-fog">/);
  assert.ok(wrapper, "hero slides wrapper should remain immediately before the fog overlay");
  assert.equal((wrapper[1].match(/class="hero-slide"/g) || []).length, 2);
  assert.ok(!wrapper[1].includes("old one"));
  assert.ok(!wrapper[1].includes("old two"));
  assert.ok(rendered.includes('<div class="neas-fog">'));
});

test("managed hero backgrounds expose accessible names and defer later slide images", () => {
  const markup = renderHeroSlidesMarkup(DEFAULT_HERO_SLIDES.slice(0, 2));
  assert.match(markup, /role="img" aria-label="Wind turbines supported by specialist rope access services"/);
  assert.match(markup, /aria-hidden="false"/);
  assert.match(markup, /aria-hidden="true"/);
  assert.ok(!markup.includes("background-image"), "no slide image may load before the page's load event");
  assert.ok(markup.includes('data-bg="/img/hero-wind.webp" data-bg-mobile="/img/hero-wind-m.webp"'));
  assert.ok(markup.includes('data-bg="/img/hero-oilrig.webp" data-bg-mobile="/img/hero-oilrig-m.webp"'));
});

test("uploaded hero images have no phone-sized copy", () => {
  const markup = renderHeroSlidesMarkup([{ ...DEFAULT_HERO_SLIDES[0], image: "/api/img/abc123" }]);
  assert.ok(markup.includes('data-bg="/api/img/abc123"'));
  assert.ok(!markup.includes("data-bg-mobile"));
});
