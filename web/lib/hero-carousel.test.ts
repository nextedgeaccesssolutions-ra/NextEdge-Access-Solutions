import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DEFAULT_HERO_SLIDES, renderHeroSlidesMarkup, replaceHeroSlidesWrapper, sanitizeHeroSlides } from "./hero-carousel";

const staticHome = readFileSync(fileURLToPath(new URL("../site/home.html", import.meta.url)), "utf8");

describe("replaceHeroSlidesWrapper", () => {
  it("replaces the static slides in the shipped homepage markup", () => {
    const saved = sanitizeHeroSlides([
      { id: "saved-one", label: "Saved Label One", title: "Saved title one", description: "Saved description one.", image: "/img/hero-wind.webp", alt: "Saved alt one", ctaLabel: "Saved CTA", ctaUrl: "/contact", enabled: true },
      { id: "saved-two", label: "Saved Label Two", title: "Saved title two", description: "Saved description two.", image: "/img/hero-oilrig.webp", alt: "Saved alt two", ctaLabel: "Saved CTA two", ctaUrl: "/services", enabled: true },
    ]);
    expect(saved).not.toBeNull();

    const html = replaceHeroSlidesWrapper(staticHome, renderHeroSlidesMarkup(saved!));

    expect(html).toContain('data-label="Saved Label One"');
    expect(html).toContain('data-label="Saved Label Two"');
    expect(html).not.toContain('data-label="Wind Turbines"');
    expect(html).not.toContain('data-label="Power Plants"');
    // Controls and the fog overlay that follow the slides must survive the replacement.
    expect(html).toContain('<div class="hero-carousel-controls"');
    expect(html).toContain('<div class="neas-fog">');
  });

  it("replaces the slides with the built-in defaults when no custom carousel is saved", () => {
    const html = replaceHeroSlidesWrapper(staticHome, renderHeroSlidesMarkup(DEFAULT_HERO_SLIDES));
    expect(html.match(/class="hero-slide"/g)?.length).toBe(DEFAULT_HERO_SLIDES.length);
    expect(html).toContain('<div class="hero-carousel-controls"');
  });
});
