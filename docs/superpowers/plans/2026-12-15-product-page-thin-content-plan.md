# Plan: Product Detail Page Thin-Content Improvement

## Global constraints
- Work only on branch `fix/product-page-thin-content`.
- Preserve existing metadata, JSON-LD, price, buy flow, ShareBar, image and redirect behavior.
- Never infer technical properties, certifications, ratings, standards or compatibility.
- Keep Cloudflare as deployment target; do not deploy during this task.
- Spec: `docs/superpowers/specs/2026-12-15-product-page-thin-content-design.md`.

## Task 1 — Add test-first content model
**Files:** `web/lib/product-page-content.ts`, `web/scripts/test-product-page-content.mjs`, `web/package.json`.

1. Inspect existing TypeScript test patterns and product model shape.
2. Write a failing Node test for a pure helper that accepts only the known product fields and returns content sections for overview, confirmed catalogue details, specification status, buyer checks and order guidance.
3. Ensure blank description/features/specs_url are handled explicitly; brand/code are optional; all generated copy remains based on supplied values.
4. Implement the helper with exported typed interfaces and pure functions.
5. Add `test:product-page-content` to package scripts and include the test in `test:seo-contract`.
**Expected:** The test fails before helper implementation and passes after; no runtime/database dependency.

## Task 2 — Integrate content into shared server-rendered page
**File:** `web/app/store/p/[id]/page.tsx`.

1. Import and call the helper using product record fields.
2. Render an overview and buying guidance section in semantic headings/lists.
3. Render confirmed catalogue details only for populated fields.
4. Render a clear “specifications to confirm” notice when the catalogue has no detailed features or linked datasheet; do not invent values.
5. Keep existing product description, technical features and specs link intact and avoid duplicating their contents in new sections.
**Expected:** Existing fields and purchase controls remain; empty optional fields still produce useful, transparent buyer guidance.

## Task 3 — Verify
1. Run `npm run test:product-page-content`.
2. Run `npm run test:product-schema`.
3. Run `npm run test:seo-contract`.
4. Run `npx tsc --noEmit` and the production build if dependencies/environment permit.
5. Inspect the final diff and ensure no production configuration, secrets, deployment settings or unrelated files changed.
**Expected:** All available checks pass. Record any environment-blocked check explicitly; do not claim it passed.

## Completion
Open a pull request from `fix/product-page-thin-content` to `main`. Do not merge or deploy. Report exact files, tests and any remaining limitations.
