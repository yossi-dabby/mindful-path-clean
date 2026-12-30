import type { Paddle, CountryCode, Price } from 'npm:@paddle/paddle-node-sdk@3.13.0';
import { paddleEnabled } from './billingPolicy.ts';
import { countryCode, validCountry, required, settings, type Env, type Mode, type Plan } from './paddleSettings.ts';
import { mirror, resolveAccount, type Store } from './paddleMirror.ts';

type Member = { id: string; email: string; disabled?: boolean | null; mp_adult_policy?: string; mp_account_deletion_pending?: boolean };
type Dependencies = {
  read: Env; sdk: () => { paddle: Paddle; environment: Mode }; store: () => Store;
};
function reply(status: number, data: Record<string, unknown>) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
const error = (status: number, code: string) => reply(status, { error: code });

export async function webhook(request: Request, deps: Dependencies) {
  if (request.method !== 'POST') return error(405, 'POST_REQUIRED');
  if (!paddleEnabled(deps.read)) return error(503, 'BILLING_DISABLED');
  const signature = request.headers.get('paddle-signature');
  if (!signature) return error(401, 'MISSING_SIGNATURE');
  try {
    const { paddle, environment } = deps.sdk();
    const secret = required(deps.read, 'PADDLE_WEBHOOK_SECRET');
    const raw = await request.text();
    // No JSON parsing, privileged data access, or dispatch before verification.
    const event = await paddle.webhooks.unmarshal(raw, secret, signature).catch(() => null);
    if (!event) return error(401, 'INVALID_SIGNATURE');
    await mirror(deps.store(), environment, event);
    return reply(200, { received: true });
  } catch {
    return error(503, 'RETRY_DELIVERY');
  }
}

// Check the original catalog amount in cents, independent of the formatted
// localized total. Automatic currency conversion and applicable tax still apply.
function premiumPrice(plan: Plan, price: Price | null) {
  return price?.id === plan.priceId.month && price.productId === plan.productId &&
    price.status === 'active' && price.billingCycle?.interval === 'month' &&
    price.billingCycle.frequency === 1 && price.trialPeriod === null &&
    price.unitPrice?.amount === '999' && price.unitPrice.currencyCode === 'USD' &&
    price.unitPriceOverrides?.length === 0 &&
    price.quantity?.minimum === 1 && price.quantity.maximum === 1;
}

export async function billing(request: Request, deps: Dependencies & {
  authenticate: () => Promise<Member | null>; otherAccess: (id: string, email: string) => Promise<boolean>;
}) {
  if (request.method !== 'POST') return error(405, 'POST_REQUIRED');
  const member = await deps.authenticate().catch(() => null);
  if (!member?.id || !member.email) return error(401, 'SIGN_IN_REQUIRED');
  if (member.disabled || member.mp_adult_policy !== '2026-11-11' || member.mp_account_deletion_pending !== false) {
    return error(403, 'ACCOUNT_RESTRICTED');
  }
  if (!paddleEnabled(deps.read)) return error(503, 'BILLING_DISABLED');
  const input = await request.json().catch(() => null);
  if (!input || typeof input !== 'object' || Array.isArray(input)) return error(400, 'INVALID_REQUEST');
  if ('customerId' in input || 'customer_id' in input || 'userId' in input || 'email' in input) return error(400, 'UNEXPECTED_IDENTITY');
  let cfg;
  try { cfg = settings(deps.read); } catch { return error(503, 'PADDLE_CONFIGURATION_INVALID'); }
  const { environment, catalog } = cfg;
  const premium = cfg.mode === 'premium' ? catalog[0] : null;
  const country = countryCode(request.headers, deps.read);
  try {
    const db = deps.store();
    const account = await resolveAccount(db, cfg, member.id);
    const state = { canManage: account.canManage, tiers: account.tiers, analytics: account.analytics,
      hasSubscription: account.hasSubscription };
    if (input.action === 'status') return reply(200, state);
    if (input.action === 'config') {
      const blocked = await deps.otherAccess(member.id, member.email);
      if (premium && !blocked && !account.hasSubscription &&
          !premiumPrice(premium, await deps.sdk().paddle.prices.get(premium.priceId.month))) {
        return error(409, 'OFFER_MISMATCH');
      }
      // Paddle.js automatically opens a _ptxn link on initialization.
      // Authorize the reference before returning the browser configuration.
      if (input.resume !== undefined) {
        const start = account.starts.find(s => s.transaction_id === input.resume);
        if (!start || blocked || account.hasSubscription || !/^txn_[a-z0-9]{26}$/.test(input.resume)) {
          return error(403, 'INVALID_PAYMENT_LINK');
        }
        const tx = await deps.sdk().paddle.transactions.get(input.resume);
        if (tx.customerId !== start.customer_id || !['draft','ready'].includes(tx.status) ||
            tx.items.length !== 1 || tx.items[0].price?.id !== start.price_id || tx.items[0].quantity !== 1 ||
            (premium && !premiumPrice(premium, tx.items[0].price)) ||
            !catalog.some(t => t.productId === start.product_id && Object.values(t.priceId).includes(String(start.price_id)))) {
          return error(403, 'INVALID_PAYMENT_LINK');
        }
      }
      return reply(200, { ...state, blocked, mode: cfg.mode, resume: input.resume,
        catalog: catalog.map(t => ({ ...t, analytics: cfg.analytics.includes(t.name) })), token: cfg.token, environment, ...(country && { countryCode: country }) });
    }
    const { paddle } = deps.sdk();
    if (input.action === 'portal') {
      if (!account.canManage || !account.customer || account.customer.email !== member.email ||
          account.customer.customer_id !== account.customerId) return error(403, 'PORTAL_NOT_LINKED');
      const session = await paddle.customerPortalSessions.create(account.customerId, account.subscriptionIds);
      const url = new URL(session.urls.general.overview);
      const host = environment === 'live' ? 'customer-portal.paddle.com' : 'sandbox-customer-portal.paddle.com';
      if (url.protocol !== 'https:' || url.host !== host || url.username || url.password) return error(502, 'INVALID_PORTAL');
      return reply(200, { url: url.href });
    }
    if (input.action !== 'checkout') return error(400, 'INVALID_ACTION');
    if (account.hasSubscription || await deps.otherAccess(member.id, member.email)) return error(409, 'ALREADY_SUBSCRIBED');
    const interval = input.interval;
    if (interval !== 'month' && (premium || interval !== 'year')) return error(400, 'INVALID_INTERVAL');
    if (typeof input.priceId !== 'string' || (input.quantity !== undefined && input.quantity !== 1)) {
      return error(400, 'INVALID_PRICE');
    }
    const tier = catalog.find(t => t.priceId[interval as 'month' | 'year'] === input.priceId);
    if (!tier) return error(400, 'INVALID_PRICE');
    if (premium && !premiumPrice(premium, await paddle.prices.get(premium.priceId.month))) {
      return error(409, 'OFFER_MISMATCH');
    }
    const items = [{ priceId: input.priceId, quantity: 1 }];
    // The IP fallback is resolved in the browser by PricePreview. Revalidate
    // that country and the exact quote with Paddle before reserving a checkout.
    const resolved = country || validCountry(input.countryCode);
    if (!resolved) return error(409, 'LOCATION_REQUIRED');
    const preview = await paddle.pricingPreview.preview({ items, address: { countryCode: resolved as CountryCode } });
    const line = preview.details.lineItems[0];
    if (!line || (premium && line.price.trialPeriod !== null) || line.price.id !== input.priceId || line.price.productId !== tier.productId ||
        line.price.billingCycle?.interval !== interval || line.price.billingCycle?.frequency !== 1 ||
        line.price.status !== 'active' || line.quantity !== 1 || line.formattedTotals.total !== input.formattedTotal ||
        preview.currencyCode !== input.currencyCode) return error(409, 'QUOTE_CHANGED');

    // Never take a Paddle identity from a browser or match an existing buyer by email.
    const customer = account.customerId
      ? await paddle.customers.get(account.customerId)
      : await paddle.customers.create({ email: member.email });
    if (customer.email !== member.email || customer.status !== 'active') return error(409, 'CUSTOMER_MISMATCH');
    if (!account.customerId) {
      // Keep the binding even when transaction creation needs a later retry.
      await db.PaddleBuyer.upsert([{ environment, owner_user_id: member.id, customer_id: customer.id }],
        { key: ['environment', 'owner_user_id', 'customer_id'] });
    }
    const tx = await paddle.transactions.create({ items, customerId: customer.id, currencyCode: preview.currencyCode,
      collectionMode: 'automatic' });
    if ((premium && !premiumPrice(premium, tx.items[0]?.price)) ||
        tx.customerId !== customer.id || tx.items.length !== 1 || tx.items[0].price?.id !== input.priceId ||
        tx.items[0].quantity !== 1 || tx.currencyCode !== preview.currencyCode) return error(502, 'TRANSACTION_MISMATCH');
    await db.PaddleCheckout.upsert([{ environment, owner_user_id: member.id, customer_id: customer.id,
      transaction_id: tx.id, price_id: input.priceId, product_id: tier.productId }], { key: ['environment', 'transaction_id'] });
    return reply(200, { transactionId: tx.id, priceId: input.priceId });
  } catch {
    return error(503, 'BILLING_UNAVAILABLE');
  }
}
