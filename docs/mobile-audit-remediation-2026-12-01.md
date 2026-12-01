# Mobile audit remediation — 2026-12-01

Scope: production source in `yossi-dabby/mindful-path-clean`, starting at
`8fb798cfabc7262e9bee22fd3526c9471cd145b6`. Work order: P3, P2, then P1.
No real account deletion, payment, or private-user-data experiment is included.

| Audit item | Change / disposition |
|---|---|
| 12 — viewport height | Modal height calculations use `dvh`. |
| 13 — dark splash | Android launch drawable and Android 12 splash use a night-aware background resource. Physical launch remains to be checked. |
| 14 — armv7 | Removed the obsolete iOS required-device capability. |
| 15 — CI reports | Existing failure uploads were retained. CI inspection showed no HTML reporter was configured; enabled an HTML report and failure screenshots. Added iOS build result bundles and unsigned Android AAB artifacts. |
| 5 — AA contrast | Light muted text changed from 43% to 40% lightness, including sufficient contrast against the muted surface. |
| 6 — status bar | Browser theme color and Capacitor SystemBars follow the resolved manual/system theme and reapply on app-state events. |
| 8 — safe areas | All UI inset consumers share aliases taking the maximum of WebView `env()` and Capacitor's injected inset values. Chrome measurement observes the border box so padding-only inset changes also update content clearance. |
| 9 — iOS keyboard | Retained the existing native resize behavior and keyboard bridge; no evidence supports changing to body resizing. Real-device keyboard verification remains open. |
| 10 — journal drafts | In-memory drafts survive screen changes and dialog dismissal, are isolated by user/session, clear on sign-out/deletion, and protect newer edits from a late save response. They deliberately do not survive a reload or process termination; the UI explains this. |
| 11 — refresh failures | Refresh failures display an accessible alert with retry. Query invalidation now propagates failures rather than silently resolving. |
| 1 — opening bundle | MoodTracker is lazy; recharts and framer-motion have explicit chunks. Charts are absent from the entry's static import graph. |
| 7 — backups (raised to P1) | Disabled Android backups and excluded all app storage domains from both legacy backups and Android 12+ cloud/device transfer. |
| 2 — deletion transparency | A confirmed backend response replaces authenticated screens with a result receipt, pending-file status, safe request reference, and explicit unconfirmed provider erasure. Cache, pending queries, local auth tokens, session storage and private drafts are cleared. Finish performs final sign-out. |
| 3 — iOS privacy | Added the app privacy manifest to Xcode resources. CA92.1 reflects the installed RevenueCat dependency's app-scoped UserDefaults use. Added bundled-manifest verification to the existing unsigned simulator build. |
| 4 — business-domain links | Hosting prerequisites are not fulfilled. Existing Railway native callback remains intact; unverified business hosts were not added to the native manifest. See activation requirements below. |

## Deletion follow-up

The backend already creates a `FileDeletionRequest` before deleting the account,
and refuses deletion if references cannot be captured. Existing file-deletion
operations and administrative tracking remain the source of truth. The receipt
does not mark a queue request as completed and does not claim provider logs,
backups, or provider-managed conversations have been erased. Support must follow
the stored request through provider submission and confirmed completion. This
change tests the UI with synthetic responses only.

## Native activation requirements

Live checks before this change:

| Host | Android asset links | Apple association |
|---|---|---|
| `mindful-path-production-7704.up.railway.app` | HTTP 200; existing package and signing fingerprint | HTTP 503 because the Apple app ID prefix is not configured |
| `mindful-path.me` | HTTP 401, login gate | HTTP 200 with empty `applinks.details` |
| `app.mindful-path.me` | HTTP 401, login gate | HTTP 200 with empty `applinks.details` |

1. Base44 must serve the business hosts' `/.well-known/assetlinks.json` and
   `/.well-known/apple-app-site-association` publicly, without redirects, using
   the actual Android signing fingerprint / Apple application identifier.
   Adding a static file cannot override a hosting-level login gate or generated
   association endpoint. Production access remains private.
2. The user confirmed no active Apple Developer account. Enrollment, the actual
   Team ID/app ID prefix, provisioning and signing are still required. Do not
   populate `APPLE_APP_ID_PREFIX` with a placeholder.
3. Once both endpoints verify correctly, add the validated hosts as separate
   native intent filters / associated domains and extend the callback allowlist
   with tests. Verify installed release builds, not merely a browser response.
4. A simulator build is not a signed IPA. An unsigned AAB is not a Play-ready
   release. Device checks (keyboard, rotation, back stack, accessibility, pull to
   refresh and cold-start splash) remain required before store submission.

## Privacy manifest evidence

Capacitor 8.4.3's bundled manifest has no required-reason API entries. The installed
RevenueCat Capacitor package depends on purchases-hybrid-common 18.33.1, which
selects purchases-ios 5.87.1. Its official manifest declares UserDefaults CA92.1:

- https://github.com/RevenueCat/purchases-hybrid-common/blob/18.33.1/Package.swift
- https://github.com/RevenueCat/purchases-ios/blob/5.87.1/Sources/PrivacyInfo.xcprivacy

No assertion of "no data collected" was added to the app manifest. App Store
Connect privacy disclosures must separately describe the app's actual account,
journal, conversation, attachment and purchase processing. SDK manifests are
checked in the built app, not assumed from source-file existence.

## Validation

- Local lint and production build pass.
- 398 Vitest files / 11,687 tests pass.
- The production smoke CI project now serves compiled assets and verifies Home
  followed by the lazy MoodTracker route, deferred chart requests and absence of
  JavaScript runtime errors.
- New behavioral coverage: journal navigation/discard, no browser-storage draft,
  manual theme against opposite system theme, injected safe-area fallback,
  rendered contrast, refresh failure/retry, and post-deletion receipt.
- Local Playwright launch was unavailable (missing browser binary; CDN download
  denied). Browser and native build results are to be recorded from CI before
  publication.
- Current production build: complete initial static JS graph 821,235 gzip bytes,
  compared with 954,465 bytes in a fresh baseline build using the same dependency
  installation (13.96% less). The MoodTracker route and charts are deferred.

- Android diagnostic APK and unsigned AAB compiled successfully in CI run
  `46725808892`, including merged-manifest backup checks. The unsigned iOS
  simulator app and bundled privacy manifest checks passed in run `46725809293`.
- WebKit first pass: 41/42 passed. The single failure was an ambiguous test
  locator matching both the refresh alert and Home's existing load alert; the
  locator was narrowed to the refresh component's direct alert. No error
  assertion was removed. Final browser validation follows this correction.
