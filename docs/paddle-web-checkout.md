# Paddle web checkout and provisioning

**Release status** — opt-in implementation. No production activation or live purchase is part of this change. Keep both flags disabled on the public build until review. The public terms currently describe one Premium monthly offer. A three-tier annual and monthly catalog requires owner-approved pricing, feature entitlements, tax classification, trial terms and aligned disclosures before launch. No catalog or pricing values in tests constitute such approval.

## Surfaces and controls

* The web app reserves /plans, /billing and /welcome behind its existing account and age gates. Only the installed web application on https://app.mindful-path.me can initialize production checkout. Native builds retain their existing purchase path. Public information and protected media routing remain unchanged.
* The server reads the settings in .env.example. Keep PADDLE_API_KEY and PADDLE_WEBHOOK_SECRET in Base44 backend secrets only. Never use a VITE_ prefix for either value. Reuse the existing client token in PADDLE_CLIENT_TOKEN. This public client credential and the catalog are returned to the authenticated browser. No default environment is selected by code. Set PADDLE_ENVIRONMENT explicitly to live or sandbox in separate projects.
* Set PADDLE_COUNTRY_HEADER only if the trusted edge overwrites it. Unset or unrecognized values omit the address from Paddle.js. Country is a pricing hint. Paddle determines tax and the buyer's final total. A missing resolved location or a mismatched quote stops checkout.
* Map Starter, Pro and Advanced to three provider products and six distinct monthly and annual recurring price IDs. Configure quantity one and confirm each billing interval. Set PADDLE_ANALYTICS_TIERS to an explicit comma-separated subset of these names or none. No new entitlement beyond the existing premium analytics feature is assumed. Set different benefits only after product approval.
* Provision the five service-only entities from base44/entities/Paddle*.jsonc. Verify that an ordinary member cannot list, read or write them. Deploy paddleBilling and paddleWebhook with their shared modules. Verify the Base44 runtime supports the pinned SDK and service-role upsert. The project uses a separate existing Stripe/RevenueCat subscription model. Review billing record retention and account deletion obligations before launch.
* Browser requests use the authenticated Base44 session. Checkout validates an allowed price, interval, quantity and total against a fresh Paddle quote. The authenticated member's email is used for the Paddle customer. A transaction is bound server-side to that member before the browser receives the ID. Never associate an existing provider customer to a member on the strength of a matching email alone. Existing unlinked buyers, conflicting bindings or a changed email need verified reconciliation.
* The server runs the SDK signature verifier against the untouched request bytes as UTF-8 text. Secret mismatch or invalid signature receives a non-success response. Store failures return 503 for retry. Immutable customer, subscription and completed-transaction versions use environment, Paddle object ID and event ID as the upsert key. Read the latest by signed occurrence time. Concurrent duplicate deliveries cannot award duplicate benefits. Conflicting simultaneous events fail closed. Base44 does not promise transactional uniqueness of concurrent upserts.
* Only a signed initial subscription event or a completed transaction linked to the authenticated checkout can establish a subscription. The latest status determines entitlement. Active and trialing grant the matched plan, including when cancellation or pause is scheduled. Paused, past due, canceled or unrecognized status denies Paddle benefits. No positive-amount check is used. Returning to /welcome does not grant access.
* The signed-in account can request a short-lived portal session only for its own linked billing customer. The portal destination is restricted to the expected Paddle portal host. Never store portal URLs or include them in logs.
* This first implementation bounds reconciliation to 100 checkout bindings per member and reads state per transaction. Before wider rollout measure latency and project usage and add a compact projection if needed. Treat competing checkouts and delayed event processing as cases for supervised sandbox testing. Do not activate for production if any check below fails.

## Provisioning checklist

1. In a separate sandbox project configure the sandbox catalog, credentials, approved product rules and the two feature flags. Keep the production application and database separate. Confirm the actual Base44 function URL in the dashboard. Verify that external POSTs to the webhook reach signature verification without interactive login. Never relax sign-in for the application itself.
2. Under Events → Notifications configure the HTTPS endpoint for paddleWebhook, with the correct signing secret. Subscribe to customer.created, customer.updated, transaction.completed, subscription.created, subscription.updated, subscription.canceled, subscription.activated, subscription.trialing, subscription.paused, subscription.resumed and subscription.past_due. Verify actual deliveries sign successfully. Preserve the destination, secrets, products, prices and all customer, transaction and subscription records.
3. Under Checkout → Checkout settings select the approved checkout URL for that environment. The intended Live URL is https://app.mindful-path.me/plans. Verify the actual deployment before setting it. A public marketing page without the checkout component cannot serve as the default link.
4. Confirm the full sandbox checkout with the official test method, redirect, webhook response, stored versions, plan access, portal, upgrade, scheduled change and cancellation. Test invalid signatures, nonmember access, overlapping requests, a duplicate event and an older event arriving after cancellation.
5. Before Live, require approved domain, completed onboarding verification, matching live catalog and credentials, reviewed subscription disclosures and explicit owner signoff. Check the overlay without paying. Never use a personal card on behalf of the owner. For a later owner-authorized zero-cost test use a restricted one-use 100 percent discount and check for a zero final total. The owner completes checkout. Verify the transaction, webhook response, mirrors and entitlements, upgrade with do_not_bill, schedule cancellation and then confirm immediate cancellation. Archive only that test discount. Do not offer a refund workflow unless explicitly chosen.

## Local verification

Use Node 24, npm ci and the following commands in an isolated checkout with no real credentials.

```sh
npx vitest run test/paddle test/security/finalAcceptanceNativeBilling.test.js test/utils/{personalAnalytics,stripeWebhookIdempotency,subscriptionReadiness,androidNativeArchitecture,iosNativeArchitecture}.test.js --maxWorkers=2
VITE_BASE44_APP_ID=test-app-123 VITE_PADDLE_ENABLED=true npm run build
npx playwright test -c playwright.paddle.config.ts
```

The browser suite intercepts Base44 and Paddle traffic. It tests the actual page and SDK wrapper with a simulated remote script. Test prices are fictitious. The webhook suite signs synthetic payloads locally and uses the official verification SDK with a memory store. Neither suite certifies provider connectivity or approval.

## References

- [Paddle checkout](https://developer.paddle.com/paddlejs/methods/paddle-checkout-open/)
- [Pricing preview](https://developer.paddle.com/paddlejs/methods/paddle-pricepreview/)
- [Signature verification](https://developer.paddle.com/webhooks/signature-verification/)
- [Customer portal sessions](https://developer.paddle.com/api-reference/customer-portal-sessions/create-customer-portal-session/)
- [Going live](https://developer.paddle.com/build/go-live-checklist/)
