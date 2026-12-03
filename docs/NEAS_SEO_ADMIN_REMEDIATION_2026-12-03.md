# NEAS Website Admin & SEO Remediation — 3 December 2026

## Production project verified

- Vercel project: `next-edge-access-solutions`
- Production hostname: `www.nextedge-access-solutions.com`
- Repository: `nextedgeaccesssolutions-ra/NextEdge-Access-Solutions`
- Production source branch: `main`
- Work was performed in a clean Git worktree based on the fetched production branch. The user's existing AI Workforce working tree and uncommitted changes were not modified.

## Live audit findings

The public site and the production sitemap were checked before editing:

- Homepage, nine service detail pages, `/sitemap.xml` and `/robots.txt` respond successfully.
- The sitemap already contains all nine service pages and the Marilao location page. No duplicate service URLs were created.
- The homepage title was `NEAS - IRATA Rope Access & Height Safety, Philippines`, with a broad legacy description.
- The homepage H1 was `Height is not a limit. It is our expertise.`, which did not clearly state the primary service and target market.
- Service-page metadata was inconsistent: some titles were too long, several H1s omitted the Philippines, and the training description implied specific IRATA/SPRAT course levels without clarifying course approval.
- `/collections/all` returned 404. It is a legacy Shopify all-products URL with an appropriate current replacement at `/store`.
- `/blogs/news` returned 404 and has no verified replacement; it is intentionally not redirected to an unrelated page.
- `/admin?s=website` redirects unauthenticated requests to `/admin/login`, as expected. Vercel reported no runtime errors for the admin/settings routes during the previous seven days.

## Remediation implemented

### Homepage SEO and legacy settings

- Updated the default title to `Rope Access & Industrial Services Philippines | NEAS`.
- Updated the default description and target keyword set.
- Added an exact-value legacy settings normalizer. It upgrades only the two known previous default titles and the two known previous default descriptions. Custom administrator-authored SEO text remains unchanged.
- Updated the homepage H1 and fallback description to clearly state rope access, industrial services and Philippines coverage.
- Added a legacy hero-slide normalizer. It updates the exact old default title and known old descriptions while preserving custom slide text, images, labels and CTAs.

This is a read-time compatibility migration: the live homepage and the Website SEO admin form receive the upgraded values without directly editing the production database. Saving from the admin panel will persist the normalized values.

### Service landing pages

Updated the nine existing service pages with distinct titles, H1s and concise descriptions:

1. Rope access and facade
2. Wind turbine blade inspection and repair
3. Met mast and telecom towers
4. NDT and industrial inspection
5. Industrial blasting and painting
6. Rope access and work-at-height training
7. Renewable energy project support
8. Offshore and onshore rope access
9. Solar energy project support

The solar service manager also normalizes only the exact known legacy solar title, H1 and description. Custom solar metadata is preserved.

### Legacy URL recovery

Added a permanent Next.js redirect:

`/collections/all` → `/store`

The legacy news URL remains unchanged until a real resources destination exists.

### Admin direct-link repair

- The admin route now parses the `s` query parameter server-side.
- `/admin?s=website` renders the Website section as the initial state, rather than briefly rendering Orders and switching after hydration.
- Invalid or missing section values safely default to Orders.
- Sidebar navigation preserves other query parameters and the URL hash.
- Authentication and role checks remain unchanged.

### Homepage carousel accessibility and controls

- Added previous/next controls and slide dots with accessible labels.
- Added keyboard-operable buttons and active-dot state.
- Kept the existing five-second initial rotation and six-second slide cadence.
- Respects `prefers-reduced-motion`: automatic rotation stops, but manual controls remain available.
- Rendered slide backgrounds with accessible image labels and `aria-hidden` state.
- Corrected the carousel title/description synchronization so the default hero copy is restored when the high-rise background state is active.
- Repaired outdated carousel tests so they validate the current background-image implementation rather than a removed `<img>` implementation.

## Verification

Passed locally on the clean production-branch worktree:

- SEO contract test
- SEO normalization tests
- Admin section routing tests
- Hero carousel tests
- Homepage renderer tests
- Homepage carousel controls tests
- Solar service tests
- Service-page validation tests
- Organization schema tests
- Clean public route contract
- Package-lock synchronization check
- Next.js production build using Turbopack
- TypeScript validation
- Static page generation: 35/35

No production database write, credential change, or admin-authentication bypass was performed.

## Release status

The implementation is isolated in branch `fix/neas-website-seo-admin-20261203` in:

`C:\Users\nexte\NEAS-Website-SEO-Admin-20261203`

Next release gates:
1. Push the branch and let Vercel build a Preview deployment.
2. Verify the Preview homepage metadata, service pages, carousel controls and legacy redirect.
3. Create/complete the pull request and merge to `main` only after Preview checks pass.
4. Verify the resulting production deployment and recheck the live sitemap, robots, canonicals, metadata and redirect.

No production deployment has been triggered yet.
