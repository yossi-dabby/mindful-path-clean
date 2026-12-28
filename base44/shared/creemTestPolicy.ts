// Server only. One Premium monthly checkout in a separate test copy of the app.
export type Read = (key: string) => string | undefined;
export type Intent = {
  id: string; owner_user_id: string; product_id: string; request_id: string;
  checkout_id?: string; subscription_id?: string; customer_id?: string; order_id?: string;
  transaction_id?: string; state: string; checkout_signed?: boolean; blocked?: boolean;
  revision: number; event_ids?: string[]; period_end?: string; verified_at?: string;
};
export type Data = Record<string, unknown>;
export function check(value: unknown): asserts value {
  if (!value) throw new Error('CREEM_TEST_UNVERIFIED');
}
export function record(value: unknown): Data {
  check(value && typeof value === 'object' && !Array.isArray(value));
  return value as Data;
}
export function id(value: unknown): string {
  const key = typeof value === 'string' ? value : (value as Data | null)?.id;
  return typeof key === 'string' ? key : '';
}

export function configuration(read: Read) {
  const app = read('BASE44_APP_ID');
  const tester = read('CREEM_TEST_USER_ID');
  const product = read('CREEM_TEST_PRODUCT_ID');
  const origin = read('CREEM_TEST_RETURN_ORIGIN');
  const key = read('CREEM_TEST_API_KEY');
  const secret = read('CREEM_TEST_WEBHOOK_SECRET');
  check(read('CREEM_TEST_ENABLED') === 'true' && read('CREEM_MODE') === 'test' &&
    read('WEB_BILLING_ENABLED') === 'false' && read('PADDLE_ENABLED') !== 'true');
  check(app && /^[a-f0-9]{24}$/.test(app) && app !== '69504b725a07f5aa75aeaf7d' &&
    app === read('CREEM_TEST_APP_ID') && tester && /^[a-f0-9]{24}$/.test(tester));
  check(product && /^prod_[a-zA-Z0-9]+$/.test(product) && key && /^creem_test_\S+$/.test(key) &&
    secret && secret.length >= 16 && secret !== key);
  check(origin && /^https:\/\/[a-z0-9-]+\.base44\.app$/.test(origin) &&
    new URL(origin).hostname.endsWith('-' + app.slice(-8) + '.base44.app'));
  return { product, tester, key, secret, origin };
}

export function productCheck(p: Data, product: string) {
  check(p.id === product && p.mode === 'test' && p.status === 'active' &&
    p.billing_type === 'recurring' && p.billing_period === 'every-month' &&
    p.currency === 'USD' && p.price === 999 && !p.trial_period_days && !p.free_trial_days &&
    !p.pay_what_you_want && (p.recurring_interval_count ?? 1) === 1);
}
export function checkoutCheck(c: Data, row: Intent) {
  check(typeof c.id === 'string' && /^ch_[\w-]+$/.test(c.id) && c.mode === 'test' &&
    (!row.checkout_id || c.id === row.checkout_id) && id(c.product) === row.product_id &&
    c.request_id === row.request_id && (c.units ?? 1) === 1 && (c.custom_price ?? 999) === 999 &&
    !c.trial_period_days);
}
export function hostedUrl(c: Data, row: Intent) {
  checkoutCheck(c, row);
  const url = new URL(String(c.checkout_url));
  check(c.status === 'pending' && ['https://creem.io', 'https://www.creem.io'].includes(url.origin) &&
    !url.username && !url.password && url.pathname === '/test/checkout/' + row.product_id + '/' + c.id);
  return url.href;
}

export function subscriptionCheck(c: Data, s: Data, row: Intent) {
  checkoutCheck(c, row);
  const customer = id(c.customer);
  check(c.status === 'completed' && /^cust_[\w-]+$/.test(customer) && customer === id(s.customer) &&
    s.mode === 'test' && s.id === id(c.subscription) && /^sub_[\w-]+$/.test(id(s)) &&
    id(s.product) === row.product_id && (!row.customer_id || row.customer_id === customer) &&
    (!row.subscription_id || row.subscription_id === s.id));
  if (s.items != null) {
    check(Array.isArray(s.items) && s.items.length === 1);
    const item = record(s.items[0]);
    check((item.units ?? 1) === 1 && (!item.product_id || item.product_id === row.product_id));
  }
}

// The first order records the discount. The zero invoice observed in Test Mode
// had a null customer and zero invoice-level discount. Never infer a discount
// from those fields. Tie both transaction references back to the same order.
export function verifyFirstPeriod(c: Data, s: Data, tx: Data, row: Intent, now: number) {
  subscriptionCheck(c, s, row);
  const o = record(c.order);
  const sub = id(s);
  const customer = id(s.customer);
  const end = Date.parse(String(s.current_period_end_date));
  const start = Date.parse(String(s.current_period_start_date));
  const created = Date.parse(String(o.created_at));
  check((s.status === 'active' || s.status === 'scheduled_cancel') && !s.trial_end_date &&
    created <= now && start <= now && start >= created - 60000 && end > now &&
    end > start && end <= start + 32 * 86400000 && (!row.period_end || Date.parse(row.period_end) === end));
  check(o.mode === 'test' && /^ord_[\w-]+$/.test(id(o)) && o.type === 'recurring' &&
    id(o.customer) === customer && id(o.product) === row.product_id &&
    (!row.order_id || row.order_id === o.id) && o.status === 'paid' && o.amount === 999 &&
    o.currency === 'USD' && Number.isSafeInteger(o.amount_paid) && o.amount_paid === o.amount_due);
  check(tx.mode === 'test' && /^(?:tran|tx)_[\w-]+$/.test(id(tx)) && tx.type === 'invoice' &&
    tx.status === 'paid' && tx.currency === 'USD' && tx.amount_paid === o.amount_paid &&
    (tx.refunded_amount ?? 0) === 0 && tx.id === id(o.transaction) &&
    tx.id === id(s.last_transaction_id || s.last_transaction) && id(tx.subscription) === sub &&
    id(tx.order) === o.id && (!row.transaction_id || row.transaction_id === tx.id));

  if (o.amount_paid === 0) {
    const discount = record(c.discount);
    check(/^dis_[\w-]+$/.test(id(discount)) && id(o.discount) === discount.id &&
      (discount.mode ?? 'test') === 'test' && discount.amount === 100 &&
      discount.type === 'percentage' && discount.duration === 'once' &&
      o.sub_total === 999 && o.tax_amount === 0 && o.discount_amount === 999 &&
      tx.amount === 999 && tx.tax_amount === 0 && (tx.discount_amount === 0 || tx.discount_amount === 999) &&
      (tx.customer === null || id(tx.customer) === customer));
  } else {
    check(!c.discount && !o.discount && !o.discount_amount && !tx.discount_amount &&
      id(tx.customer) === customer && Number.isSafeInteger(o.tax_amount) && Number(o.tax_amount) >= 0 &&
      (o.amount_paid === 999 || o.amount_paid === 999 + Number(o.tax_amount)));
  }
  return { customer_id: customer, subscription_id: sub, order_id: id(o), transaction_id: id(tx),
    period_end: new Date(end).toISOString(), state: String(s.status) };
}
