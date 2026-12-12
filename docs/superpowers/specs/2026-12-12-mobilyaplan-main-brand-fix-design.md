# MobilyaPlan English Brand Fix

## Intent

Switching the marketing site from Turkish to English must translate descriptive copy only. The product name remains **MobilyaPlan** on every route and in every language.

## Scope

- Fix product-name copy, logo wordmarks, page title metadata, JSON-LD names, and English profile title.
- Cover the visible homepage, comparison section, footer, mobile header, blog portal, navbar, and profile surface.
- Add behavior-level tests for translations, SEO/JSON-LD, the logo, and the English app shell.
- Capture real before/after QA evidence for English desktop header/hero, comparison, footer, mobile, and Turkish regression.

## Non-Goals

- No domain migration. Technical `furnituredraw.com` product, staging, and authentication hostnames remain unchanged.
- No pricing, checkout, legal, trial-copy, or design changes.
- Do not stage the unrelated `.gitignore` change or generated `dist/` files.
- Do not deploy without explicit approval.

## Acceptance

- English copy and metadata contain `MobilyaPlan` and no capitalized `FurnitureDraw`/`Furnituredraw` alias.
- The English logo, navbar, footer, blog portal, profile, hero, and video heading use `MobilyaPlan`.
- Turkish copy remains MobilyaPlan and retains its existing wording.
- `npm test`, `npm run lint`, and `npm run build` pass.
- Static Turkish and English HTML contain no retired display alias.
- QA artifacts contain five before/after pairs and a reproducible README.
