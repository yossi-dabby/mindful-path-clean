# Public Experience & Introduction — phase 5A: complete knowledge translations
Date: 2026-12-06
Base: PR67 merge 7648590b05a29c171c87a8ba15234d267baeb8bc.

## Scope
Complete the remaining forty full-article translations of the eight existing educational articles into Spanish, French, German, Italian and Portuguese. Preserve the English source and the existing Hebrew text. Translations retain the original seven content fields, five sections in sequence, fictional example, takeaway, educational limits and original source identifiers. No new therapeutic efficacy claim or medical advice. English-language background sources remain linked in their original language.

All seven locales now have full articles, localized titles, descriptions, reading-time estimates, contents, examples, source labels and the same-article language switch. Library, related articles and homepage links lead to the selected language, without the former English/Hebrew-only notices or reading-language detour. Unknown locales continue to normalize to English; unknown knowledge slugs return 404 noindex. The site remains anonymous, script-free, with no input, AI request, external tracking or local data collection. Existing commercial, legal, privacy, authentication, billing, app/native and DNS behavior remains unchanged.

## SEO and maintenance
Eight articles × seven languages = 56 full article variants. Sitemap expands from 100 to exactly 140 canonical URLs (20 public paths × seven locales). Reciprocal hreflang and language switches advertise real full translations only. Translation source-digests.json binds each English source revision to the translated set; tests fail if the source is revised without explicitly revisiting its translations. This detects source changes, not semantic quality, and does not replace editorial review.

## Editorial limitations
Translations authored with AI assistance and checked against the existing English articles. No independent human native-language or clinical review has taken place. Existing editorial disclosure and source limitations are preserved. Portuguese follows the existing European Portuguese usage. No change to source citations or original preparation date. The draft does not certify clinical accuracy or app efficacy. Operator/editorial review is required before release.

## Verification
- 87 focused tests passed, including full seven-language article coverage, source digest, numeric example, localized canonical/hreflang/sitemap and host/route boundaries.
- All 11,945 Vitest tests passed across 412 files.
- ESLint and production build passed.
- 336 browser combinations passed: 112 public home/features/tour/library cases and 224 article cases (eight articles × seven locales × four widths: 320, 390, 768, 1440). Verified exact localized headings and document language, one H1, no content overflow, seven-option language menus, same-article language switching, keyboard contents navigation, links to related feature and demo, no external requests or non-read requests, JavaScript disabled. Chromium responsive emulation, not native hardware, assistive technology certification or clinical validation.
- Existing CI runs both browser matrices and the focused suite. Merge only after CI success; verify the 63 library/article language URLs and sitemap publicly after deployment.

## Next
Phase 5B: comprehensive FAQ, accurate trust and privacy explanations, onboarding bridge to existing authentication and transparent pricing. Phase 5C: accessibility audit, actual screen-reader/human-language review and relevant authentication regression. Phases 6 and 7 remain unchanged. No production deployment or primary-domain migration in this increment.
