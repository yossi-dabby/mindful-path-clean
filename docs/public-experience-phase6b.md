# Public Experience — phase 6B: delivery performance

Base: PR71 merge eb22f0308c90c4a5f60adfa1f047a3293e31805a (public information host only).

## Published baseline (7 December 2026, Israel time)

Railway successfully deployed the exact PR71 merge. The public acceptance sweep fetched all 154 canonical URLs (seven languages), all 20 JPEG share assets (exact committed bytes), and all 56 translated articles. No failures. All public HTML retained its script-free CSP and no-store cache policy. Direct requests explicitly accepting gzip/br received uncompressed HTML; the share images and garden artwork used no-cache, must-revalidate.

Lighthouse 13.7.0 / Chrome 145, headless Linux, public HTTPS from the development sandbox, default simulated mobile throttling (150 ms RTT, 1638.4 kbps throughput, 4x CPU slowdown) and desktop preset where noted. These are single lab observations, not field CWV:

| Page | Profile | Performance | Accessibility | Best Practices | SEO | LCP (ms) | FCP (ms) | TBT (ms) | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Home, Hebrew | Mobile | 100 | 100 | 100 | 92 | 1369 | 1222 | 0 | 0 |
| Home, English | Mobile | 100 | 100 | 100 | 92 | 1224 | 1224 | 3 | 0 |
| CBT article, Hebrew | Mobile | 100 | 100 | 100 | 92 | 1518 | 1084 | 71 | 0 |
| Tour, English | Desktop | 100 | 100 | 100 | 92 | 318 | 318 | 0 | 0 |

All four SEO scores lost the robots.txt check because Chromium's Network.loadNetworkResource was blocked by the strict CSP. The file itself returned 200 and Lighthouse's own robots audit, run against the directly fetched file, scored 1 with zero syntax errors. Do not weaken CSP or broaden crawling merely to improve a lab score. Search Console and actual Google indexing remain independent acceptance steps.

## Changes

- Negotiate gzip/identity for existing, allowlisted HTML documents on info.mindful-path.me only. Honor q-values, wildcards and explicit refusals, return 406 when neither available representation is accepted, emit Vary: Accept-Encoding, and ensure matching GET/HEAD representation headers. Keep the exact document bytes on decompression and retain Cache-Control: no-store and all security headers.
- A process-local lazy gzip cache is bounded by the finite route/language inventory. No user records, authorization, cookies, or arbitrary query strings are cached or reflected.
- Allow a conservative 24-hour public cache lifetime for the exact twenty versioned share JPEGs and the versioned garden WebP when the existing file is requested via anonymous GET/HEAD without a range. Missing assets must not be rewritten to the app shell or given the longer cache lifetime. Mutable icons, tour images, other hosts, the app shell and protected APIs keep their existing behavior.
- No dependencies, layout, illustrations, translations, legal/editorial copy, canonical paths, sitemap, robots rules, CSP, authentication, billing, database or DNS changes. Gzip also reduces transfer of existing inline CSS without splitting styles or risking changes to responsive/keyboard/accessibility behavior.

## Candidate validation (7 December 2026)

An isolated working tree was assembled from the exact deployed PR71 merge and the phase 6B GitHub branch. All four branch file hashes were checked against the fetched Git blobs before executing tests. The application workspace was not modified.

- Production build, targeted ESLint, Node syntax checks, and all 132 focused public/security tests passed, including the six new phase 6B tests. The complete regression suite passed: **11,992 tests in 414 files**.
- Independent HTTP comparison with two local servers (PR71 baseline and phase 6B candidate): all 154 canonical documents in seven languages returned 200, and both candidate identity bodies and decompressed gzip bodies matched PR71 byte-for-byte. Content-Type, Cache-Control, CSP, Referrer-Policy and X-Content-Type-Options were unchanged; Vary: Accept-Encoding was present and no cookies were set.
- Total HTML payload across the inventory: **6,208,925 bytes → 1,594,213 bytes (74.32% reduction)**. Individual reductions ranged from 62.69% to 77.79%. These are actual HTTP body measurements on the local candidate, not a prediction of field loading time.

| Document | PR71 bytes | Phase 6B gzip bytes | Reduction |
|---|---:|---:|---:|
| Hebrew home | 84,114 | 18,678 | 77.79% |
| English home | 78,589 | 18,039 | 77.05% |
| Hebrew features | 63,601 | 15,230 | 76.05% |
| Hebrew tour | 61,012 | 14,174 | 76.77% |
| Hebrew CBT article | 57,064 | 14,494 | 74.60% |

- All 21 eligible versioned artwork files (1,592,553 bytes total) matched baseline and built-file bytes exactly, returned 200, and carried the intended 24-hour anonymous cache policy. The assets themselves were not re-encoded.
- Production acceptance remains pending merge and Railway deployment; do not interpret the isolated results as deployed improvements.

## Acceptance gates

The existing public-information SEO test suite now includes real HTTP byte-for-byte gzip/identity comparison across all 154 canonical routes; negotiation and HEAD tests; 21 versioned assets; missing/range/credential/host cases; and unchanged protected/private routes. Require green CI (including existing responsive, keyboard and accessibility audit), then independently verify the public deployment, transfer headers and asset bytes. Repeat Lighthouse on representative pages; compare transfer size and use lab metrics cautiously. INP and field CWV require real-user data and are not established by TBT. Responsive art/logo re-encoding and CSS restructuring are intentionally deferred: the baseline performance score is already 100 and preserving the approved design is more important than speculative optimization.
