// Process-start configuration for a staged, owner-approved domain migration.
// Do not derive a canonical origin from Host or X-Forwarded-Host.
export const INFO_HOST = 'info.mindful-path.me';
export const APEX_HOST = 'mindful-path.me';
export const WWW_HOST = 'www.mindful-path.me';
export const APP_ORIGIN = 'https://app.mindful-path.me';
export const PUBLIC_SITE_MODES = Object.freeze(['info', 'apex-verify', 'apex-redirect']);

// Missing configuration and typos retain the deployed information-site behavior.
// A restart is required to switch modes; rendering and gzip caches then start fresh.
export function resolvePublicSiteMode(value) {
  return PUBLIC_SITE_MODES.includes(value) ? value : 'info';
}
export const PUBLIC_SITE_MODE = resolvePublicSiteMode(process.env.PUBLIC_SITE_MIGRATION_MODE);
export const CANONICAL_PUBLIC_HOST = PUBLIC_SITE_MODE === 'apex-redirect' ? APEX_HOST : INFO_HOST;
export const CANONICAL_PUBLIC_ORIGIN = 'https://' + CANONICAL_PUBLIC_HOST;

export function normalizedPublicHost(host) {
  // Only compare fixed host names. The optional port is useful for local audits.
  return String(host || '').toLowerCase().replace(/:\d+$/, '');
}

export function isPublicMigrationHost(host) {
  return PUBLIC_SITE_MODE !== 'info' && [INFO_HOST, APEX_HOST, WWW_HOST].includes(normalizedPublicHost(host));
}

export function isServingPublicHost(host) {
  const h = normalizedPublicHost(host);
  if (PUBLIC_SITE_MODE === 'apex-verify') return h === INFO_HOST || h === APEX_HOST;
  return h === CANONICAL_PUBLIC_HOST;
}

export function isPublicPreviewHost(host) {
  return PUBLIC_SITE_MODE === 'apex-verify' && normalizedPublicHost(host) === APEX_HOST;
}

export function isPublicRedirectHost(host) {
  const h = normalizedPublicHost(host);
  return PUBLIC_SITE_MODE === 'apex-redirect' ? h === INFO_HOST || h === WWW_HOST
    : PUBLIC_SITE_MODE === 'apex-verify' && h === WWW_HOST;
}

export function isPublicCrawlerHost(host) {
  const h = normalizedPublicHost(host);
  // Old URL redirects must remain crawlable; the temporary verification host
  // must not compete with the current canonical inventory.
  return h === CANONICAL_PUBLIC_HOST ||
    (PUBLIC_SITE_MODE === 'apex-redirect' && (h === INFO_HOST || h === WWW_HOST));
}

export function isPublicArtworkHost(host) {
  return isServingPublicHost(host) ||
    (PUBLIC_SITE_MODE === 'apex-redirect' && normalizedPublicHost(host) === INFO_HOST);
}
