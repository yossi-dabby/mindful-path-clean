// These are server switches. Browser flags only control the purchase UI.
type Read = (name: string) => string | undefined;
const mainApp = '69504b725a07f5aa75aeaf7d';
const off = (flag: string | undefined) => flag === undefined || flag === 'false';

export function billingMode(read: Read) {
  const app = read('BASE44_APP_ID');
  if (!app || !/^[a-f0-9]{24}$/.test(app)) return null;
  return app === mainApp ? 'live' : 'sandbox';
}

export function stripeEnabled(read: Read) {
  return read('WEB_BILLING_ENABLED') === 'true' && off(read('PADDLE_ENABLED')) &&
    off(read('CREEM_TEST_ENABLED')) && billingMode(read) !== null;
}

export function stripeKeyMatchesApp(read: Read, key: string) {
  const mode = billingMode(read);
  if (!mode) return false;
  return mode === 'live' ? /^(sk|rk)_live_\S+$/.test(key) : /^(sk|rk)_test_\S+$/.test(key);
}

export function stripeObjectMatchesApp(read: Read, live: unknown) {
  return typeof live === 'boolean' && billingMode(read) === (live ? 'live' : 'sandbox');
}

export function paddleEnabled(read: Read) {
  return read('PADDLE_ENABLED') === 'true' && off(read('WEB_BILLING_ENABLED')) &&
    off(read('CREEM_TEST_ENABLED')) && read('PADDLE_ENVIRONMENT') === billingMode(read);
}

export function nativeEnabled(read: Read) {
  return read('NATIVE_BILLING_ENABLED') === 'true' && off(read('CREEM_TEST_ENABLED')) &&
    billingMode(read) !== null;
}

export function nativePurchaseAllowed(read: Read, sandbox: boolean) {
  if (sandbox) return billingMode(read) === 'sandbox' && read('REVENUECAT_ALLOW_SANDBOX') === 'true';
  return billingMode(read) === 'live';
}

export function privateTestEnabled(read: Read) {
  return read('CREEM_TEST_ENABLED') === 'true' && read('CREEM_MODE') === 'test' &&
    read('WEB_BILLING_ENABLED') === 'false' && off(read('PADDLE_ENABLED')) &&
    off(read('NATIVE_BILLING_ENABLED')) && billingMode(read) === 'sandbox' &&
    read('BASE44_APP_ID') === read('CREEM_TEST_APP_ID');
}
