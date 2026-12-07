const NATIVE_AUTH_CALLBACK_ORIGIN =
  'https://mindful-path-production-7704.up.railway.app';

export const NATIVE_AUTH_CALLBACK_PATH = '/native-auth-callback';
export const NATIVE_AUTH_CALLBACK_URL =
  `${NATIVE_AUTH_CALLBACK_ORIGIN}${NATIVE_AUTH_CALLBACK_PATH}`;
// Keep the Android API stable for existing consumers.
export const ANDROID_AUTH_CALLBACK_PATH = NATIVE_AUTH_CALLBACK_PATH;
export const ANDROID_AUTH_CALLBACK_URL = NATIVE_AUTH_CALLBACK_URL;

const NATIVE_OAUTH_ATTEMPT_KEYS = Object.freeze({
  android: 'mindfulpath:android-oauth-attempt',
  ios: 'mindfulpath:ios-oauth-attempt',
});
const NATIVE_OAUTH_TIMEOUT_MS = 10 * 60 * 1000;

const AUTH_BOOTSTRAP_PARAMS = [
  'access_token',
  'clear_access_token',
  'app_id',
  'app_base_url',
  'functions_version',
  'from_url',
];

export function sanitizeNativeReturnTo(rawReturnTo) {
  if (!rawReturnTo) return '/';

  try {
    const url = new URL(rawReturnTo, NATIVE_AUTH_CALLBACK_ORIGIN);
    if (url.origin !== NATIVE_AUTH_CALLBACK_ORIGIN) return '/';

    for (const param of AUTH_BOOTSTRAP_PARAMS) {
      url.searchParams.delete(param);
    }

    // A return destination never needs an OAuth token-bearing fragment.
    const path = `${url.pathname}${url.search}`;
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
      return '/';
    }

    return path;
  } catch {
    return '/';
  }
}

export function buildOAuthReturnTo(
  returnTo,
  { isNativePlatform = false, platform = 'web', storage, now = Date.now } = {},
) {
  if (!isNativePlatform || !['android', 'ios'].includes(platform)) {
    return returnTo;
  }

  const callback = new URL(NATIVE_AUTH_CALLBACK_URL);
  const destination = sanitizeNativeReturnTo(returnTo);
  callback.searchParams.set('returnTo', destination);
  // Persist only a short-lived nonce and destination, never an access token.
  // Keep separate keys for Android and iOS. Do not fall back to an unbound
  // callback if storage or cryptographic randomness is unavailable.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const attemptStorage = storage || globalThis.localStorage;
  const startedAt = now();
  if (!Number.isFinite(startedAt)) throw new Error('Invalid native sign-in clock');
  attemptStorage.setItem(NATIVE_OAUTH_ATTEMPT_KEYS[platform], JSON.stringify({ state, returnTo: destination, startedAt }));
  callback.searchParams.set('native_state', state);
  return callback.toString();
}

export function parseNativeOAuthCallback(rawUrl) {
  if (!rawUrl) return null;

  try {
    const url = new URL(rawUrl);
    if (
      url.username || url.password ||
      url.origin !== NATIVE_AUTH_CALLBACK_ORIGIN ||
      url.pathname !== ANDROID_AUTH_CALLBACK_PATH
    ) {
      return null;
    }

    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
    const tokens = [...url.searchParams.getAll('access_token'), ...hashParams.getAll('access_token')];
    // Ambiguous responses cannot be used to establish a session.
    if (tokens.length !== 1 || !tokens[0].trim()) return null;
    const accessToken = tokens[0];

    const returnTo =
      url.searchParams.get('returnTo') ||
      hashParams.get('returnTo') ||
      '/';

    return {
      accessToken,
      returnTo: sanitizeNativeReturnTo(returnTo),
    };
  } catch {
    return null;
  }
}


/**
 * Complete only a native sign-in initiated by this installation. The provider's
 * own OAuth state remains separate from the app's short-lived native_state.
 */
function completeNativeOAuthCallback(platform, rawUrl, {
  setToken,
  navigate,
  storage = globalThis.localStorage,
  now = Date.now,
}) {
  const key = NATIVE_OAUTH_ATTEMPT_KEYS[platform];
  const callback = parseNativeOAuthCallback(rawUrl);
  if (!callback) return false;

  let pending;
  try {
    pending = JSON.parse(storage.getItem(key));
  } catch {
    return false;
  }

  const url = new URL(rawUrl);
  const states = url.searchParams.getAll('native_state');
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  const age = now() - pending?.startedAt;
  if (
    states.length !== 1 || hashParams.has('native_state') ||
    !/^[0-9a-f]{64}$/.test(pending?.state || '') || states[0] !== pending.state ||
    !Number.isFinite(pending?.startedAt) || !Number.isFinite(age) || age < 0 || age > NATIVE_OAUTH_TIMEOUT_MS
  ) return false;

  // Consume first, so a storage failure cannot leave a reusable token commit.
  // A failed completion requires a new sign-in, not replay of the old callback.
  try {
    storage.removeItem(key);
  } catch {
    return false;
  }
  setToken(callback.accessToken);
  navigate(sanitizeNativeReturnTo(pending.returnTo));
  return true;
}

export function completeIOSOAuthCallback(rawUrl, options) {
  return completeNativeOAuthCallback('ios', rawUrl, options);
}

export function completeAndroidOAuthCallback(rawUrl, options) {
  return completeNativeOAuthCallback('android', rawUrl, options);
}

// Pure compatibility parser only. Native bridge code must use completion above.
export const parseAndroidOAuthCallback = parseNativeOAuthCallback;
