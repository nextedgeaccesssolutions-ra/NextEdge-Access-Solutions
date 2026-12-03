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
  assert.match(markup, /style="background-image:url/);
  assert.ok(markup.includes('data-bg="/img/hero-oilrig.webp"'));
});
