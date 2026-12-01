# Mindful Path: public subscription information — owner review

Status: draft, not published. Prepared 1 December 2026.

## What changes

Adds anonymous, server-rendered `/pricing` and `/refunds` pages in all seven existing languages, links them from every public information page, and expands About with actual product activities and account requirements. Adds policy links to the app paywall and removes unsupported unlimited-use, five-therapy-session, priority-support and automatic-trial claims from the effective settings copy. Existing privacy disclosures and billing flags are preserved.

The draft is visibly marked as a proposal and contains no payment form, checkout script or purchase button. It does not claim that Paddle has approved the app.

## Proposed commercial decisions

- One monthly Premium subscription: USD 9.99, using the existing reference catalog amount. This is a proposal, not newly verified owner approval or an estimate of profitability. Taxes, final currency and total must be shown before purchase; store prices may differ.
- No annual commitment and no automatic free trial at launch.
- Automatic monthly renewal; cancellation before renewal stops the next payment, with access continuing to the paid-through date unless a refund ends access sooner.
- Additional Mindful Path guarantee: refund the first paid web subscription when requested within 14 calendar days, even after use. Subsequent renewals do not automatically create prorated refunds. Mandatory rights and more favorable payment-provider terms always take precedence.
- Store purchases follow the relevant store's cancellation/refund route. Uninstalling or deleting an account does not cancel a store subscription.
- No promise of human therapy, unlimited AI or priority support. Premium description is limited to the actual mood/energy, journal-pattern and exercise-activity views in `AdvancedAnalytics.jsx`.

Price and the voluntary refund commitment require owner approval before publication as an offer. The refund wording is our proposed policy, not a statement that Paddle guarantees a refund for every customer.

## Comparable apps and primary sources

Read directly on 1 December 2026. Search service was unavailable; the official pages themselves returned HTTP 200. No competitor text was copied into our policy.

| Reference | Finding relevant to our page |
| --- | --- |
| [Headspace subscriptions](https://www.headspace.com/subscriptions) and [terms](https://www.headspace.com/terms-and-conditions) | Shows included content and renewal terms; cancellation before renewal preserves the current paid period. Refunds and store billing have separate rules. The site also markets distinct human services; we do not claim those services. |
| [Calm terms](https://www.calm.com/en/terms) | Separates recurring subscriptions, cancellation, paid access duration and refunds. Direct-web and app-store cancellation routes differ. |
| [Paddle domain review](https://www.paddle.com/help/start/account-verification/what-is-domain-verification) | Requires HTTPS, clear product description, price, purchased deliverables, accessible terms/privacy/refunds, and business identity. Pricing screenshots can be supplied when pricing is not yet live. |
| [Paddle buyer terms](https://www.paddle.com/legal/checkout-buyer-terms) and [refund policy](https://www.paddle.com/legal/refund-policy) | Renewal and cancellation rules, statutory protections, defect claims and discretionary refunds are distinct. A request within 14 days is not universally a guaranteed refund under Paddle's own discretionary policy. Supplier policies can provide additional rights. |

Wysa was attempted but its terms endpoint returned an error; no claim in this proposal relies on it. Competitor sale prices vary and were not used to claim a market-average price or optimal margin.

## Remaining launch gates

1. Owner approves the price, voluntary refund guarantee and described Premium scope; replace the draft wording with the approved offer consistently in all languages. Set a real effective date when the approved policy takes effect.
2. Existing web code uses Stripe Checkout (`webBilling.js` and associated functions), not Paddle. Implement and test Paddle separately before enabling any web purchases. Do not enable existing Stripe flags as a shortcut.
3. Configure the actual product, taxes, receipt/customer-portal links and cancellation/refund handling. Validate purchase, renewal, cancellation, expiration, refund and duplicate webhook behavior in sandbox. Prior RevenueCat lab tests do not prove Paddle integration.
4. Review remaining placeholder analytics before selling access. `AdvancedAnalytics.jsx` still contains fixed example values and an export button without an export handler. Those are not advertised in this proposal; they remain a release issue, not a verified personal assessment or deliverable.
5. Preserve and resolve the existing Base44 provider privacy/deletion disclosures through the established separate provider workflow. Marketing copy does not resolve provider obligations.
6. Submit the live website and the domain that will actually launch checkout to Paddle after readiness checks. Neither publication nor this checklist constitutes Paddle approval.

## Validation

Local validation: lint passed; production build passed; 60 focused checks passed; full Vitest suite passed (395 files, 11,646 tests). Anonymous HTTP tests cover all seven languages, HEAD/POST handling, navigation, draft notices and absence of payment forms/scripts. Visual browser checks could not run: the Playwright browser download was blocked and the installed Chromium launcher has no executable. Visual mobile/RTL review remains pending. No live purchases, production configuration changes, account changes, messages to support, or Paddle submission are part of this change.
