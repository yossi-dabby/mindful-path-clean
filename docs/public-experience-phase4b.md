# Public Experience & Introduction — phase 4B: knowledge center
Date: 2026-12-06
Base: PR66, 08995dc80f0e2947b98b304d53abe2984caee773.

## Scope
Implement a public editorial knowledge center, eight original educational articles in English and Hebrew, and localized library navigation and article summaries in all seven locales. Preserve the approved botanical design, existing feature descriptions, public tour, commercial/legal content, app/native routing, authentication, account deletion and billing. No domain changes or Search Console submission.

## Editorial content and sources
Eight subjects: CBT basics; thoughts, feelings and actions; automatic thoughts; thought journal; mood tracking; mindful breathing; AI-assisted reflection; seven-day starter path. Each article contains a lead, five substantive sections, fictional everyday example, takeaway, relevant product-feature/demo links, and background sources. English article body counts 530–573 words, Hebrew 385–443, estimated reading time 4/3 minutes at 170 words per minute. Sources checked: NHS CBT, Every Mind Matters, NHS stress guidance, NIH/NCCIH mindfulness and relaxation fact sheets, WHO stress guide and WHO AI ethics/health guidance. Links are direct HTTPS and do not embed third-party content or scripts. No copied worksheets or adapted source publications. Article copy is original explanatory material; the sources support background concepts, not Mindful Path-specific efficacy or endorsement. All examples fictional. The preparation date is recorded, not an invented publication or clinical review date.

Educational text prepared with AI assistance for Mindful Path. No independent clinician review or human language review has occurred. This is explicitly disclosed on the library and each article. No fabricated named author, research team, credentials, therapeutic claims, outcome promises or clinical diagnoses. The operator is responsible for approval before publication and should arrange appropriate editorial/clinical review. All content makes clear the app is self-help, not professional treatment; references to the seven-day sequence match the existing StarterPath source. Advanced analytics require existing entitlements; no live AI, account creation, payment or data collection on these pages. 

## Locales and SEO
Library and summaries localized into en/he/es/fr/de/it/pt. Only full English and Hebrew article versions are available in this increment; explicit reading-language links are provided from other language libraries. Article language selector lists only actual available languages. Unsupported full-article locales redirect to English, and unknown article slugs on the info host return 404 noindex. No invented translated pages or alternates. Sitemap grows from 77 to exactly 100 URLs (7 library + 16 full article URLs). Canonicals and reciprocal hreflang match real language availability. New routes are indexable only on the information host; legacy and app domains retain private-shell behavior. All prior SEO, CSP, no-store and public/private boundaries preserved. Sharing uses the existing brand icon; final artwork and structured data remain phase 6.

## Presentation
Premium editorial card layout, four topic groups, featured introductory article, original geometric line illustrations, table of contents with anchor navigation, practical example, takeaway, source list, related content, and links to the existing public feature guide and tour. No external assets, scripts, trackers, visitor input, AI calls or storage writes. Navigation labels shortened across seven languages after detecting a first-CTA fold issue at French 320 px; the final matrix passed. 

## Verification
- 86 focused information, SEO, introduction and knowledge tests passed.
- Full regression: 11,944 tests across 412 files, all passed. Existing optional git-inspection warnings in the isolated archive did not fail tests; CI runs in a real checkout.
- ESLint and final production build passed.
- Browser audit: 112 page/locale/viewport combinations (home, features, tour and knowledge library × seven locales × four widths) and 64 article/locale/viewport combinations (eight articles × two locales × four widths), all 176 passed. Includes no horizontal overflow, one H1, RTL, language menus, links, keyboard contents navigation, verified local screenshots, all previous tour disclosures, no outbound requests or non-read requests, JavaScript disabled. Representative English/Hebrew desktop/mobile screenshots visually reviewed. No real mobile hardware, screen reader, field performance or clinical validation claimed.

## Remaining
Owner review and successful CI before merge/publish; public verification after publish. Phase 5 must finish five additional full-article translations, final native-language editorial review, FAQs, manual accessibility and onboarding bridge. Phase 6 final social graphics, structured data, performance and advanced SEO; phase 7 domain migration, Search Console and acceptance. This PR does not complete the entire launch.
