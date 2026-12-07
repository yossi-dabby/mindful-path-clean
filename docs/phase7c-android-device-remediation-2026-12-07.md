# Phase 7C — Android device acceptance remediation (2026-12-07)

Base: main at 25de6b66f68db5054663f84f537b3d439a1cc591 (PR77 merged).
Owner-reported manual acceptance: 13/15 passed (startup and keyboard with
safe-area caveats); first chat and microphone recording failed. The installed
Google Play build was identified as 1.0.4; its exact source provenance was not
verified.

## Candidate scope
- Show the versioned consent banner for the first chat as well as an existing
  conversation. Keep AI entry points fail-closed until owner-scoped consent
  resolves positively; failed persistence must not unlock the composer.
- Preserve local drafts and attachment selection, and require explicit send.
  A previously requested URL intent may resume only after successful consent.
  Add an accessible review-consent link and localized guidance in seven languages.
- Retain emergency-panel autoscroll protection; add consent protection.
- Respect the native safe-area values on authentication screens and when the
  mobile chat keyboard is open. Explicitly configure Capacitor SystemBars CSS
  inset handling.
- Preserve existing Android RECORD_AUDIO and MODIFY_AUDIO_SETTINGS permissions,
  optional microphone feature, and backup policy. Verify merged manifests for
  release and diagnostic builds, versions, packages, and permissions.
- Record artifact hashes, source commit and version in native CI. Candidate
  versionName 1.0.5 / versionCode 6 is provisional: confirm that the code is
  unused and greater than every uploaded version before Play release.

## Verification
- Isolated candidate: final unit regression 12,066/12,066 across 418 files.
- Focused checks 32/32 after restoring the independent emergency-panel guard.
- Initial equivalent candidate: 16/16 Chromium E2E cases across desktop/mobile
  profiles, using synthetic consent/agent endpoints; no production agent calls.
- Final web build and workflow YAML parse passed. Native CI and exact packaged
  release verification remain mandatory; merged manifests do not prove the
  signed Play artifact or actual runtime permissions.
- No production data, DNS, billing, agent settings, signing keys or releases
  changed. No Play upload or merge performed.

## Release gates
1. Review the PR and require all applicable CI checks, including native build.
2. Confirm the Play version code; build from the exact approved commit, verify
   artifact provenance and sign via the approved secure release process.
3. Upload to the approved testing track and verify the installed build version.
4. Recheck first-chat consent (new test account, no real personal data), denied
   and failed consent, direct send after approval, existing chat, microphone
   permission prompt/allow/deny/revoke, local recording/playback, and controlled
   transcription only with explicit test-account authorization.
5. Recheck login/signup top and bottom safe areas, keyboard-open chat, rotation,
   and native auth/deep-link callbacks. Do not mark physical acceptance complete
   until the retests pass on the actual signed candidate.
