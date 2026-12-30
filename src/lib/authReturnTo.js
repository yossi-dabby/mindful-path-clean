import { normalizeAppLocale } from '../components/i18n/appLocale.js';

// A full load of /login opens the hosting provider's form. Return to the
// app route with only the locale and any already validated destination.
export function appSignInPath(language, returnTo = '/') {
  const params = new URLSearchParams({ lang: normalizeAppLocale(language, 'en') });
  if (returnTo !== '/') params.set('returnTo', returnTo);
  return '/signin?' + params.toString();
}

// Only the deployed web app returns signed-out members to the public invitation
// page. Never carry private paths, account IDs, query parameters or fragments.
export function signedOutLanding(href, language) {
  const lang = normalizeAppLocale(language, 'en');
  if (new URL(href).origin === 'https://app.mindful-path.me') {
    return 'https://mindful-path.me/app?lang=' + lang;
  }
  return new URL(appSignInPath(lang), href).href;
}

// Shared by the auth pages (Login, Register, and any page that resumes a flow
// after sign-in, e.g. the MCP OAuth consent page). Keep the redirect
// validation in one place — it is security-sensitive and easy to drift.

// Resolve ?returnTo= to a safe same-origin path, else "/".
//
// The same-origin check alone is not enough: a value like /.//evil.com or
// /\evil.com parses same-origin but normalizes to a protocol-relative
// //evil.com when assigned to location.href — an open redirect. So require the
// resolved path to be exactly one leading slash (no "//" prefix, no backslash).
export function safeReturnTo() {
  const raw = new URLSearchParams(window.location.search).get("returnTo");
  if (!raw) return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    // Strip app-bootstrap params: app-params.js persists these from the URL into
    // localStorage before the SDK initializes, so a crafted returnTo could
    // otherwise poison the freshly issued session — repointing the app at an
    // attacker's backend (app_base_url/app_id/functions_version) or overwriting
    // the token. Normal app-flow params (e.g. the OAuth consent ctx) are kept.
    // The full app-params.js bootstrap set (src/lib/app-params.js) — any of
    // these in a crafted returnTo would be persisted at next load.
    for (const p of ["access_token", "clear_access_token", "app_id", "app_base_url", "functions_version", "from_url"]) {
      url.searchParams.delete(p);
    }
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    return path;
  } catch {
    return "/";
  }
}
