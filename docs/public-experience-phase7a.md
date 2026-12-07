# Public Experience — phase 7A: production acceptance audit

Audit date: 7 December 2026 (Israel time). Baseline: PR72 merge `94c07a7982444eae2317fdfa7ecacedeeb6c9333`. Railway deployment `d79dee61-ecc1-4eca-a271-fd8ffc05168c` reported SUCCESS and Base44 was ready at the same revision. Public origin: https://info.mindful-path.me. Reference site: https://www.mindful-path.net/.

**Decision: public technical acceptance PASS; overall launch NOT APPROVED.** This is a documentation-only audit, not a routing, product, editorial or deployment change. Continue to the independent Search Console/structured-data work of phase 7B. Do not cut over DNS, change existing OAuth callbacks or activate payments until the remaining release gates are satisfied and the owner approves.

## Verified evidence

| Check | Result |
|---|---|
| Public document inventory | 154/154 canonical documents (22 routes × 7 locales), HTTP 200; exact body match to the deployed source renderer |
| Navigation | 5,383 internal link instances, including 1,127 fragment links, all resolving to the inventoried page and fragment; no empty link text/accessible label in the HTML inspection |
| Public content images | 19 unique image URLs referenced in page markup, all HTTP 200 with image media types; all img elements had an alt attribute |
| Public security and discovery | CSP, no-store, no unexpected cookies or noindex, reciprocal hreflang, canonical and single H1/main verified; robots and sitemap match source |
| Additional anonymous HTTP negative checks | Protected pilot catalog 401; source/private entity paths, nonexistent article and missing share image 404 |
| PR72 production delivery | 154/154 gzip/identity document bodies round-trip exactly, 21/21 versioned assets identical; aggregate HTML payload 6,208,925 → 1,594,213 bytes (74.32% reduction). This is byte reduction, not a field timing result. |
| PR72 CI | Test Suite, Public Introduction, Playwright E2E Tests and Hebrew Forms Pilot successful. Previous full isolated run: 11,992/11,992 tests across 414 files. |
| PR72 Public Introduction job | 132/132 focused tests; 168 public-page + 224 article responsive cases; 176 axe scan cases with no reported violations; 792 supplementary contrast nodes measured (minimum 6.3945:1; no failed or unresolved); 154 keyboard/reflow cases, 5,474 control visits, 5,383 internal links, zero failures. |
| Independent live browser test | 28 language/viewport combinations (7 locales × 320, 390, 768, 1440 px), JavaScript disabled; 112 page loads (home, tour, FAQ, start); 700 disclosure checks (10 sampled tour steps and all 15 FAQ per combination); 112 actual tour-image decodes; 56 account-entry link checks. First CTA inside each viewport, max bottom 816 px. No unexpected outbound request, write, cookie, or horizontal overflow in these cases. |
| Content inventory | 10 described tool categories × 7 locales, 7 starter-path themes, 4 tours with 15 disclosure steps, 15 FAQ × 7 locales, 8 original articles × 7 locales (56 pages). All 56 article renderings contain editorial limitations and 168 source-link instances. |
| External educational sources | 12 unique NHS, NIH/NCCIH and WHO URLs returned HTTP 200 and relevant titles. Links validate availability and topic, not independent clinical review or product efficacy. |
| Commercial consistency | All seven pricing/refund notices show purchases not yet open; source price 9.99 USD monthly and first-web-purchase refund within 14 calendar days, subject to existing approved policy. Public pricing has no checkout or collection form. No private payment flow or purchase was exercised. |

Sources: [PR72](https://github.com/yossi-dabby/mindful-path-clean/pull/72), [Public Introduction CI](https://github.com/yossi-dabby/mindful-path-clean/actions/runs/47710713247), [phase 6B baseline](./public-experience-phase6b.md), and anonymous requests/browser checks against the live public origin.

## Performance and SEO

Post-publication Lighthouse 13.7.0 / Chromium 145 (Linux, development sandbox; simulated mobile or desktop preset, single observations):

| Page | Profile | Performance | Accessibility | Best practices | SEO | LCP before (ms) | LCP after (ms) | CLS after |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Hebrew home | Mobile | 100 | 100 | 100 | 92 | 1369 | 1205 | 0 |
| English home | Mobile | 100 | 100 | 100 | 92 | 1224 | 999 | 0 |
| Hebrew CBT article | Mobile | 100 | 100 | 100 | 92 | 1518 | 1279 | 0 |
| English tour | Desktop | 100 | 100 | 100 | 92 | 318 | 302 | 0 |

Lighthouse confirmed text compression. The sole weighted SEO audit failure was the browser's CSP-restricted fetch of robots.txt; the directly fetched file returned 200, matched the source, and passed Lighthouse's robots syntax audit without errors. Retain the restrictive CSP. The 92 raw score meets the original roadmap's >=90 target, but not the later aspirational 95–100 SEO score. Real Google index coverage, actual Google rich-results validation and field p75 CWV (including INP) remain open. Do not represent lab metrics as field results.

The roadmap originally named 200 canonical URLs as a gate. Actual released inventory is 154 valid localized URLs, not 200; previous approved phase 6A intentionally avoided thin/nonexistent pages. Preserve the genuine inventory rather than inflate it to meet an arbitrary count.

A transport compatibility finding from phase 6B remains: the Railway edge returned gzip for some requests explicitly specifying gzip;q=0, including the generic login shell. Direct local tests of the deployed source honored gzip refusal and excluded the app shell from its compression code. Edge-decoded responses matched identity bytes; cache/noindex remained unchanged. This is an edge behavior discrepancy, not proof of private-data exposure. Record for Railway investigation, without altering the private app or relaxing security.

## Reference-site comparison (observational, not market/clinical research)

Public home pages were loaded in Chromium at 390×844 and 1440×1000; four viewport screenshots reviewed. The reference site uses a colorful gradient design, life-domain diagram, screening/report concept, NLP, yoga and meditation, and advertises ten research articles and six FAQ on its homepage. We do not assume its claims are verified, nor assess its authenticated experience. The public page was also tested without JavaScript: our content remained visible and the reference site's body had no visible content in that test. In a short browser observation with non-GET/HEAD/OPTIONS requests blocked, our English homepage made 5 (mobile) / 7 (desktop) unique resource requests with no third-party hosts; the reference homepage made 104 unique requests in each observed case, including payment scripts, fonts, imagery and other external services. The observation windows, assets and application architectures differ; these are not a controlled speed benchmark or proof of the reference site's privacy practices. No login, account creation, payment, or chat submission was performed.

Our approved botanical design is visually coherent and distinct, with product illustration visible in the desktop hero, explicit CTAs, 18+ and self-help limits, a deeper feature guide, 4 synthetic experiences, 15 FAQ, and all 8 articles in seven languages. Our English mobile homepage is longer (observed ~16,335 CSS pixels vs ~10,926 at 390 px); the hero illustration follows text and CTAs. Optional future refinement: test a more concise hero/message and earlier product visual on mobile with the owner and real users. The reference site's strong unified concept is a lesson in message clarity, not a reason to copy its design, make unsupported claims, add trackers or change the product model. The current first CTA and navigation gates pass; no speculative redesign or arbitrary extra articles are justified in this audit.

## Remaining release gates (do not declare launch readiness)

| ID | Finding and evidence | Disposition |
|---|---|---|
| A1 | Editorial copy and 12 references exist, but independent qualified clinical/editorial review and human review of all seven locales are still absent. The visible article disclaimer correctly discloses AI assistance and lack of independent clinical review. | Obtain and document appropriate human review and owner approval before final public launch; no fabricated author, credentials or review date. |
| A2 | Existing Privacy Notice/FAQ disclose unresolved Base44 commitments on internal model training, processing, older data, logs, backups, and any required prior agreement; provider-assisted conversation/file/memory erasure is not verified as complete. | Keep the disclosure and synthetic test data; resolve with provider and qualified privacy/legal review before opening sensitive-data use or commercial launch. A disclosure alone is not proof of adequate contractual/privacy arrangements. See docs/privacy-access-phase-1.md. |
| A3 | On both app.mindful-path.me and mindful-path.me, /login is 200 and /register redirects to /login?from_url=%2Fregister; login markup is noindex. A real anonymous browser displayed Google, Microsoft, Facebook, Apple, email sign-in and create-account controls. No authenticated flow was executed. | Test Google/Apple and other required sign-in, returnTo, existing/new accounts and real Android/iOS devices with authorized synthetic/test accounts. Do not infer working OAuth from visible controls. |
| A4 | Current Android manifest and iOS entitlements designate mindful-path-production-7704.up.railway.app/native-auth-callback (Android path prefix; Apple association handler uses exact path). Legacy host assetlinks.json returned 200 and matched the committed package/fingerprint inventory exactly. Actual installed-device and Play signing verification still needed. Legacy host Apple association returns 503 (not configured). Info host Android association matches source; Apple association returns 503. | Preserve the current native callback host. Obtain legitimate Apple App ID prefix/entitlement and verify a real universal link before claiming iOS readiness. Do not invent prefix or change native links now. |
| A5 | On branded app and apex hosts, assetlinks.json returns 401; Apple association returns 200 with empty details; /privacy and /account-deletion redirect to login. The info host public policies return 200; apex/app robots disallow crawling. Current native manifests do not designate the branded hosts. | Migration gate: plan public policy compatibility, correct final host-specific association routes if required, HTTPS/DNS, canonical/sitemap updates, and rollback. These are not evidence of a current Android failure on the configured legacy host. No DNS changes without owner approval. |
| A6 | Search Console ownership, index inspection and Google structured-data validation not established. | Phase 7B; no claims of indexing or ranking without evidence. |
| A7 | Automated axe/keyboard/contrast success is not an independent WCAG certification; actual screen-reader and real-device review remain outstanding. | Complete manual accessibility and device acceptance before final launch. |
| A8 | Public pricing remains closed; provider/billing/store and operational readiness must be independently verified before monetization. | No payment enablement or store-release claim in phase 7A. |

Phase 7A closes the documented technical audit of the existing public experience with outstanding gates transferred to phases 7B–7D. Phase 7B may proceed independently without requiring changes to the production app or its domains. This report does not certify clinical effectiveness, accessibility conformance, compliance, indexing, native authentication or commercial readiness.

No source/runtime code, environment variables, customer records, application login settings, billing, native configuration, DNS or deployed service settings changed during this audit.
