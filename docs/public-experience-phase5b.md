# Public Experience & Introduction — phase 5B: trust, FAQ and onboarding bridge
Date: 2026-12-06
Base: PR68 merge 21175b17bb25b9945ed169ca8ace95ca778c9ec6.

## Scope
Add /faq and /start to the existing public information host, a four-question FAQ preview and an account-journey CTA on the homepage, and a start-page CTA on the feature guide. All new content is authored in English, Hebrew, Spanish, French, German, Italian and Portuguese. Existing approved botanical design remains. The compact header replaces the privacy anchor with FAQ; the home trust section and explicit policy/deletion links remain accessible through the FAQ, footer and start page. No authenticated app code, login callbacks, account eligibility, payment settings, existing legal/commercial documents, native routes or DNS settings are changed.

## Information and claims
15 unique FAQ questions in four groups: purpose/18+/professional and emergency care; public exploration/account entry/seven-day path/languages; AI/privacy/export/account deletion; Premium/price/cancellation and refunds/support. Exact provider limitations from the current privacy copy are rendered in the deletion answer, including manual requests and unresolved training, logs and backups. Premium entitlement, approved monthly price, purchase-not-open notice, first-web-purchase refund and cancellation conditions are derived directly from the existing commercial source. No promise of clinical results, complete erasure, immediate support, unrestricted AI usage, free trials or live checkout. The support response cautions against sending sensitive records; urgent help is directed to local emergency or appropriate crisis services.

The /start page offers three choices: explore without a user account, proceed as a new user, or sign in as a returning user. Both account choices deliberately use the existing fixed login URL. Anonymous HTTP checks on the live application found /login returns 200, while /register redirects to /login?from_url=%2Fregister. Registration source provides a create-account option on the login page; the public bridge does not claim direct account creation. Current app locale initialization is independent of the information-site query, so the page explains that the app language can differ and that its own selector is available. No auth flow modification, registration submission, live sign-in, purchase or account creation was performed. The public bridge is not a full end-to-end authentication acceptance test.

## Privacy, SEO and verification
The new pages have native details/summary interactions, no forms or scripts, no visitor inputs, no AI invocations or tracking code, and no changes to personal data or storage. All existing privacy boundaries remain. The public host allowlist, reciprocal hreflang and canonical sitemap expand from 140 to exactly 154 URLs, with /faq and /start limited to the information host.

- 96 focused tests passed; 11,955 full Vitest regression tests in 413 files passed. Existing optional git inspection warnings in the isolated archive did not fail tests.
- ESLint and production build passed.
- 392 Chromium responsive browser cases passed: 168 public-document cases (six pages × seven languages × four viewport widths) plus 224 article cases. In every FAQ locale/viewport case, all 15 disclosures were opened and closed by keyboard, the deletion-policy link and start-page link were followed, and storage was unchanged. Start-page destination checks verified the fixed account URL and actual public tour navigation. All cases checked content/document overflow, localized metadata/heading navigation and no outgoing non-read requests; external navigation intentionally blocked except when reading fixed link destinations. Representative Hebrew/English screenshots inspected. This is not native device or screen-reader certification.
- Existing Public Introduction CI runs the expanded audit and the new publicTrust tests.

## Remaining
Merge only after CI success; verify live FAQ/start pages, public links, locale and sitemap after publish. Phase 5C includes accessibility review, human native-language/clinical review and relevant live login/OAuth/device acceptance. Phase 6 advanced SEO/performance and phase 7 controlled domain migration remain open. The app's real registration path and language handoff are not certified by this increment.
