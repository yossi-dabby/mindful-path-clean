# Mindful Path Premium on Creem Test Mode

This change prepares a private rehearsal of the web paywall in the main application codebase. It does not deploy a store, configure a provider, migrate subscriptions or turn on live billing. Production stays on its current provider settings. There is no live Creem API path.

## What was actually tested

On 28 December 2026 the separate Billing Sandbox used Creem's hosted test checkout for one USD 9.99 monthly Premium unit. A single redemption of a one-time 100% discount reduced the first payment to USD 0.00. Creem recorded a paid order and an active subscription. The initial webhook failed closed. After correcting the invoice mapping, the same checkout and subscription events were resent from Creem. The lab opened a report with seven fictional days. Canceling immediately in the dashboard revoked the grant by webhook. A subsequent protected request returned no report.

This is the expected shape of the zero invoice. The order has a 999-cent subtotal and discount, no tax, and zero due and paid. The linked invoice can have a null customer and an invoice-level discount of zero. Verify the order's customer against both checkout and subscription, the one-time discount against the order, and the transaction ID against both subscription and order. A zero total alone never grants access.

The app code in this branch uses mocked provider and storage responses in tests. Its endpoints have not received the lab's deliveries.

## Private rehearsal prerequisites

1. Use a separate, invitation-only Base44 test copy with fictional data and an isolated app ID. Never point the test copy to production data. Use a verified test account through normal sign-in, consent and age gates. Keep the deployed production app and the existing lab unchanged.
2. Configure the copy only after owner approval. The public build flags are VITE_SUBSCRIPTIONS_ENABLED=true, VITE_WEB_BILLING_ENABLED=true and VITE_CREEM_TEST_ENABLED=true. Set VITE_PADDLE_ENABLED=false. The Creem path rejects native platforms. Keep existing native and Stripe settings in production untouched.
3. On the test copy server set CREEM_MODE=test and CREEM_TEST_ENABLED=true. Set WEB_BILLING_ENABLED=false to close the Stripe checkout route in this copy, and PADDLE_ENABLED=false. CREEM_TEST_APP_ID must match the platform's BASE44_APP_ID. The production ID is denied. Set CREEM_TEST_RETURN_ORIGIN to the copy's HTTPS Base44 app origin without a trailing slash. Set CREEM_TEST_USER_ID to the sole approved tester. Set CREEM_TEST_PRODUCT_ID to the fixed USD 9.99 monthly test product with no trial.
4. Use only server-side vault entries on that copy for a dedicated CREEM_TEST_API_KEY and CREEM_TEST_WEBHOOK_SECRET. Do not move lab secrets. Configure a separate [Test Mode](https://docs.creem.io/getting-started/test-mode) endpoint for the deployed creemTestWebhook function using its Base44 URL. Verify Creem can deliver a signed raw request without opening up the private app. If delivery cannot reach the function, stop. Never disable app access controls.
5. Select checkout.completed, subscription.active, subscription.paid, subscription.scheduled_cancel, subscription.canceled, subscription.update, subscription.paused, subscription.past_due, subscription.unpaid, subscription.expired, refund.created and dispute.created. Automatic retries can repeat an event ID. A [manual resend](https://docs.creem.io/code/webhooks) can have a new ID. The handler rereads Creem state and uses revision-checked writes.
6. Verify the test checkout through Settings or Advanced Analytics. Check the Test Mode banner, the expected product and the final total. Use Creem's test data only. Confirm a signed purchase grants access, refreshing the return URL cannot grant it, cancellation revokes the report and unrelated users cannot read the test table. The new table denies every direct client operation. No production Subscription records are written.

## Boundaries and rollback

The copy allows one first-period checkout per tester. A pending checkout can resume. On ambiguous creation or concurrent conflicting intents inspect the provider record before taking further action. Never blindly retry a purchase. A refund or dispute locks the test entitlement for review. A test cancellation does not cancel any other provider's plan.

To stop a rehearsal, cancel any active test subscription from Creem Test Mode, confirm the cancellation reached the copy, then switch off both Creem test flags and rebuild the copy. Keep audit records. The lab remains separate.

Before considering live rollout, review the schema and external webhook reachability, validate actual delivery on the copy, handle later paid renewals, provide customer self-service and reconcile existing subscriptions. Revisit native billing, business verification, product tax and checkout settings with the owner. This branch cannot be switched to Live by supplying a live key.


## Turn off renewal in the test copy

Open Settings → Subscription for the verified test account. Verify the test notice, support address and date shown in the confirmation. Choose to keep renewal and check that no change occurs. Then confirm cancellation. The server accepts only the action, resolves the customer's signed first-period order and subscription, and asks the Test Mode API to stop renewal at the end of the period. There is no immediate cancellation or refund in this flow.

An acknowledged request alone is inconclusive. Verify the scheduled state from Creem and the refreshed membership, the signed scheduled-cancel event, continued access until the displayed end, and loss of access at expiry. If a request is ambiguous, inspect that subscription in Test Mode before taking any further action. A pending request prevents a blind second write. Record signed revocation and a denied report separately. Use a different test fixture for refunds. The original billing lab's immediate dashboard cancellation does not cover this in-app flow.
