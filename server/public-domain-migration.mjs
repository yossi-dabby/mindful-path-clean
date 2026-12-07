// Active only after explicit process-start opt-in. Never proxy auth requests,
// private APIs, tokens, cookies or arbitrary query strings across domains.
import { getLegalCopy } from '../src/components/legal/legalContent.js';
import { DISCOVERY_PATHS, discoveryUrl, isPublicDiscoveryAsset } from './public-seo.mjs';
import {
  APP_ORIGIN, INFO_HOST, PUBLIC_SITE_MODE, PUBLIC_SITE_MODES, normalizedPublicHost,
  isPublicMigrationHost, isPublicPreviewHost, isPublicRedirectHost,
  CANONICAL_PUBLIC_ORIGIN, WWW_HOST,
} from './public-site-mode.mjs';

// Exact registered app paths as of PR74, plus separately registered routes.
// Keep this list narrow and regression-test it against the app route registry.
// Authentication state and the app's own route authorization remain unchanged.
export const LEGACY_APP_PATHS = Object.freeze([
  "/AdvancedAnalytics",
  "/Chat",
  "/Coach",
  "/CoachingAnalytics",
  "/Community",
  "/CrisisAlerts",
  "/ExerciseView",
  "/Exercises",
  "/ExperientialGames",
  "/GoalCoach",
  "/Goals",
  "/Home",
  "/Journal",
  "/JournalDashboard",
  "/Journeys",
  "/MoodTracker",
  "/MyPath",
  "/PersonalizedFeed",
  "/PlaylistDetail",
  "/Playlists",
  "/Progress",
  "/Resources",
  "/Settings",
  "/StarterPath",
  "/TestSetupGuide",
  "/ThoughtCoach",
  "/VideoPlayer",
  "/Videos",
  "/TherapeuticForms",
  "/Tools",
  "/KnowledgeStudio",
  "/AdminFeatureFlags",
  "/TherapistTraining",
  "/pdf-viewer"
]);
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

function legacyAppRedirect(res, path, search) {
  const lower = path.toLowerCase();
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
  if (host !== INFO_HOST && legacyAppRedirect(res, path, url.searchParams)) return true;
  return reply(res, 404);
}
