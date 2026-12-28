# Mindful Path · Creem rehearsal

This is developer tooling, outside the application and its deployment routes. There is no store, webhook endpoint, real order, customer provisioning or billing change in this work. The fixture and checkout modules are independent. Never use the demo email for API metadata.

## Offline checks

Run `npx vitest run test/creem test/utils/billingArchitecture.test.js` with project dependencies installed. The tests supply a mock HTTP transport, generate temporary signing material in memory and never contact a payment provider.

To view the fictional week, run `node --input-type=module -e "import {demoWeek} from './scripts/creem-test/demo-week.mjs'; console.log(demoWeek('2026-12-28'))"`. Supply the reviewer's intended last calendar date. The mood and energy ratings use the same seven days shown on the public tour. Five fictional journal entries use the app's thought-pattern labels. The two exercise counts are inputs to the analytics calculation only.

Keep the reviewer account private, with the regular user role. The owner completes sign-up and age and consent steps through the normal app. Only use an empty, confirmed demo account for fictional data. Use the signed-in app to enter examples and verify its profile before each session. Never copy owner data, authorize other accounts, override ownership, pre-accept terms or invent exercise IDs. No rows are written by this module. No test grants access to Premium.

## When a test store is available

1. Start in [Test Mode](https://docs.creem.io/getting-started/test-mode). Use a test product for the single monthly USD 9.99 offer with one unit, no trial and no adjustable price. Confirm the category and tax settings separately. Keep the test product's return page isolated from production.
2. Pass the server-only settings explicitly to `createTestRun` in `scripts/creem-test/checkout.mjs`. Use `CREEM_MODE=test`, `CREEM_TEST_API_KEY`, `CREEM_TEST_PRODUCT_ID` and a separate `CREEM_TEST_WEBHOOK_SECRET`. Keep secrets in the test environment. Do not put them in source, browser variables, output or chat.
3. Use one instance per attempted checkout. Choose `scenario` as `standard` or `full-discount`. Calling `start()` contacts the test API, [validates the product](https://docs.creem.io/api-reference/endpoint/get-product) and [creates a checkout](https://docs.creem.io/api-reference/endpoint/create-checkout). It returns a hosted URL for manual use. Treat the URL as private. If a request times out, reconcile in the test dashboard before starting a new attempt.
4. In a future isolated listener, route [webhook](https://docs.creem.io/code/webhooks) raw Buffer bytes and the creem-signature header to `receive(bytes, signature)` on the same instance. Check the request size before buffering. Reject invalid signatures and failures with non-2xx responses. Do not use redirects as proof of purchase. Only a signed, correlated checkout.completed with a paid recurring order and an active subscription can yield `verified-test-checkout`. Other event types are ignored. The zero-total scenario expects a one-time 100% percentage discount and matching order and discount identifiers. It never creates discounts.
5. Compare the actual test payload with these fixtures before proceeding. The test model deliberately rejects unrecognized payloads. Even a positive receipt only proves the initial checkout in this process. The in-memory duplicate guard does not survive a restart. A durable event store, server-side user binding, lifecycle and refund handling, entitlement verification and a full hosted test are still required for any production use.
