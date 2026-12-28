import { Capacitor } from '@capacitor/core';
import { base44 } from '@/api/base44Client';
import { WEB_BILLING_ENABLED } from './subscriptionCatalog.js';

export const creemTestRequested = import.meta.env.VITE_CREEM_TEST_ENABLED === 'true';

export function creemTestWeb() {
  return creemTestRequested && WEB_BILLING_ENABLED && !Capacitor.isNativePlatform() &&
    import.meta.env.VITE_PADDLE_ENABLED !== 'true' && typeof window !== 'undefined' &&
    window.location.protocol === 'https:' && window.location.hostname.endsWith('.base44.app') &&
    window.location.hostname !== 'mindful-path-75aeaf7d.base44.app';
}

export async function creemTestCall(action) {
  if (!creemTestWeb() || !['start', 'status', 'scheduleCancellation'].includes(action)) throw new Error('TEST_DISABLED');
  const response = await base44.functions.invoke('creemTestBilling', { action });
  const result = response?.data;
  if (!result || result.error) throw new Error('TEST_UNAVAILABLE');
  if (action === 'scheduleCancellation') {
    if (result.mode !== 'test' || !['cancel_pending', 'scheduled_cancel'].includes(result.state)) {
      throw new Error('CANCELLATION_UNCONFIRMED');
    }
    return;
  }
  if (action === 'start') {
    const url = new URL(result.url);
    if (result.mode !== 'test' || !['https://creem.io','https://www.creem.io'].includes(url.origin) ||
      url.username || url.password || !/^\/test\/checkout\/prod_[\w-]+\/ch_[\w-]+$/.test(url.pathname)) {
      throw new Error('INVALID_TEST_CHECKOUT');
    }
    return url.href;
  }
  return { active: result.mode === 'test' && result.active === true &&
    ['active', 'scheduled_cancel', 'cancel_pending'].includes(result.state), expiresAt: result.expiresAt, state: result.state };
}

export function testAccess(state, now) {
  return state?.active === true && Date.parse(state.expiresAt) > now;
}
