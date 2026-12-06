# Public Experience & Introduction — phase 6A: advanced discovery and social sharing
Date: 2026-12-06
Base: PR70 merge c4e76cb4df19318a653eea25f35f5392b5fdb40f.

## Live baseline
PR70 merge and the four primary CI workflows were confirmed successful. Base44 was ready at the merge revision. All 154 public canonical URLs returned HTTP 200, correct language/direction, one H1, one canonical, eight alternates, unique localized navigation labels, skip link/main landmark, and no unexpected cookies, scripts or noindex response. Sitemap contained 154 unique branded URLs. All shared the existing square brand icon. Live search results alone did not establish Google index coverage; Search Console verification remains pending. A public-site check is not a certificate of accessibility or indexing.

## Improvements
- 20 original branded share compositions from the approved garden art, logo and topic illustrations: seven localized home cards, five language-neutral topical cards and eight language-neutral article covers. Core document titles/descriptions remain localized in metadata. JPEGs are 1200x630, 1,399,669 bytes in total, each below 97 KB. Original graphic source and regeneration script are included. No new external assets, photos of users or real records.
- OG and Twitter metadata now use appropriate wide images, type/dimensions, alternative text, locale and alternate locales. Article images also appear visibly in the article header with reserved dimensions. Public previews allow large image previews. Assets have an exact allowlist and missing share assets return 404, not the app shell.
- Concise search metadata describes the actual purpose of key public pages and articles in all seven languages. Existing visible text and legal/commercial wording remain unchanged. Baseline maximum title length 98, maximum description length 376; 25 titles above 75 characters and 40 descriptions above 180 (initial serialized inspection; confirmed with decoded DOM). Candidate maximum title 78, maximum description 173; one title above 75 and zero descriptions above 180. These are editorial targets, not Google truncation rules or ranking promises.
- Script-free Schema.org Microdata: WebSite and Organization/publisher on homepage; Article, real publisher, visible headline, description, article body, representative image and language on each article. BreadcrumbList points to the actual home and knowledge library. Registered name/email/logo drawn from the existing public business details. No invented author, reviewer, credentials, publication/modification date, star rating, medical authority, paid offer or FAQ rich-result eligibility. Preparation date is not represented as publication date. The existing editorial/clinical-review disclosure remains.
- All 154 canonical URLs remain; do not create low-value or nonexistent pages to reach an arbitrary URL count. No change to canonical host, DNS, app authentication, native links, private APIs or billing. The public CSP remains script-free. The asset changes do not bypass authorization.

## Source guidance consulted
Google Search Central:
https://developers.google.com/search/docs/appearance/structured-data/sd-policies
https://developers.google.com/search/docs/appearance/structured-data/article
https://developers.google.com/search/docs/appearance/structured-data/organization
https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
https://developers.google.com/search/docs/appearance/site-names
https://developers.google.com/search/docs/crawling-indexing/block-indexing
Microdata is supported; eligibility, indexing and rankings are not guaranteed. This increment uses one wide relevant image per article; additional image aspect ratios and Google's actual rich-result validation can be considered in the release audit. No false promise that a robots.txt crawl restriction alone prevents indexing.

## Final local checks
- 126 focused public tests passed. All 11,986 Vitest tests in 414 files passed (including focused tests). ESLint and production build passed. Isolated archive git-inspection warnings did not fail the suite.
- 392 responsive browser cases: 168 core-page cases and 224 article cases. The final article audit additionally decoded each actual 1200x630 cover and checked layout/metadata and breadcrumbs.
- 176 automated accessibility scans with no violations; 792 contrast nodes that axe could not classify separately measured, minimum 6.3945:1, none failed/unresolved.
- 154 keyboard, reflow, 200% simulated text and spacing cases passed; 5,474 visible controls and 5,383 internal link instances checked.
- 20 JPEGs verified for size, uniqueness, byte budgets, actual HTTP asset responses and missing-asset handling. Source and asset hashes must match committed blobs.
- CI checks new metadata, microdata, assets and the article browser audit. Merge only after successful CI. Verify public share images and all metadata after publish.

## Remaining phase 6B and release acceptance
Benchmark Lighthouse (document environment and variability), optimize image/CSS transfer and loading, verify real public performance after deployment, and prepare Search Console ownership/index inspection. Field Core Web Vitals require sufficient real user measurements; lab scores are not field metrics. Search Console access/submission, Google rich-results validation, manual accessibility/clinical/language review, live auth/device acceptance, store and payment readiness, and the controlled primary-domain migration remain open. No certification or launch claim.
