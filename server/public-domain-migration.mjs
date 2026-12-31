// Active only after explicit process-start opt-in. Never proxy auth requests,
// private APIs, tokens, cookies or arbitrary query strings across domains.
import { getLegalCopy } from '../src/components/legal/legalContent.js';
import { DISCOVERY_PATHS, discoveryUrl, isPublicDiscoveryAsset } from './public-seo.mjs';
import {
  APP_ORIGIN, INFO_HOST, PUBLIC_SITE_MODE, PUBLIC_SITE_MODES, normalizedPublicHost,
  isPublicMigrationHost, isPublicPreviewHost, isPublicRedirectHost,
  CANONICAL_PUBLIC_ORIGIN, WWW_HOST,
} from './public-site-mode.mjs';

import { LEGACY_APP_PATHS } from './app-paths.mjs';
export { LEGACY_APP_PATHS };
const byLowerPath = new Map(LEGACY_APP_PATHS.map(path => [path.toLowerCase(), path]));
const authPaths = new Set(['/login', '/register', '/forgot-password']);
const associationPaths = new Set(['/.well-known/assetlinks.json', '/.well-known/apple-app-site-association', '/apple-app-site-association']);
const simpleRead = method => method === 'GET' || method === 'HEAD';
const baseHeaders = Object.freeze({
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
});
const privateHeaders = Object.freeze({ ...baseHeaders, 'X-Robots-Tag': 'noindex, nofollow' });

function reply(res, status, headers = privateHeaders) {
  res.writeHead(status, headers);
  res.end();
  return true;
}

// An explicit empty fragment prevents a browser inheriting the source URL's
// fragment on a cross-origin redirect. The server cannot inspect that fragment.
// The effective HTTP destination still exactly matches the canonical URL.
function redirect(res, status, target, headers) {
  return reply(res, status, { ...headers, Location: target + '#' });
}

function safeLegacyReturnTo(search) {
  // Only unparameterized, explicitly known routes; no OAuth state or bootstrap
  // parameters, nested URLs, identifiers or other sensitive query/fragment data.
  const raw = search.get('returnTo') || search.get('from_url') || '';
  if (raw === '/') return '/';
  return byLowerPath.get(raw.toLowerCase()) || null;
}

// Use a browser preference only for a plain entry link. An explicit language
// wins, and a legacy login carrying a return path stays on its existing route.
function prefersHebrew(header) {
  const first = String(header || '').split(',')[0].trim();
  const match = /^he(?:-IL)?(?:\s*;\s*q=([01](?:\.\d{1,3})?))?$/i.exec(first);
  const quality = Number(match?.[1] ?? 1);
  return Boolean(match) && quality > 0 && quality <= 1;
}

function legacyAppRedirect(res, path, search, acceptLanguage) {
  const lower = path.toLowerCase();
  // Shareable public sign-in link. The private provider callback remains on
  // app.mindful-path.me. Only a supported language may enter the public page.
  const requested = search.get('lang') ?? (prefersHebrew(acceptLanguage) ? 'he' : 'en');
  const plainLogin = lower === '/login' && [...search.keys()].every(key => key === 'lang');
  if (lower === '/signin' || (plainLogin && getLegalCopy(requested).language === 'he')) {
    const lang = getLegalCopy(requested).language;
    return redirect(res, 302, discoveryUrl('/app', lang), privateHeaders);
  }
  if (lower === '/reset-password') {
    // Do NOT transfer a password reset token to another origin. The old link
    // cannot be considered compatible until the owner approves a reissue flow
    // and real-device/provider acceptance proves that new reset links work.
    return redirect(res, 302, APP_ORIGIN + '/forgot-password', privateHeaders);
  }
  if (authPaths.has(lower)) {
    const destination = new URL(lower, APP_ORIGIN);
    if (lower !== '/forgot-password') {
      const returnTo = safeLegacyReturnTo(search);
      if (returnTo) destination.searchParams.set('returnTo', returnTo);
    }
    return redirect(res, 302, destination.toString(), privateHeaders);
  }
  const appPath = byLowerPath.get(lower);
  return appPath ? redirect(res, 302, APP_ORIGIN + appPath, privateHeaders) : false;
}

export function handlePublicDomainMigration(req, res) {
  if (!isPublicMigrationHost(req.headers.host)) return false;
  const host = normalizedPublicHost(req.headers.host);
  const url = new URL(req.url, 'http://localhost');
  // Reject ambiguous request-targets on the new public boundary instead of
  // allowing a normalization trick to fall through to private handlers.
  const rawPath = String(req.url).split('?')[0];
  if (rawPath !== url.pathname || !rawPath.startsWith('/') ||
      rawPath.includes('//') || rawPath.includes('\\') || rawPath.includes('%') ||
      url.hash) return reply(res, 404);

  if (!simpleRead(req.method)) return reply(res, 405, { ...privateHeaders, Allow: 'GET, HEAD' });
  const path = url.pathname.replace(/\/$/, '') || '/';

  if (url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml') return false;
  if (DISCOVERY_PATHS.includes(path)) {
    if (isPublicRedirectHost(host)) {
      const lang = getLegalCopy(url.searchParams.get('lang') || 'en').language;
      return redirect(res, PUBLIC_SITE_MODE === PUBLIC_SITE_MODES[2] ? 301 : 302,
        discoveryUrl(path, lang), baseHeaders);
    }
    if (isPublicPreviewHost(host)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return false;
  }
  if (isPublicDiscoveryAsset(url.pathname)) {
    if (host === WWW_HOST) return redirect(res, PUBLIC_SITE_MODE === 'apex-redirect' ? 301 : 302,
      CANONICAL_PUBLIC_ORIGIN + url.pathname, baseHeaders);
    // Keep exact old share and illustration assets readable without an SPA fallback.
    if (isPublicPreviewHost(host)) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return false;
  }

  // Retain the previously published association responses on the info host;
  // never claim a new native association on the apex/www by copying a file.
  if (host === INFO_HOST && associationPaths.has(url.pathname)) return false;

  // Known legacy account/app entry points on the apex and www use temporary,
  // fixed-destination redirects, not public indexable redirects. Never route a
  // callback or API request across hosts.
  if (host !== INFO_HOST && legacyAppRedirect(res, path, url.searchParams, req.headers['accept-language'])) return true;
  return reply(res, 404);
}
