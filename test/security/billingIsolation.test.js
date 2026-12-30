import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import ts from 'typescript';
import * as policy from '../../base44/shared/billingPolicy.ts';

const main = '69504b725a07f5aa75aeaf7d';
const copy = 'a'.repeat(24);
const sample = mode => ['sk', mode, 'fixture'].join('_');

// Run the real entry points with no network, no Deno globals and no account.
function fixture(name, flags) {
  const env = {
    WEB_BILLING_ENABLED: 'true', BASE44_APP_ID: copy, STRIPE_SECRET_KEY: sample('test'),
    STRIPE_PREMIUM_MONTHLY_PRICE_ID: 'fixture', STRIPE_WEBHOOK_SECRET: 'fixture', ...flags,
  };
  const read = vi.fn(key => env[key]);
  const subscription = { filter: vi.fn(async () => []), create: vi.fn(), update: vi.fn() };
  const me = vi.fn(async () => null);
  const client = vi.fn(() => ({ auth: { me }, asServiceRole: { entities: { Subscription: subscription } } }));
  const verify = vi.fn(() => { throw new Error('synthetic invalid signature'); });
  const provider = {
    webhooks: { constructEvent: verify },
    prices: { retrieve: vi.fn() },
    subscriptions: { retrieve: vi.fn() },
    customers: { create: vi.fn(async () => ({ id: 'synthetic' })) },
    checkout: { sessions: { retrieve: vi.fn(), create: vi.fn(async () => ({ id: 'fixture', url: 'https://example.invalid' })) } },
  };
  const stripe = vi.fn(function () { return provider; });
  const imports = {
    'npm:@base44/sdk@0.8.6': { createClientFromRequest: client },
    'npm:stripe': { default: stripe },
    '../../shared/billingPolicy.ts': policy,
  };
  const source = readFileSync('base44/functions/' + name + '/entry.ts', 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  let handler;
  runInNewContext(js, {
    exports: {}, require: key => {
      if (!Object.hasOwn(imports, key)) throw new Error('Unexpected import');
      return imports[key];
    },
    Deno: { env: { get: read }, serve: fn => { handler = fn; } },
    Response, URL, console: { error: vi.fn() },
  });
  const call = (payload = {}) => handler(new Request('https://example.invalid/', {
    method: 'POST', body: JSON.stringify(payload), headers: { 'stripe-signature': 'fixture' },
  }));
  return { call, read, client, stripe, verify, me, subscription, provider };
}

for (const name of ['createCheckoutSession', 'confirmStripeCheckout', 'stripeWebhook']) {
  describe(name + ' server configuration', () => {
    it.each([{ WEB_BILLING_ENABLED: undefined }, { WEB_BILLING_ENABLED: 'false' },
      { WEB_BILLING_ENABLED: 'TRUE' }, { CREEM_TEST_ENABLED: 'true' }, { PADDLE_ENABLED: 'true' },
      { BASE44_APP_ID: undefined }, { BASE44_APP_ID: 'invalid' }])(
      'stops before credential reads when disabled or ambiguous %j', async flags => {
        const h = fixture(name, flags);
        expect((await h.call()).status).toBe(503);
        expect(h.read).not.toHaveBeenCalledWith('STRIPE_SECRET_KEY');
        expect(h.read).not.toHaveBeenCalledWith('STRIPE_WEBHOOK_SECRET');
        expect(h.client).not.toHaveBeenCalled();
        expect(h.stripe).not.toHaveBeenCalled();
      });
    it.each([{ STRIPE_SECRET_KEY: undefined }, { STRIPE_SECRET_KEY: ' ' },
      { BASE44_APP_ID: main }, { STRIPE_SECRET_KEY: sample('live') }])(
      'rejects missing and cross-environment credentials %j', async flags => {
        const h = fixture(name, flags);
        expect((await h.call()).status).toBe(503);
        expect(h.client).not.toHaveBeenCalled();
        expect(h.stripe).not.toHaveBeenCalled();
      });
    it.each([[copy, 'test'], [main, 'live']])('still checks the caller in the matching app %s', async (app, mode) => {
      const h = fixture(name, { BASE44_APP_ID: app, STRIPE_SECRET_KEY: sample(mode) });
      const result = await h.call();
      if (name === 'stripeWebhook') {
        expect(result.status).toBe(400);
        expect(h.verify).toHaveBeenCalledTimes(1);
        expect(h.client).not.toHaveBeenCalled();
      } else {
        expect(result.status).toBe(401);
        expect(h.client).toHaveBeenCalledTimes(1);
        expect(h.stripe).not.toHaveBeenCalled();
      }
    });
  });
}

const user = { id: 'user', email: 'member@example.invalid' };
const checkout = { planId: 'premium_monthly', successUrl: 'https://app.mindful-path.me/',
  cancelUrl: 'https://app.mindful-path.me/' };
const price = { active: true, type: 'recurring', unit_amount: 999, currency: 'usd', recurring: { interval: 'month' } };
it.each([true, undefined])('rejects a webhook from the wrong or unknown mode before opening storage (%s)', async livemode => {
  const h = fixture('stripeWebhook');
  h.verify.mockReturnValueOnce({ livemode, type: 'customer.subscription.updated' });
  expect((await h.call()).status).toBe(400);
  expect(h.verify).toHaveBeenCalledOnce();
  expect(h.client).not.toHaveBeenCalled();
});

it('refuses a live price in a copy before subscribing or creating a customer', async () => {
  const h = fixture('createCheckoutSession');
  h.me.mockResolvedValue(user);
  h.provider.prices.retrieve.mockResolvedValue({ ...price, livemode: true });
  expect((await h.call(checkout)).status).toBe(503);
  expect(h.subscription.filter).not.toHaveBeenCalled();
  expect(h.provider.customers.create).not.toHaveBeenCalled();
  expect(h.provider.checkout.sessions.create).not.toHaveBeenCalled();
});

it.each([[main, 'live', 'production'], [copy, 'test', 'sandbox']])(
  'stores the verified price environment on an enabled checkout (%s)', async (app, mode, environment) => {
    const h = fixture('createCheckoutSession', { BASE44_APP_ID: app, STRIPE_SECRET_KEY: ['rk', mode, 'fixture'].join('_') });
    h.me.mockResolvedValue(user);
    h.provider.prices.retrieve.mockResolvedValue({ ...price, livemode: mode === 'live' });
    expect((await h.call(checkout)).status).toBe(200);
    expect(h.subscription.create).toHaveBeenCalledWith(expect.objectContaining({ environment, entitlement_active: false }));
    expect(h.provider.checkout.sessions.create).toHaveBeenCalledOnce();
  });

it.each([[true,false], [false,true], [false,false]])(
  'requires a matching session and subscription before activation (%s, %s)', async (sessionLive, subscriptionLive) => {
    const h = fixture('confirmStripeCheckout');
    h.me.mockResolvedValue(user);
    h.provider.checkout.sessions.retrieve.mockResolvedValue({ livemode: sessionLive, client_reference_id: user.id,
      metadata: { plan_id: checkout.planId }, status: 'complete', subscription: 'fixture' });
    h.provider.subscriptions.retrieve.mockResolvedValue({ livemode: subscriptionLive, status: 'active', id: 'fixture' });
    const accepted = !sessionLive && !subscriptionLive;
    expect((await h.call({ sessionId: 'cs_test_fixture' })).status).toBe(accepted ? 200 : 409);
    expect(h.provider.subscriptions.retrieve).toHaveBeenCalledTimes(sessionLive ? 0 : 1);
    expect(h.subscription.create).toHaveBeenCalledTimes(accepted ? 1 : 0);
    expect(h.subscription.update).not.toHaveBeenCalled();
  });
