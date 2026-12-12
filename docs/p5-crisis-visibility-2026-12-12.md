# P5 — crisis support visibility and safe delivery

## Scope

Addresses the physical mobile-web AI Coach finding: the crisis resources were inserted above a long chat and the user could not see why their message was blocked. Also applies the shared behavior to CBT Therapist.

- Open a viewport-bounded portal dialog, focus the crisis notice, explain that the message was not delivered to the conversational assistant, and show immediate emergency guidance.
- Pause the composer, suggestions and other normal assistant-send actions while the dialog is open. Discard unsent queued work and fence delayed dispatches, including after dismissal. A network request already dispatched before detection cannot be recalled.
- Preserve unrelated drafts when applicable. Dismissal must not automatically resend the crisis draft.
- Run the existing explicit crisis check on the Coach session wizard before creating the session or sending its automatic opener.
- Keep existing explicit detection and Chat's enhanced safety-classifier path. This is not a claim that the safety classifier never processes user text. No agent prompts, model settings or backend safety-classification policies are changed.
- Correct the emergency panel's country-specific contact channels. Do not infer a country from the interface language; offer generic immediate guidance and the global directory if no country is selected. Remove the unconditional US-specific number from the Chat footer in all seven locales.

## Contact data reference

The panel separates urgent emergency services from crisis support and optional text support. Contacts were checked against the following official service/public-authority sources on 2026-12-12. Actual phone calls and messages were not made.

- Israel: police 100, Magen David Adom 101, ERAN 1201 and WhatsApp 052-8451201. Government emergency numbers and Ministry of Health crisis resources: https://www.gov.il/he/pages/police_national_emergency_lines ; https://me.health.gov.il/en/mental-health/therapy-rehabilitation/crisis-support/first-aid/ ; https://www.gov.il/en/pages/get-help
- United States: emergency 911; 988 Suicide & Crisis Lifeline phone/text 988. https://988lifeline.org/
- EU: emergency 112. https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/
- Spain: Línea 024. https://www.sanidad.gob.es/linea024/
- France: 3114. https://3114.fr/
- Germany: TelefonSeelsorge 116 123. https://www.telefonseelsorge.de/telefon/
- Italy: Telefono Amico Italia 02 2327 2327. https://www.telefonoamico.it/
- Portugal: SNS 24 psychological counselling, 808 24 24 24, option 4. https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/

This update covers the shared emergency panel and the Chat footer, not a complete audit of every resource in the app or model-generated referrals.

## Candidate validation

Base main: 662eeba4a6b9e2cc6290fa44c8c7a8822a9e2235 (PR81).

- Targeted Vitest: 394/394 in 13 files, including all 49 interface-language/country combinations and seven unknown-region cases.
- New Playwright regression suite: 18/18 distinct tests passed in isolated Chromium runs. Seven locales on both surfaces; desktop/tablet/phone/landscape viewports; simulated Android insets and reduced keyboard viewport in English/Hebrew; initial Chat and Coach wizard; advanced detector fixture and delayed preflight/queued-send cancellation.
- Initial browser fixture used a test app ID that suppresses the conversation list; fixture corrected and corresponding case rerun successfully.
- Targeted ESLint and production build passed. The isolated archive lacks Git metadata, so the build's version fallback emitted a Git warning; build exit status was zero.
- Agent benchmark catalog check passed (catalog consistency, not live model evaluation).

All browser tests used synthetic local fixtures, not live user records, live AI replies or actual helpline calls. CI, published-site retest, physical Android browser validation and installed-app validation remain required. WebKit coverage has been registered in the CI configuration but is not claimed as a locally completed check. The earlier AI Coach licensed-therapist referral wording issue and Therapist Training review remain separate P5 items. This change does not establish clinical effectiveness or regulatory approval.

## CI regression follow-up

The initial PR82 Test Suite and Shared E2E checks both reported the same three failed static source-contract assertions (12,136 passed / 12,139 total). The existing Phase 7C consent and P1–P3 composer assertions expected exact pre-crisis guard syntax. Their expectations now explicitly require the additional crisis guard as well as every original consent, initialization, upload, recording and queued-send restriction. No runtime code was changed in this follow-up.

- Focused rerun: 14/14 tests in three files passed.
- Complete isolated `npm test` rerun: 12,139/12,139 tests across 419 files passed (Node 24.22.1).
- Targeted ESLint passed.
- GitHub CI must rerun on the new commit; the previous Playwright matrix was skipped because its shared unit-test prerequisite failed.
