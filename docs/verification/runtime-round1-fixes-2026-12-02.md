# Runtime round 1 fixes — 2026-12-02

The five reproduced failures are covered by `tests/e2e/runtime-round1.audit.spec.ts` using the real React application, Base44 SDK and QueryClient with synthetic HTTP responses. No production accounts or private records are used.

- Await the startup authentication retry before releasing the route guard; ignore results from superseded or unmounted auth checks.
- Keep a stable random write identifier and save state with each in-memory journal draft. After a lost response, query the owner-scoped record and update its ID rather than creating a duplicate. Serialize overlapping attempts from reopened dialogs. A late success cannot erase a replacement draft.
- Render the expired-session action inside the journal modal, with focus and translated messages. Email/password reauthentication preserves the draft and only commits a session for the original user. Other sign-in options explicitly warn that leaving the page clears the in-memory draft.
- Classify SDK/HTTP 401 before text fallbacks; ordinary 403 permission failures and server/network errors are not labeled as expired sessions.
- Bound email login to 20 seconds. Stage the SDK's token locally until the attempt succeeds; a timeout, cancellation or account mismatch cannot mutate the shared session. A late 401 cannot log out a newer attempt.

## Uncertain saves

The entity create API has no atomic idempotency key; a query followed by another POST can still duplicate a delayed commit. Therefore a transport failure or 5xx is treated as **unconfirmed**, not proof that nothing was saved. Retry checks the original draft ID and never blindly creates another record. If no record can yet be found, the UI keeps the draft and explains that the result is unknown. Explicit 400/401/403/422/429 rejections can be submitted again. The old save-retry fixture now uses 429; separate regressions exercise ambiguous 503 and lost acknowledgements.

This guarantee applies to retries of the same draft in the same signed-in document, including closing/reopening its dialog. Draft text and retry state remain memory-only and clear on reload/logout. This does not deduplicate independently composed entries or historical duplicates. No new actor, service-role data access, public access, payment behavior or backend beta endpoint is introduced. ThoughtJournal adds only `client_request_id`; existing row-level access rules are preserved.

## Validation

- Complete local unit suite: 11,711 passed before the final two additional replacement-draft regressions; those and focused checks passed separately.
- Local lint and production build passed.
- 62 desktop/mobile browser cases passed: all round-1 regressions plus account access, network recovery, journal save/draft/theme and chat draft controls.
- Additional CI results and publication status are recorded in the pull request.

Physical Android/iOS devices and live provider authentication are outside this synthetic regression run.
