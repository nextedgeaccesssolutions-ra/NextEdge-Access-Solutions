import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const homepage = read("../site/home.html");
const homepageRenderer = read("../lib/homepage.ts");
const contactRoute = read("../app/contact/route.ts");
const sitemap = read("../lib/sitemap-routes.ts");
const aboutPage = read("../app/about/page.tsx");
const servicesDirectory = read("../app/services/page.tsx");
const storePage = read("../app/store/page.tsx");

const sectionPage = read("../lib/section-page.ts");
const legacyRedirects = read("../lib/legacy-redirects.mjs");

// Sections with their own page: the homepage links to the route and the
// legacy #fragment handler sends old links there.
const legacyRoutes = {
  about: "/about",
  services: "/services",
  store: "/store",
  contact: "/contact",
};

for (const [fragment, destination] of Object.entries(legacyRoutes)) {
  assert.ok(homepage.includes('href="' + destination + '"'), "homepage is missing " + destination);
  assert.ok(homepageRenderer.includes(fragment + ':"' + destination + '"'), "legacy redirect map is missing #" + fragment);
  assert.ok(!homepage.includes('href="#' + fragment + '"'), "legacy href remains for #" + fragment);
}

// /home and /partners duplicated the homepage, so they redirect to "/" and the
// homepage links to "/" and "/#partners" instead.
assert.ok(homepage.includes('href="/"'), "homepage logo must link to /");
assert.ok(homepage.includes('href="/#partners"'), "homepage must link to the partners section on /");
for (const route of ["/home", "/partners"]) {
  assert.ok(!homepage.includes('href="' + route + '"'), "homepage still links to redirected " + route);
  assert.ok(legacyRedirects.includes('["' + route + '", "/"]'), route + " must redirect to the homepage");
}
for (const fragment of ["hero", "partners"]) {
  assert.ok(!homepageRenderer.includes(fragment + ':"/'), "#" + fragment + " must stay on the homepage, not redirect to a removed route");
}

assert.ok(contactRoute.includes("status: 301"), "/contact must permanently redirect to the homepage contact section");
assert.ok(contactRoute.includes('new URL("/#contact", request.url)'), "/contact must preserve the contact-section destination");
assert.ok(!sectionPage.includes('contact: "/contact"'), "/contact must not declare a duplicate self-canonical page");
assert.ok(!routeHandler.includes("about: {"), "dedicated About page must not use the generic section route");
assert.ok(!routeHandler.includes("services: {"), "legacy dynamic section route must not shadow the services directory");
assert.ok(aboutPage.includes('canonical: "/about"'), "About page must declare its own canonical URL");
assert.ok(aboutPage.includes('"@type": "AboutPage"'), "About page must provide AboutPage structured data");
assert.ok(aboutPage.includes("Our core values"), "About page must include the NEAS core values");
assert.ok(aboutPage.includes("Our industries & capabilities"), "About page must describe NEAS capabilities");
assert.ok(servicesDirectory.includes('canonical: "/services"'), "services directory must declare its own canonical URL");
assert.ok(servicesDirectory.includes("SERVICE_PAGES"), "services directory must use the maintained service catalog");

for (const route of ["/", "/about", "/services", "/store", "/our-clients", "/privacy-policy"]) {
  assert.ok(sitemap.includes("${origin}" + route), "sitemap route helper is missing " + route);
}
assert.ok(!sitemap.includes("${origin}/contact"), "redirected /contact must not be in the sitemap");
for (const obsolete of ["/partners", "/home"]) {
  assert.ok(!sitemap.includes("`${origin}" + obsolete + "`"), "obsolete route remains in sitemap: " + obsolete);
}

assert.ok(storePage.includes('canonical: "https://www.nextedge-access-solutions.com/store"'), "store canonical URL must remain /store");
assert.ok(homepageRenderer.includes("window.location.search"), "legacy redirects must preserve query strings");
assert.ok(homepageRenderer.includes("window.history.replaceState"), "legacy redirects must replace history to avoid back-button loops");
assert.ok(!homepage.includes("showStore()"), "legacy homepage store overlay handler must be removed");
assert.ok(!homepage.includes("location.hash==='#store'"), "legacy store hash-open handler must be removed");

console.log("Clean public route contract passed.");
