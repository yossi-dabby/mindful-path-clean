// Isolated operator rehearsal. No application route, user lookup or entitlement writes.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const API = 'https://test-api.creem.io/v1';
const CHECKOUT_HOSTS = new Set(['checkout.creem.io', 'creem.io', 'www.creem.io', 'test.creem.io']);
const PRICE = 999;

function requireMatch(condition, reason) {
  if (!condition) throw new Error(reason);
}

function identifier(value, prefix) {
  return typeof value === 'string' && value.startsWith(prefix + '_') &&
    /^[a-z]+_[a-zA-Z0-9_-]{1,120}$/.test(value);
}

function checkProduct(product, productId) {
  requireMatch(product?.mode === 'test' && product.id === productId &&
    product.status === 'active' && product.billing_type === 'recurring' &&
    product.billing_period === 'every-month' && product.price === PRICE &&
    product.currency === 'USD' && (product.recurring_interval ?? 'month') === 'month' &&
    (product.recurring_interval_count ?? 1) === 1 && (product.trial_period_days ?? 0) === 0 &&
    (product.pay_what_you_want ?? false) === false, 'Unexpected test product');
}

function readEvent(bytes, signature, secret) {
  requireMatch(Buffer.isBuffer(bytes) && bytes.length <= 262144 &&
    typeof signature === 'string' && /^[a-f0-9]{64}$/i.test(signature), 'Invalid delivery');
  const expected = createHmac('sha256', secret).update(bytes).digest();
  requireMatch(timingSafeEqual(expected, Buffer.from(signature, 'hex')), 'Invalid signature');
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Error('Invalid event JSON');
  }
}

function checkTotals(checkout, scenario) {
  const { product, order, discount } = checkout;
  requireMatch(order.currency === 'USD' && order.amount === PRICE && order.sub_total === PRICE &&
    Number.isSafeInteger(order.tax_amount) && order.tax_amount >= 0 &&
    order.amount_paid === order.amount_due, 'Inconsistent order');
  if (scenario === 'full-discount') {
    requireMatch(order.amount_paid === 0 && order.tax_amount === 0 &&
      order.discount_amount === PRICE && identifier(order.discount, 'dis') &&
      order.discount === discount?.id && discount.type === 'percentage' &&
      discount.amount === 100 && discount.duration === 'once', 'Unconfirmed full discount');
  } else {
    requireMatch(['inclusive', 'exclusive'].includes(product.tax_mode) &&
      !discount && !order.discount && (order.discount_amount ?? 0) === 0 &&
      Number.isSafeInteger(order.amount_paid) &&
      order.amount_paid === PRICE + (product.tax_mode === 'exclusive' ? order.tax_amount : 0),
    'Unexpected payment amount');
  }
}

// One instance per checkout. Losing this state requires manual reconciliation.
// No code runs on import. The test key can only be sent to the fixed test origin.
export function createTestRun({ env, scenario, fetchImpl = fetch }) {
  const { CREEM_MODE: mode, CREEM_TEST_API_KEY: key, CREEM_TEST_PRODUCT_ID: productId,
    CREEM_TEST_WEBHOOK_SECRET: secret } = env ?? {};
  requireMatch(mode === 'test' && typeof key === 'string' && /^creem_test_\S+$/.test(key) &&
    identifier(productId, 'prod') && typeof secret === 'string' && secret.trim().length >= 16 &&
    secret !== key, 'Test settings required');
  requireMatch(['standard', 'full-discount'].includes(scenario), 'Choose a test scenario');
  const requestId = randomUUID();
  let attempt, checkoutId, receipt;

  async function request(path, body) {
    const response = await fetchImpl(API + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'x-api-key': key, 'content-type': 'application/json' },
      redirect: 'error', signal: AbortSignal.timeout(10000),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    requireMatch(response.ok, 'Test API request failed');
    return response.json();
  }

  async function begin() {
    checkProduct(await request('/products/' + productId), productId);
    const result = await request('/checkouts', {
      product_id: productId, units: 1, request_id: requestId,
    });
    requireMatch(result?.mode === 'test' && identifier(result.id, 'ch') &&
      result.request_id === requestId && result.units === 1 &&
      (result.product?.id ?? result.product) === productId &&
      (result.trial_period_days ?? 0) === 0 && result.custom_price == null &&
      typeof result.checkout_url === 'string', 'Unexpected checkout');
    const url = new URL(result.checkout_url);
    requireMatch(url.protocol === 'https:' && !url.username && !url.password &&
      !url.port && CHECKOUT_HOSTS.has(url.hostname), 'Unexpected checkout origin');
    checkoutId = result.id;
    return url.href;
  }

  function receive(rawBytes, signature) {
    const event = readEvent(rawBytes, signature, secret);
    requireMatch(identifier(event?.id, 'evt'), 'Invalid event');
    if (event.eventType !== 'checkout.completed') return 'ignored';
    const checkout = event.object;
    requireMatch(checkoutId && checkout?.id === checkoutId && checkout.request_id === requestId &&
      checkout.mode === 'test' && checkout.status === 'completed' && checkout.units === 1 &&
      checkout.custom_price == null && (checkout.trial_period_days ?? 0) === 0, 'Unmatched checkout');
    checkProduct(checkout.product, productId);
    const { order, customer, subscription } = checkout;
    requireMatch(customer?.mode === 'test' && identifier(customer.id, 'cust') &&
      order?.mode === 'test' && identifier(order.id, 'ord') && order.customer === customer.id &&
      order.product === productId && order.type === 'recurring' && order.status === 'paid' &&
      subscription?.mode === 'test' && identifier(subscription.id, 'sub') &&
      subscription.customer === customer.id && subscription.product === productId &&
      subscription.status === 'active', 'Unmatched order or subscription');
    checkTotals(checkout, scenario);
    if (receipt) {
      requireMatch(order.id === receipt.order && subscription.id === receipt.subscription &&
        customer.id === receipt.customer, 'Conflicting delivery');
      return 'duplicate';
    }
    receipt = { order: order.id, subscription: subscription.id, customer: customer.id };
    return 'verified-test-checkout';
  }

  return Object.freeze({ start: () => (attempt ??= begin()), receive });
}
