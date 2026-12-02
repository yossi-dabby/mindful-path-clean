// Last time auth error was shown (for rate limiting)
let lastAuthErrorTimestamp = 0;
const AUTH_ERROR_COOLDOWN_MS = 60000; // 60 seconds
/** Prefer the SDK/HTTP status; an ordinary permission denial is not expiry. */
export function isAuthError(error) {
    if (!error) return false;
    const status = Number(error.status ?? error.response?.status ?? error.originalError?.response?.status);
    if (status === 401) return true;
    if (status >= 400) return false;
    const code = String(error.code ?? error.data?.code ?? '').toLowerCase();
    if (['unauthorized', 'unauthenticated', 'session_expired', 'token_expired'].includes(code)) return true;
    return /\b(unauthorized|unauthenticated|401)\b|session (?:has )?expired|not authenticated|authentication required|(?:invalid|expired) token/i.test(String(error.message || ''));
}
/**
 * Check if we should show auth error UI (rate limiting)
 */
export function shouldShowAuthError() {
    const now = Date.now();
    if (now - lastAuthErrorTimestamp < AUTH_ERROR_COOLDOWN_MS) {
        return false; // Too soon, don't spam
    }
    lastAuthErrorTimestamp = now;
    return true;
}
/**
 * Reset auth error cooldown (for testing or manual reset)
 */
export function resetAuthErrorCooldown() {
    lastAuthErrorTimestamp = 0;
}
/**
 * Get user-friendly auth error message
 */
export function getAuthErrorMessage(error) {
    if (isAuthError(error)) {
        return 'Your session has expired. Please sign in again to continue.';
    }
    return error?.message || 'An error occurred. Please try again.';
}
