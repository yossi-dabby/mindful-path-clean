import { Capacitor } from '@capacitor/core';
import { base44 } from '@/api/base44Client';

export const paddleWeb = import.meta.env.VITE_PADDLE_ENABLED === 'true' && !Capacitor.isNativePlatform();
export async function callBilling(action, input = {}) {
  if (!paddleWeb) throw new Error('WEB_BILLING_DISABLED');
  const res = await base44.functions.invoke('paddleBilling', { action, ...input });
  if (!res.data || res.data.error) throw new Error(res.data?.error || 'BILLING_UNAVAILABLE');
  return res.data;
}
export function paddleEnvironment({ environment, token }) {
  if (environment === 'live' && token?.startsWith('live_')) return 'production';
  if (environment === 'sandbox' && token?.startsWith('test_')) return 'sandbox';
  throw new Error('PADDLE_CONFIGURATION_INVALID');
}
export function checkoutSettings() {
  return { displayMode: 'overlay', variant: 'one-page', allowLogout: false,
    successUrl: new URL('/welcome', window.location.origin).href };
}
export function paymentLink() {
  const references = new URLSearchParams(window.location.search).getAll('_ptxn');
  if (!references.length) return undefined;
  if (references.length !== 1 || !/^txn_[a-z0-9]{26}$/.test(references[0])) throw new Error('INVALID_PAYMENT_LINK');
  return references[0];
}
export function supportedCatalog({ mode, environment, catalog }) {
  if (!Array.isArray(catalog) || !catalog.every(t => t?.productId && t.priceId?.month)) return false;
  if (mode === 'premium') {
    return catalog.length === 1 && catalog[0].name === 'Premium' && catalog[0].analytics === true &&
      Object.keys(catalog[0].priceId).length === 1;
  }
  return mode === 'sandbox-tiers' && environment === 'sandbox' && catalog.length === 3 &&
    ['Starter', 'Pro', 'Advanced'].every(name => catalog.some(t => t.name === name && t.priceId.year));
}
export async function loadCheckout(config, eventCallback) {
  if (!supportedCatalog(config)) throw new Error('INVALID_CATALOG');
  const environment = paddleEnvironment(config);
  if (environment === 'production' && window.location.origin !== 'https://app.mindful-path.me') {
    throw new Error('INVALID_LIVE_CHECKOUT_ORIGIN');
  }
  if (paymentLink() !== config.resume) throw new Error('INVALID_PAYMENT_LINK');
  const { initializePaddle } = await import('@paddle/paddle-js');
  const sdk = await initializePaddle({ environment, token: config.token, eventCallback,
    checkout: { settings: checkoutSettings() } });
  if (!sdk) throw new Error('PADDLE_NOT_LOADED');
  return sdk;
}

export async function previewPrices(sdk, config, interval) {
  if (!supportedCatalog(config) || (interval !== 'month' && !(config.mode === 'sandbox-tiers' && interval === 'year'))) {
    throw new Error('INVALID_CATALOG');
  }
  const items = config.catalog.map(tier => ({ priceId: tier.priceId[interval], quantity: 1 }));
  const country = config.countryCode;
  const address = /^[A-Z]{2}$/.test(country) && !['XX', 'ZZ'].includes(country) ? { countryCode: country } : null;
  const { data } = await sdk.PricePreview({ items, ...(address && { address }) });
  if (data.details.lineItems.length !== items.length) throw new Error('INCOMPLETE_QUOTE');
  return config.catalog.map(tier => {
    const priceId = tier.priceId[interval];
    const line = data.details.lineItems.find(item => item.price.id === priceId);
    if (!line || line.quantity !== 1 || line.price.productId !== tier.productId ||
        line.price.billingCycle?.interval !== interval || line.price.billingCycle.frequency !== 1 ||
        (config.mode === 'premium' && line.price.trialPeriod !== null) ||
        !line.formattedTotals?.total) throw new Error('INVALID_QUOTE');
    const resolved = address?.countryCode || data.address?.countryCode;
    return { name: tier.name, priceId, interval, formattedTotal: line.formattedTotals.total,
      currencyCode: data.currencyCode, ...(resolved && { countryCode: resolved }) };
  });
}

export async function openCheckout(sdk, quote, invoke = callBilling) {
  // Customer and exact price are attached to this transaction by the server.
  const result = await invoke('checkout', quote);
  if (!/^txn_[a-z0-9]{26}$/.test(result.transactionId) || result.priceId !== quote.priceId) {
    throw new Error('CHECKOUT_MISMATCH');
  }
  sdk.Checkout.open({ transactionId: result.transactionId, settings: checkoutSettings() });
}
