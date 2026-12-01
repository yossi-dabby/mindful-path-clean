# Analytics correction and Paddle connection checkpoint — 2026-12-01

## Shipped behavior

Advanced Analytics now derives its displayed values from the signed-in user's saved records. Fixed mood averages, weekday labels, consistency percentage, emotional change scores and the fabricated seven-day AI forecast are removed. Missing ratings remain unknown, data-loading failures are explicit, and no-data states offer no export.

Mood charts cover 30 calendar days, up to 500 source entries, averaged per recorded day. Best weekdays require two separate recorded dates per weekday; ties are preserved. Journal patterns and before/after comparisons use the latest 50 entries, paired within each entry; they do not claim treatment effectiveness. Exercise totals use UserExerciseProgress merged with the exercise catalog, never shared catalog completion totals. Display caps are disclosed. CSV export contains displayed numeric summaries and pattern labels, not journal free text or account identifiers, and neutralizes spreadsheet formula cells.

Premium UI rejects expired or malformed stored end dates, including trial/grace dates. The analytics page checks the clock every second and refreshes subscription status every 30 seconds/on focus. This is UI enforcement in addition to server-owned Subscription records; it is not evidence of a Paddle lifecycle implementation.

## Validation

- 396 Vitest files / 11,670 tests passed.
- Production build and targeted ESLint passed.
- 10 Chromium UI checks passed: Hebrew/English at 360/768/1440 px, accurate paired data and export, empty records, load failure, clock expiry, closed purchase flow.
- UI checks used synthetic HTTP fixtures in local development, never production user records or real payments.

## Observed Paddle blocker

The Paddle seller dashboard redirects to its email/password login page in the available browser. No signed-in Paddle session was available. Both production app 69504b725a07f5aa75aeaf7d and lab 6b069ae0248018f9306cc187 were inspected for secret names only: neither has Paddle credentials configured. Existing web checkout functions are Stripe-specific. No Paddle purchase, webhook, refund, or cancellation has been executed or certified by this change. No live billing flags were enabled.

The user was asked whether a Paddle seller account already exists for contact@mindful-path.me. Authenticate or complete Paddle registration before creating its sandbox credentials. Do not ask for passwords/API keys in chat; store backend credentials only in Base44 Secrets. Do not write/deploy secret-dependent backend functions until the required secrets exist.

## Remaining integration work after account access

1. Inspect account verification/domain review status; submit the current public product/pricing/terms/privacy/refunds pages and the actual checkout-launch domain as required by Paddle. The support response is not approval.
2. Configure a separate Paddle sandbox with a USD 9.99 monthly product/price, client-side token, backend API key and signed notification destination. Use the existing lab, not production. No real card charge.
3. Implement authenticated checkout creation with a server-owned price, transaction-to-user binding, explicit terms acceptance, and provider verification before granting access. Keep native purchases on the existing RevenueCat flow.
4. Implement signed raw-body webhook verification, replay/idempotency handling, provider-state reconciliation and customer-portal access scoped to the same authenticated user. Cover cancellation at period end, expiry, renewal failure and refund revocation.
5. Execute real sandbox purchase/decline/cancel/renew/refund/duplicate-event tests and verify user-visible entitlement changes. Local tests and prior RevenueCat tests do not substitute for Paddle evidence.
6. Only after Paddle approval and the above checks: configure separate production credentials/products, verify receipt/tax/portal behavior, and deliberately enable web purchasing.

Approved commercial terms: USD 9.99/month; cancellation stops future renewals; Mindful Path's additional full-refund guarantee applies to the first paid web subscription requested within 14 calendar days even if used. Preserve statutory rights and separate native-store policies.

Official documentation entry points read during preparation: https://developer.paddle.com/llms.txt and https://developer.paddle.com/llms/get-started.txt. Re-read current implementation guides when configuring the real account.
