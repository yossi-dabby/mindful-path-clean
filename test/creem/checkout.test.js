import { createHmac, randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { createTestRun } from '../../scripts/creem-test/checkout.mjs';
import { PREMIUM_MONTHLY_PLAN } from '../../src/components/subscription/subscriptionCatalog.js';

const env = {
  CREEM_MODE: 'test',
  CREEM_TEST_API_KEY: 'creem_test_' + randomBytes(10).toString('hex'),
  CREEM_TEST_WEBHOOK_SECRET: randomBytes(24).toString('hex'),
  CREEM_TEST_PRODUCT_ID: 'prod_fixture',
};
const product = {
  id: env.CREEM_TEST_PRODUCT_ID, mode: 'test', status: 'active', price: 999,
  billing_type: 'recurring', billing_period: 'every-month', currency: 'USD',
  recurring_interval: 'month', recurring_interval_count: 1, trial_period_days: null,
  tax_mode: 'exclusive',
};

function setup(scenario = 'standard', productPatch = {}, checkoutPatch = {}) {
  let checkout;
  const fetchImpl = vi.fn(async (_url, options) => {
    if (options.method === 'GET') return Response.json({ ...product, ...productPatch });
    const body = JSON.parse(options.body);
    checkout = {
      id: 'ch_example', mode: 'test', product: body.product_id, request_id: body.request_id,
      status: 'pending', units: body.units, checkout_url: 'https://checkout.creem.io/ch_example',
    };
    return Response.json({ ...checkout, ...checkoutPatch });
  });
  const run = createTestRun({ env, fetchImpl, scenario });
  function delivery() {
    const free = scenario === 'full-discount';
    return {
      id: 'evt_fixture', eventType: 'checkout.completed',
      object: {
        ...checkout, status: 'completed', product: { ...product },
        customer: { mode: 'test', id: 'cust_example' },
        order: {
          id: 'ord_example', mode: 'test', currency: 'USD', status: 'paid', type: 'recurring',
          customer: 'cust_example', product: product.id, amount: 999, sub_total: 999,
          amount_due: free ? 0 : 1099, amount_paid: free ? 0 : 1099, tax_amount: free ? 0 : 100,
          ...(free && { discount_amount: 999, discount: 'dis_review' }),
        },
        subscription: { mode: 'test', id: 'sub_example', customer: 'cust_example', product: product.id, status: 'active' },
        ...(free && { discount: { id: 'dis_review', type: 'percentage', amount: 100, duration: 'once' } }),
      },
    };
  }
  return { run, delivery, fetchImpl };
}

function sign(buffer, key = env.CREEM_TEST_WEBHOOK_SECRET) {
  return createHmac('sha256', key).update(buffer).digest('hex');
}
function send(run, event) {
  const bytes = Buffer.from(JSON.stringify(event, null, 2));
  return run.receive(bytes, sign(bytes));
}

describe('isolated Creem checkout rehearsal', () => {
  it('matches the approved offer and sends no customer details or arbitrary metadata', async () => {
    expect(PREMIUM_MONTHLY_PLAN).toMatchObject({ id: 'premium_monthly', amount: 9.99, currency: 'USD', billingPeriod: 'month' });
    const { run, fetchImpl } = setup();
    const [first, second] = await Promise.all([run.start(), run.start()]);
    expect(first).toBe('https://checkout.creem.io/ch_example');
    expect(second).toBe(first);
    const calls = fetchImpl.mock.calls;
    expect(calls.map(([url]) => url)).toEqual([
      'https://test-api.creem.io/v1/products/prod_fixture', 'https://test-api.creem.io/v1/checkouts',
    ]);
    for (const [, options] of calls) {
      expect(options.redirect).toBe('error');
      expect(options.headers['x-api-key']).toBe(env.CREEM_TEST_API_KEY);
    }
    expect(JSON.parse(calls[1][1].body)).toEqual({ product_id: product.id, request_id: expect.any(String), units: 1 });
  });

  it.each([{ CREEM_MODE: undefined }, { CREEM_MODE: 'live' }, { CREEM_TEST_API_KEY: 'live' },
    { CREEM_TEST_WEBHOOK_SECRET: '' }, { CREEM_TEST_WEBHOOK_SECRET: env.CREEM_TEST_API_KEY },
    { CREEM_TEST_PRODUCT_ID: '../other' }])('refuses unsafe configuration %#', patch => {
    const fetchImpl = vi.fn();
    expect(() => createTestRun({ env: { ...env, ...patch }, fetchImpl, scenario: 'standard' })).toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([{ mode: 'prod' }, { price: 0 }, { price: 1000 }, { currency: 'EUR' }, { trial_period_days: 7 },
    { status: 'archived' }, { recurring_interval_count: 3 }, { billing_type: 'onetime' },
    { billing_period: 'every-year' }, { pay_what_you_want: true }])('checks catalog before POST %#', async patch => {
    const { run, fetchImpl } = setup('standard', patch);
    await expect(run.start()).rejects.toThrow('Unexpected test product');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([{ mode: 'prod' }, { product: 'prod_other' }, { request_id: 'replaced' },
    { units: 2 }, { checkout_url: 'https://checkout.creem.io.invalid/ch_example' },
    { checkout_url: 'http://checkout.creem.io/ch_example' }])('rejects unexpected checkout %#', async patch => {
    const { run, fetchImpl } = setup('standard', {}, patch);
    await expect(run.start()).rejects.toThrow();
    await expect(run.start()).rejects.toThrow();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('verifies the exact bytes with the webhook secret before parsing', async () => {
    const { run, delivery } = setup();
    await run.start();
    const bytes = Buffer.from(JSON.stringify(delivery()));
    expect(() => run.receive(bytes, sign(bytes, env.CREEM_TEST_API_KEY))).toThrow('Invalid signature');
    expect(() => run.receive(Buffer.concat([bytes, Buffer.from(' ')]), sign(bytes))).toThrow('Invalid signature');
    expect(() => run.receive(Buffer.from('{'), sign(bytes))).toThrow('Invalid signature');
    expect(() => run.receive(Buffer.from('{'), sign(Buffer.from('{')))).toThrow('Invalid event JSON');
    expect(() => run.receive(bytes, '')).toThrow('Invalid delivery');
    expect(send(run, { id: 'evt_other', eventType: 'subscription.active' })).toBe('ignored');
  });

  it.each(['standard', 'full-discount'])('accepts one %s receipt even on re-delivery', async scenario => {
    const { run, delivery } = setup(scenario);
    await run.start();
    const event = delivery();
    expect(send(run, event)).toBe('verified-test-checkout');
    expect(send(run, event)).toBe('duplicate');
    event.id = 'evt_redelivered';
    expect(send(run, event)).toBe('duplicate');
    event.object.subscription.id = 'sub_other';
    expect(() => send(run, event)).toThrow('Conflicting');
  });

  it('checks tax-inclusive pricing and rejects an unexplained zero', async () => {
    const { run, delivery } = setup();
    await run.start();
    const event = delivery();
    event.object.product.tax_mode = 'inclusive';
    const order = event.object.order;
    order.amount_paid = order.amount_due = 0;
    expect(() => send(run, event)).toThrow('Unexpected payment amount');
    order.amount_paid = order.amount_due = 999;
    expect(send(run, event)).toBe('verified-test-checkout');
  });

  it('does not mix separate checkout attempts', async () => {
    const one = setup(), two = setup();
    await Promise.all([one.run.start(), two.run.start()]);
    expect(() => send(one.run, two.delivery())).toThrow('Unmatched checkout');
  });

  it.each([
    ['mode', 'prod'], ['order.mode', 'prod'], ['product.mode', 'prod'], ['customer.mode', 'prod'],
    ['subscription.mode', 'prod'], ['id', 'ch_other'], ['status', 'pending'], ['units', 2],
    ['subscription.status', 'trialing'], ['subscription.customer', 'cust_else'], ['order.status', 'unpaid'],
    ['order.currency', 'EUR'], ['order.product', 'prod_else'], ['order.amount', 0], ['order.sub_total', 0],
    ['order.amount_due', 1], ['order.amount_paid', 1], ['order.tax_amount', 1], ['order.discount_amount', 0],
    ['order.discount', 'dis_other'], ['discount.type', 'fixed'], ['discount.duration', 'forever'],
    ['discount.amount', 99], ['discount', null],
  ])('rejects a mismatched %s on a zero checkout', async (path, value) => {
    const { run, delivery } = setup('full-discount');
    await run.start();
    const event = delivery();
    const [first, second] = path.split('.');
    if (second) event.object[first][second] = value;
    else event.object[first] = value;
    expect(() => send(run, event)).toThrow();
    expect(send(run, delivery())).toBe('verified-test-checkout');
  });
});
