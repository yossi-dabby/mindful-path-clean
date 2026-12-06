# Public Experience & Introduction — phase 3
Date: 2026-12-06
Base: PR64, 425e3287e8e89d70a53937e458327be39c58a874.

## Owner decision and scope
The owner approved the phase 2 botanical design and requested deeper explanations and a more complete experience than the reference site's public introduction. The approved layout is retained: ivory/sage/deep teal palette, serif Latin headings, RTL Hebrew typography, two-column hero, framed illustrative phone, three-step strip, first four illustrated feature cards, dark seven-day path, trust panel and calm CTA.

This PR promotes the expanded design on the existing information host only. It is not a primary-domain migration. /features is a new public overview/detail document with ten anchored feature explanations. All seven locales are included in this increment, pending final editorial review in phase 5.

## Evidence and claims
- Feature inventory in server/introduction/copy.mjs maps each description to existing application pages. The seven themes match DAY_STRUCTURE in StarterPath.jsx. Access requires an account and existing age/access checks. Advanced analytics are explicitly marked as Premium entitlement views. Existing legal/commercial sources remain the authority for pricing, purchase availability, refund terms and limitations.
- No forms under review, staff features, medical diagnoses, clinical outcomes, fabricated reviews, store availability, live purchases or absolute privacy promises are advertised.
- All illustrated screens, journal examples, conversations and trend charts are synthetic. They are not actual authenticated screenshots, verified clinical results or working AI conversations.
- Existing botanical garden, leaves, landscape and app icon assets are reused from the previously approved garden design (docs/design/approved-garden-transfer.md). Simple line illustrations are original markup in this PR; no third-party content or external fonts are fetched.
- The comparison informed the structure and presentation, not copied wording. The public homepage has approximately 1,479 English / 1,150 Hebrew words in its main content including labels and commercial explanations. The feature page adds approximately 1,364 English / 1,010 Hebrew words. Word counts are not SEO performance claims.
- No scripts, forms, user-data collection fields, cookies, AI invocations or third-party requests are introduced on these public pages. Normal server infrastructure may still process request metadata.

## Technical design
The public-information server renders / and /features for the fixed info.mindful-path.me host. The previous About, contact, pricing, refund, legal and deletion documents remain intact. No change to auth, native routing, APIs, private storage, provider erasure, DNS, commercial configuration or app client routes. PR64 canonical and hreflang are reused; the sitemap expands from 63 to 70 URLs. Robots allowlist includes the new feature document and only the exact public botanical assets needed. The app shell remains noindex.

## Validation
- 67 focused public information, SEO, feature inventory, localization and privacy-boundary tests; all passed.
- Full Vitest regression: 11,924 tests across 411 files, all passed.
- Production build passed on isolated candidate. Browser audit on compiled static assets + actual public server handler: 56 document/viewport/locale cases (2 documents × 7 locales × 4 widths: 320/390/768/1440). No overflow of content or document, all eager brand/hero assets loaded, first homepage CTA within tested viewport, language menu stays within viewport, keyboard language selection works, home-to-feature anchor navigation works, RTL correct, no external requests or non-read requests. JavaScript disabled; reduced-motion emulated.
- Reviewed representative English and Hebrew desktop/mobile screenshots. The garden art and brand icon match the approved design direction. Corrected a decorative leaf that exceeded the card boundary at 320 px; added desktop sticky navigation and bounded mobile locale menu, then reran the browser matrix.
- Reproducible command after build: node scripts/audit-public-introduction.mjs. Dedicated CI workflow runs the same matrix and captures synthetic screenshots. Run all workflows before merge.

## Remaining phases
Phase 4: current app screenshots from explicitly synthetic fixtures, working non-persistent public demonstrations, original sourced educational articles. Phase 5: comprehensive FAQs, final native-language editorial review, full accessibility/manual screen-reader review and onboarding bridge. Phase 6: final share graphics, structured data, Lighthouse/CWV and complete SEO audit. Phase 7: controlled main-domain migration, real public verification, Search Console and launch. No live deployment or final accessibility/performance certification is claimed by this PR.
