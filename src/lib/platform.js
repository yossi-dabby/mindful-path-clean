import { appSignInPath } from './authReturnTo.js';
import { readStoredAppLocale } from '../components/i18n/appLocale.js';
import { releasePractice } from './practiceDevice.js';
import { practiceKey } from './practiceReturn.js';
import { withTimeout } from './promiseTimeout.js';
import { localPhotoKey } from './memberOptions.js';
import { setReloadOwner } from './reloadDraft.js';
import { presentAccountDeletionReceipt } from './accountDeletionReceipt.js';
import { clearWellbeingOutcomes } from './progressDataTools.js';
import { journalDraftSession } from './journalDraftSession.js';
import { chatDraftSession, coachDraftSession } from './chatDraftSession.js';
import { Capacitor } from '@capacitor/core';
import { base44 } from '@/api/base44Client';
import { queryClientInstance } from '@/lib/query-client';

// Auth token keys used by the base44 SDK
const AUTH_TOKEN_KEYS = ['base44_access_token', 'token'];

/**
 * Detects whether the app is running on a native platform (Android/iOS).
 * @returns {boolean}
 */
export function isNativePlatform() {
  return Capacitor.isNativePlatform();
}

/**
 * Performs logout in a way that works on both web and native (Android/iOS).
 *
 * On web: delegates to base44.auth.logout() which clears tokens and redirects
 * to the server-side logout endpoint for proper session cleanup.
 *
 * On native (Android/iOS): the server-redirect approach used by base44.auth.logout()
 * doesn't work inside a Capacitor webview because the redirect URL points to an
 * external server. Instead, we clear the auth tokens from localStorage and perform
 * a full page reload to `/` so that appParams and the SDK re-initialize without a
 * token, causing the auth check to redirect the user to the login screen.
 */
export async function performLogout() {
  try { sessionStorage.removeItem('user_prefs_loaded'); } catch { /* unavailable */ }
  chatDraftSession.clear();
  coachDraftSession.clear();
  setReloadOwner(null);
  journalDraftSession.clear();
  const cleanup = releasePractice().catch(() => {});
  if (isNativePlatform()) {
    await withTimeout(cleanup, 2000).catch(() => {});
    try {
      AUTH_TOKEN_KEYS.forEach(key => localStorage.removeItem(key));
    } catch (e) {
      console.error('Failed to clear auth tokens:', e);
    }
    // A full page reload (not React Router navigation) is required here so that
    // the module-level appParams and the SDK's axios headers are re-initialized
    // without a token, ensuring a clean unauthenticated app startup.
    window.location.href = '/';
  } else {
    const locale = readStoredAppLocale();
    base44.auth.logout(new URL(appSignInPath(locale || globalThis.document?.documentElement?.lang), window.location.href).href);
  }
}

/**
 * Deletes the current user's app account/records and queues managed file erasure,
 * then clears session data and shows a receipt before the final sign-out.
 *
 * Flow:
 *   1. Calls `deleteMyAccount`; provider files/conversations have separate limits.
 *   2. Clears the React Query cache to remove any in-memory user data.
 *   3. Clears sessionStorage to remove any transient session data.
 *   4. Shows the result until Finish, or signs out if no result view is mounted.
 *
 * On error: re-throws so the caller can surface an appropriate error message.
 * The user is not logged out on error. A partial deletion may require support.
 *
 * @returns {Promise<object>} Confirmed deletion result
 * @throws if the backend deletion call fails
 */
export async function deleteAccount(userId) {
  // Will throw a network/API error on non-success responses.
  const result = await base44.functions.invoke('deleteMyAccount', {});
  const data = result?.data ?? result;
  const receiptShown = presentAccountDeletionReceipt(data);
  // Remove only the confirmed account's local check-ins, never another
  // account's storage or ambiguous legacy records.
  clearWellbeingOutcomes(userId);
  await withTimeout(releasePractice(null, userId), 2000).catch(() => {});
  try {
    if (userId) localStorage.removeItem(practiceKey(userId));
    localStorage.removeItem(localPhotoKey(userId));
    localStorage.removeItem('mp:daily-dismissed:' + userId);
  } catch { /* Device storage may be unavailable. */ }
  chatDraftSession.clear();
  coachDraftSession.clear();
  setReloadOwner(null);
  journalDraftSession.clear();
  try { AUTH_TOKEN_KEYS.forEach(key => localStorage.removeItem(key)); } catch { /* Storage may be unavailable. */ }

  // Clear the React Query cache so no stale user data lingers.
  try {
    await queryClientInstance.cancelQueries();
    queryClientInstance.clear();
  } catch (_e) { /* non-critical */ }

  // Clear sessionStorage transient data.
  try {
    sessionStorage.clear();
  } catch (_e) { /* non-critical */ }

  // The root boundary replaces every authenticated screen with the receipt.
  // Finish signs out; callers without the mounted boundary keep the legacy redirect.
  if (!receiptShown) performLogout();
  return data;
}
