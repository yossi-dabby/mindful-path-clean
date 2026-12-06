# Public Experience & Introduction — phase 4A: public tour
Date: 2026-12-06
Base: PR65, 12613227c8df9bffd984289487ca0d4fdf0dad52.

## Scope
Add /tour to the existing info.mindful-path.me public experience, plus a screenshot teaser on the home page and navigation links. Keep the approved design, existing commercial/legal content, app authentication, native routes and privacy boundaries unchanged. No live payments, account writes, domain migration or Google Search Console changes.

## Screenshot provenance
Eight JPEGs, 390 x 844, captured from the actual compiled app at the base commit: Home, Journal, MoodTracker and MyPath, in Hebrew and English. The repeatable script scripts/capture-public-tour.mjs uses a new isolated browser context, fictional identity and records, mocked API responses, and blocks outbound requests. No live user account, session or user data was used. English screenshots are explicitly identified as such in the other five localized tours. Captions and alt text are localized in all seven locales. The four screens were visually inspected; they show representative synthetic states, not all device or account conditions. The images are served from exact public paths, not from a private file store.

## Four interactive examples
- Thought journal: open the event, automatic interpretation and balanced alternative in a fictional scenario.
- Mood trend: compare fixed seven-day and fourteen-day fictional series, with chart and accessible value tables. The last seven values of the longer series match the shorter series.
- Gentle attention exercise: optional, self-paced steps without timed breathing, breath holds, target or result scoring.
- Seven-day path: explore the existing seven themes, without starting/completing an account activity.

Native HTML details/summary provide interaction and keyboard support without JavaScript, external trackers, collection of personal answers, storage writes or AI calls. Examples do not claim diagnostic or treatment results. Website infrastructure may process ordinary technical request metadata.

## SEO and tests
The new localized tour extends the sitemap to 77 unique canonical URLs; reciprocal hreflang remains. The information-host robots allowlist exposes only the explicit new page and eight synthetic image assets. The app and legacy hosts do not open the tour as an indexable page. Existing restricted forms, app APIs and private records remain protected.

Verification: 76 focused tests passed; 11,933/11,933 full regression tests across 411 files passed; ESLint and production build passed. The public-introduction browser matrix passed 84 page/locale/viewport combinations (3 pages x 7 locales x 4 widths); all 15 disclosures exercised in each tour combination (28 combinations), including period switching, image decoding, keyboard use, preserved storage and no external/non-read network requests. Chromium responsive emulation, not native mobile hardware or full accessibility certification. Fixed two preliminary test expectation mismatches; all final assertions passed.

## Remaining phase 4B
Publish a separate knowledge center increment only after original articles have been researched, drafted, sourced and reviewed for responsible wellness claims. Do not present the tour as completion of the knowledge center. Full editorial/localization review, manual accessibility, advanced SEO/performance and domain migration remain later phases. This PR requires CI and actual public verification after merge and publish.
