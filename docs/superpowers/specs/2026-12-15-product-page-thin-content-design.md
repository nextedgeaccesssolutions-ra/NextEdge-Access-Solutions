# Product Detail Page Thin-Content Improvement

## Intent
Improve the 33 product detail URLs reported by the SEO audit by making the shared server-rendered product template useful when optional catalogue description fields are blank. Help buyers understand what is confirmed, what needs verification, and how to request the right item.

## Goals
- Retain existing product-specific description, features, specifications link, price, brand, category and item code.
- Add server-rendered overview and buying guidance derived only from available catalogue fields.
- Distinguish catalogue-confirmed information from details buyers must confirm with NEAS.
- Add clear order, compatibility and product-selection guidance without inventing performance ratings, certifications, standards, material, fitment or safety claims.
- Add a regression test that protects the shared product-page content contract.

## Non-goals
- Do not edit 33 individual product records or fabricate missing manufacturer data.
- Do not add repetitive keyword-stuffed copy solely to reach a word-count target.
- Do not noindex products, change canonical behavior, alter product pricing, or change checkout.
- Do not deploy or merge this change as part of this pull request.

## Constraints
- Shared route: `web/app/store/p/[id]/page.tsx`.
- Product source fields confirmed in the current model: name, category, code, brand, description, features, specs_url, price, image.
- Keep the page server-rendered and preserve current product JSON-LD and metadata behavior.
- Only state fields that exist in the product record; missing specifications must be explicitly marked as not provided in the catalogue and subject to confirmation.
- Cloudflare is the intended production platform. No Vercel deployment.

## Approaches
1. Add one generic paragraph to every product page. Rejected because it creates repetitive boilerplate and weak product relevance.
2. Expand the shared template with field-aware overview, confirmed catalogue details, verification checklist and ordering guidance. Selected because it scales to every product while remaining honest about missing data.
3. Rewrite individual catalogue records. Deferred because verified manufacturer source data is not currently available for all affected products and it would require a separate catalogue-content project.

## Design
The page will render a product overview based on the product's name/category/brand/code, a concise confirmed-details section from populated fields, and a buyer checklist covering intended use, compatibility, required specifications and documentation. If technical data is absent, the page will say that it is not provided in the current catalogue and should be confirmed with NEAS before purchase or use. Existing description, features and specs URL remain visible and authoritative. Order guidance will explain how to proceed through the existing online-store purchase flow and that stock is confirmed after payment, matching current page wording.

## Acceptance criteria
- All added copy is generated on the server.
- Product-specific fields are escaped/rendered through React normally, not injected as HTML.
- No unsupported technical claims or guessed product properties.
- Existing price, buy link, ShareBar, metadata, JSON-LD and redirect behavior remain intact.
- Automated tests assert the content helper/template includes the key sections and safely handles blank optional fields.
- Pull request is opened against main; no merge or production deploy.
