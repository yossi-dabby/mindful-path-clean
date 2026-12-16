# Android 1.0.12 (13) · internal candidate

Google Play Console showed 12 uploaded bundles for `me.mindfulpath.app` on 16 December 2026. The highest code was 12, on the internal track. Recheck immediately before upload. If 13 is taken, change it and repeat the build, signature and QA checks. Keep distribution on hold until approved. The organization-account requirement for a public release is separate.

## Before signing

1. Review the diff in PR 102 and check its exact revision. Require the unit, desktop, mobile, WebKit, smoke, native build and media workflows to pass. Check the informational typecheck output separately.
2. Keep the Android Native Build artifacts together. Verify both hashes from `android-build-provenance`. For the separate `android-device-qa` artifact, verify the hashes from the same workflow run, the paired APK certificates and the same build revision. The two workflows can create different debug signing keys.
3. Confirm `me.mindfulpath.app`, version 1.0.12 and code 13 in the bundle manifest. Camera and microphone hardware must be optional. Confirm the debug test assets, keystores and credentials are absent. Compare the WebView asset payload with the diagnostic APK. A PR merge build is only a review candidate. Recheck the SHA, provenance and assets after any source or merge change.
4. Review and stage the accompanying change to the Base44 `uploadAttachment` handler with the app. Validate private upload, read and expiry with the isolated test account. Check a denied cross-account reference and an unsupported file. Use a controlled Hebrew audio sample to assess the live transcription provider with consent. CI uses a substitute for the provider and cannot measure live latency or language accuracy.
5. Test on a real Android phone as described below. Keep the existing Play package and signed-in test account intact. Test the actual Play update separately after an authorized internal rollout.

## Automated device checks

The Android media QA workflow builds a separate app and instrumentation package. It injects synthetic text and generated media into a fixture in the diagnostic WebView. Only local Boolean checks cross the harness boundary. The instrumentation does not submit messages, collect screenshots or upload recordings.

- Rotate to landscape, show the software keyboard, return to portrait, background and resume.
- Validate the audio import and player metadata for MP3, M4A, WAV, OGG, Opus, AAC, WebM, FLAC and AMR. AAC, FLAC and AMR are converted locally to mono WAV within the output limit.
- Open the camera, request front/back switching, cancel, reopen, capture and confirm. Verify track release and text retention.
- Record briefly, preview, run simulated transcription, and insert the text only.

For a Windows USB run, use one already authorized, unlocked test device in a private place. Check the hash of `device.ps1` from the workflow artifact. Pass its two pinned APK SHA-256 values to the runner. Use `-ExerciseMedia` only after the owner agrees to temporary camera and microphone access. Omitting this switch runs only the two checks without sensors. The script refuses to replace an existing diagnostic package. It installs and removes only the two temporary app IDs. Keep the host and USB connection available through cleanup. A skipped check or cleanup warning requires review.

The phone run exercises the actual WebView and sensors with fixture data. It does not validate Play delivery, an authenticated backend or assistant response quality. Test successful and failed network requests, interruption, cancellation, accessibility, the old-account upgrade and real file access separately in the approved test environment.

## Scope and limits

- Inactive attachments are held in memory for ten minutes, up to three per chat surface. No persistence guarantee across process death. Offline drafts require manual sending after reconnect. Successful PDF extraction may be reused for the same file, thread and draft for up to 60 seconds after an interrupted post.
- Chat and coach accept up to 10 MiB after audio conversion. The journal limit is 5 MiB. Imported audio is previewed locally. Transcription in chat and coach requires explicit action. Confirming a journal upload stores a private attachment without requesting transcription.
- Keep private upload permissions and the file-deletion process. Removing a pending attachment or hiding a conversation does not certify erasure of a stored file. See [the retention guide](record-age-and-file-deletion.md).

## Local signature and distribution

Use JDK 21 and the registered upload certificate. Check the SHA-256 of the exact unsigned bundle before signing. Keep keystore, aliases and passwords out of CI and source control. Verify the signature and compare the payload entry by entry. Record the signed digest privately. Never upload diagnostic APKs or an unsigned bundle to Play. A release owner must authorize the exact signed build and the internal track before upload. Recheck rollout status and version on the target device after installation.
