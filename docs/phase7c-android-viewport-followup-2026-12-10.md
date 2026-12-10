# Phase 7C — Android viewport follow-up (2026-12-10)

## Physical acceptance evidence
Mindful Path 1.0.5 / versionCode 6 was built locally from merged PR78,
signed with the replacement upload key, accepted by Google Play, and
published on the internal testing track. Owner-reported physical retests:
12 of 15 passed fully and three passed partially (first-chat keyboard,
auth scrolling, landscape chat). Consent, direct send, continued conversation,
draft/history preservation, Google sign-in, microphone allow/deny/recovery,
playback, Hebrew transcription and background recovery passed.

Remaining defects: content can scroll into the Android status-bar region;
landscape handset is treated as a tablet and loses usable chat space.
Desktop chat title and sidebar copy also contain legacy therapist terminology.

## Candidate
- Base: b8c3dfe372fa3f1bbe11331ac88b12e225a9aa39 (includes PR78).
- Native Android-only auth/chat scrollport geometry using existing insets
  and the measured visual viewport; no hardcoded status-bar inset.
- Physical screen orientation is independent of IME-driven viewport resizing.
- Compact 64px scrollable landscape rail, localized accessible navigation,
  minimum message region and scroll access to composer and support controls.
- Very short viewport: not all controls can fit simultaneously; scroll
  access is retained instead of shrinking or removing safety controls.
- Two user-visible chat labels updated in seven languages. This is display
  copy only, not an agent policy or compliance certification.
- Proposed Android versionName 1.0.6 / versionCode 7. Verify Play availability
  before a signed build/upload. No signing key change or Play upload.

## Verification
- Isolated unit regression: 12,066/12,066 across 418 files; focused 26/26.
- Web build and focused lint passed.
- Chromium synthetic desktop/mobile profiles: initial 52/54 passed; the
  two failures asserted the wrong Hebrew apostrophe in a localized accessible
  name. Corrected only the assertion to the actual localized string, then
  reran all 12 new viewport scenarios successfully. All 54 distinct cases
  therefore passed across the two runs. No production agent calls.
- Geometry simulated with injected native platform/viewport/inset attributes,
  not an actual Android WebView or physical keyboard. Native CI and device
  acceptance remain open.

## Gates
Require successful applicable GitHub CI before merge. Build and sign the
approved candidate with the existing registered upload key. Verify the
signed AAB version, certificate and microphone permissions; publish only
to internal testing. Repeat the three partial physical scenarios (auth
scroll, first-chat keyboard, landscape with/without keyboard), including
rotation/draft preservation and human-support/consent access. Confirm
normal portrait chat and auth still work. No migration, payment, data or
agent settings changed. Physical Android acceptance remains open until
these checks pass.
