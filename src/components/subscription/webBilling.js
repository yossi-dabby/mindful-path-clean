import { Capacitor } from '@capacitor/core';
import { base44 } from '@/api/base44Client';
import { PREMIUM_MONTHLY_PLAN, WEB_BILLING_ENABLED } from './subscriptionCatalog.js';

import { creemTestRequested, creemTestWeb, creemTestCall } from './creemTest.js';

export function isWebBillingAvailable() {
  if (creemTestRequested) return creemTestWeb();
  return WEB_BILLING_ENABLED && !Capacitor.isNativePlatform();
}

export async function confirmWebCheckoutFromCurrentUrl() {
  if (Capacitor.isNativePlatform() || typeof window === 'undefined') return null;

  const currentUrl = new URL(window.location.href);
  if (creemTestRequested) {
    if (!creemTestWeb() || currentUrl.searchParams.get('billing') !== 'creem-test') return null;
    // The hosted return contains no proof of access. Drop provider fields
    // without passing any callback value to a backend or changing membership.
    for (const key of ['billing','checkout_id','order_id','customer_id','subscription_id',
      'product_id','request_id','signature']) currentUrl.searchParams.delete(key);
    window.history.replaceState({}, document.title, currentUrl.toString());
    return null;
  }
  const sessionId = currentUrl.searchParams.get('session_id');
  if (currentUrl.searchParams.get('billing') !== 'success' || !sessionId) return null;
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;

  const response = await base44.functions.invoke('confirmStripeCheckout', { sessionId });
  const result = response?.data || response;

  currentUrl.searchParams.delete('billing');
  currentUrl.searchParams.delete('session_id');
  window.history.replaceState({}, document.title, currentUrl.toString());
  return result;
}

export async function startWebMonthlyCheckout() {
  if (!isWebBillingAvailable()) {
    throw new Error('WEB_BILLING_NOT_CONFIGURED');
  }

  if (creemTestRequested) {
    window.location.assign(await creemTestCall('start'));
    return;
  }
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.delete('billing');
  const cancelUrl = currentUrl.toString();

  const successUrl = new URL(currentUrl.toString());
  successUrl.searchParams.set('billing', 'success');

  const response = await base44.functions.invoke('createCheckoutSession', {
    planId: PREMIUM_MONTHLY_PLAN.id,
    successUrl: successUrl.toString(),
    cancelUrl
  });
  const result = response?.data || response;
  const checkoutUrl = new URL(result?.url || '');

  if (checkoutUrl.protocol !== 'https:' || checkoutUrl.hostname !== 'checkout.stripe.com') {
    throw new Error('INVALID_CHECKOUT_URL');
  }

  window.location.assign(checkoutUrl.toString());
}
