# Phase 7C — authentication and native acceptance preparation

Date: 7 December 2026. Baseline: PR75 merge 0d084465f5a93d1a0af2c7d0ecab5cc50de3576e; active Railway deployment 73d59717-6493-4e3b-be1a-58ce47226ac5. Domain migration remains disabled. No production user data, passwords, signing keys, DNS, provider settings, payment settings, or migration variables changed.

## Current live evidence (anonymous, no credentials)

- app.mindful-path.me/login: HTTP 200; /register and /forgot-password redirect to the hosted login gate. /reset-password returns HTTP 200. The apex has the same observed behavior. These responses do not establish end-to-end password reset or registration on the hosted Base44 UI.
- Existing Railway native callback, login, register, forgot-password and reset-password paths return 200. The callback host remains unchanged. Android assetlinks.json returns 200 and matches the committed release package and certificate fingerprint inventory. This is not verification of the fingerprint of a currently installed signed app.
- The legacy Apple association returns HTTP 503 (prefix not configured). Branded apex and app Android associations return 401; branded Apple association files return 200 with empty details. No unverified new association was enabled.
- Anonymous provider initiation with a synthetic native return URL: Google, Microsoft and Facebook each returned a 307 to the Base44 auth service followed by 302 to the correct provider host, with provider OAuth state present. No credentials were submitted and no provider authorization or return was completed. The provider's preservation of the app's separate native_state on return is still unverified.
- Source review of the installed Capacitor Android navigation implementation confirms external navigation uses ACTION_VIEW for external hosts not explicitly allowed in the WebView. This is code evidence, not a real-device browser launch.
- Native SDK/package identities remain me.mindfulpath.app, Android source version 1.0.4/code 5 and iOS source version 1.0/build 1. Recheck current store versions and signing before building a distributable release. Diagnostic APK is a distinct package; it cannot establish verified links for the release package.

## Changes in the isolated candidate

1. Android now uses the same short-lived, cryptographically random, one-use pending-attempt binding as iOS. Separate storage keys; ten-minute limit; original sanitized destination rather than callback-supplied destination; missing, mismatched, ambiguous or expired state and ambiguous tokens fail closed. Consume the pending attempt before committing a session. The Android listener no longer broadcasts the raw token-bearing URL; ignores callbacks after unmount. Preserve fixed HTTPS native callback host and legacy parser export for compatibility.
2. Social provider initiation handles local state/storage or provider-start failures with a localized retry message, without printing the callback or token.
3. Password-reset request and completion screens use a synchronous in-flight guard, refuse blank/duplicate reset tokens, and avoid logging provider errors containing sensitive request details. Generic account-existence-neutral reset-request text is preserved. A successful UI message is not evidence of email delivery.
4. Registration verification without a usable session token returns to the login screen with the sanitized return destination instead of immediately entering the destination under a possibly older session.
5. New synthetic Playwright checks exercise actual login, OTP and password recovery UI with all provider traffic mocked and nonlocal non-API traffic denied. Local static assets are not mocked. Added those checks to existing WebKit readiness matrix; Android build path filter now includes auth/native changes. Existing iOS workflow is triggered by nativeOAuth.js.
6. Dedicated Auth Acceptance separates offline PR validation from explicitly confirmed manual live authentication. The first PR run (47819418965) failed at preflight: neither BASE44_LIVE_TEST_EMAIL nor BASE44_LIVE_TEST_PASSWORD was available. No authentication request was made. The corrected PR job tests syntax and the fail-closed activation guard without credentials. The manual job requires both dedicated-account secrets and fails explicitly if they are missing or live authentication fails. With explicit activation it checks one live email login and identity using a fresh client with the issued token; never reads content records, sends reset emails, changes credentials, invokes AI or prints credentials/raw responses. An offline PR pass is NOT evidence of live login. Live authentication remains a mandatory pre-cutover acceptance gate.

This hardening does not establish OAuth/PKCE compliance for the underlying Base44 provider flow. Actual provider state round-trip and signed installed-device acceptance must pass before distributing a changed native build.

## Verified local evidence

The exact Git branch code was transferred into a separate temporary archive; changed blob hashes were checked. Original workspace remained clean at PR75.

- 197/197 focused Vitest tests across 15 files: native callback binding/expiry/replay/ambiguity, platform isolation, lifecycle listeners, auth recovery, association and public migration boundaries.
- 12/12 actual Chromium UI tests (six scenarios each desktop/mobile) on a separate local port serving the candidate's compiled build; no external provider operations. Initial dev-port execution inadvertently reached the pre-existing baseline preview, and the eight failures were not treated as candidate results. Confirmed old source on that port, then verified the isolated server's index byte-for-byte against the candidate build. Both final browser runs passed.
- An initial full regression found the project's broad-route test guard; refined mocks to API paths and a separate external-request-denial predicate without modifying the guard. Guard rerun 10/10. Final full regression: 12,043/12,043 tests, 416 files.
- Production web build, targeted ESLint, smoke script syntax check passed. No actual Android or iOS compilation was run locally: Java/Android SDK/Xcode/device unavailable. Native CI and WebKit results must be checked after PR creation.

## Remaining acceptance and owner actions (only after CI)

- Wait for all required offline/build/browser CI checks before merging. Initial PR76 Android Native Build, iOS Native Build, Test Suite and WebKit readiness passed; the dedicated live check did not run because its required secrets were unavailable. Configure the dedicated-account secrets through GitHub's secure repository settings, and explicitly dispatch Dedicated Auth Acceptance after review. Require an actual successful live check before cutover. No signed distribution until release-specific checks. Use the existing private test accounts only.
- Complete real reset email receipt/link/one-use/expiry and new-password login using a disposable authorized mailbox/account, not the shared CI password or an ordinary user's account. No request was sent and no password was changed in this work. The hosted app's login/registration/reset flows need independent verification; synthetic tests of our React pages do not prove hosted gate behavior.
- Confirm current Google Play signing fingerprint and latest version, install a signed internal-test release, verify Google provider sign-in and cold/warm return, cancelled/replayed return, session persistence, password recovery and legacy deep links. Do not confuse the diagnostic APK's package with the Play package.
- iOS requires the legitimate App ID Prefix and entitlement/provisioning with an enrolled Apple Developer account. Prior project notes reported no active account; present endpoint still 503. Do not invent the prefix or configure new branded domains. After legitimate configuration verify Apple association and signed device behavior.
- The PR75 migration candidate intentionally does not transfer old reset tokens across origins and discards unapproved query material and fragments in legacy cross-host redirects. Confirm acceptable reissue/compatibility handling for old links and authenticated sessions before cutover. Provider-hosted reset and returnTo behavior cannot be inferred from current source. No DNS or apex-verify/apex-redirect activation before explicit separate approval.

Remaining 7A privacy, editorial, clinical, commercial/Paddle, and real-device/accessibility gates remain open. This PR is not a domain cutover or mobile-store release.

References: https://www.rfc-editor.org/rfc/rfc8252.html ; https://developer.android.com/training/app-links/verify-applinks ; https://developer.apple.com/documentation/xcode/supporting-associated-domains .
