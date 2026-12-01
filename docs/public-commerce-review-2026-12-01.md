# Mindful Path: public subscription information — approved launch offer

Status: owner approved the USD 9.99 monthly price and the proposed 14-day first-web-purchase refund guarantee on 1 December 2026. Publication does not enable purchasing.

## What changes

Adds anonymous, server-rendered `/pricing` and `/refunds` pages in all seven existing languages, links them from every public information page, and expands About with actual product activities and account requirements. Adds policy links to the app paywall and removes unsupported unlimited-use, five-therapy-session, priority-support and automatic-trial claims from the effective settings copy. Existing privacy disclosures and billing flags are preserved.

The pages explicitly say subscriptions are not open for purchase. There is no payment form, checkout script or purchase button, and no claim that Paddle has approved the app. Approved refund/cancellation terms are also included in Terms of Use, dated 2026-12-01.

## Approved commercial offer

- One monthly Premium subscription: USD 9.99, using the existing reference catalog amount. The owner approved this amount; it is not an estimate of profitability. Taxes, final currency and total must be shown before purchase; store prices may differ.
- No annual commitment and no automatic free trial at launch.
- Automatic monthly renewal; cancellation before renewal stops the next payment, with access continuing to the paid-through date unless a refund ends access sooner.
- Additional Mindful Path guarantee: refund the first paid web subscription when requested within 14 calendar days, even after use. Subsequent renewals do not automatically create prorated refunds. Mandatory rights and more favorable payment-provider terms always take precedence.
- Store purchases follow the relevant store's cancellation/refund route. Uninstalling or deleting an account does not cancel a store subscription.
- No promise of human therapy, unlimited AI or priority support. Premium description is limited to the actual mood/energy, journal-pattern and exercise-activity views in `AdvancedAnalytics.jsx`.

The user expressly confirmed the USD 9.99 monthly price and 14-day refund proposal. The additional refund guarantee is a Mindful Path commitment, not a claim that Paddle guarantees every refund.

## Comparable apps and primary sources

Read directly on 1 December 2026. Search service was unavailable; the official pages themselves returned HTTP 200. No competitor text was copied into our policy.

| Reference | Finding relevant to our page |
| --- | --- |
| [Headspace subscriptions](https://www.headspace.com/subscriptions) and [terms](https://www.headspace.com/terms-and-conditions) | Shows included content and renewal terms; cancellation before renewal preserves the current paid period. Refunds and store billing have separate rules. The site also markets distinct human services; we do not claim those services. |
| [Calm terms](https://www.calm.com/en/terms) | Separates recurring subscriptions, cancellation, paid access duration and refunds. Direct-web and app-store cancellation routes differ. |
| [Paddle domain review](https://www.paddle.com/help/start/account-verification/what-is-domain-verification) | Requires HTTPS, clear product description, price, purchased deliverables, accessible terms/privacy/refunds, and business identity. Pricing screenshots can be supplied when pricing is not yet live. |
| [Paddle buyer terms](https://www.paddle.com/legal/checkout-buyer-terms) and [refund policy](https://www.paddle.com/legal/refund-policy) | Renewal and cancellation rules, statutory protections, defect claims and discretionary refunds are distinct. A request within 14 days is not universally a guaranteed refund under Paddle's own discretionary policy. Supplier policies can provide additional rights. |

Wysa was attempted but its terms endpoint returned an error; no claim in this offer relies on it. Competitor sale prices vary and were not used to claim a market-average price or optimal margin.

## Remaining launch gates

1. Commercial approval is complete; publication date for the offer and refund terms is 2026-12-01. Purchases remain unavailable until the remaining launch gates are complete.
2. Existing web code uses Stripe Checkout (`webBilling.js` and associated functions), not Paddle. Implement and test Paddle separately before enabling any web purchases. Do not enable existing Stripe flags as a shortcut.
3. Configure the actual product, taxes, receipt/customer-portal links and cancellation/refund handling. Validate purchase, renewal, cancellation, expiration, refund and duplicate webhook behavior in sandbox. Prior RevenueCat lab tests do not prove Paddle integration.
4. Review remaining placeholder analytics before selling access. `AdvancedAnalytics.jsx` still contains fixed example values and an export button without an export handler. Those are not advertised in this offer; they remain a release issue, not a verified personal assessment or deliverable.
5. Preserve and resolve the existing Base44 provider privacy/deletion disclosures through the established separate provider workflow. Marketing copy does not resolve provider obligations.
6. Submit the live website and the domain that will actually launch checkout to Paddle after readiness checks. Neither publication nor this checklist constitutes Paddle approval.

## Validation

Local validation after owner approval: lint and production build passed; 60 focused checks passed; full Vitest suite passed (395 files, 11,646 tests). Anonymous HTTP tests cover all seven languages, HEAD/POST handling, navigation, approved policy text and absence of payment forms/scripts. Chromium verified About, Pricing, Refunds and Terms in Hebrew and English at widths 360, 768 and 1440: 24 checks passed, no horizontal overflow, refund navigation works with JavaScript disabled. Hebrew desktop and mobile screenshots were visually inspected internally.

Only the public information/code deployment is authorized in this change. No live purchases, billing configuration changes, account changes, support messages or Paddle submission are included. Confirm the successful Railway deployment and live anonymous page responses before reporting publication.
