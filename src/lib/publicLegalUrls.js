// This existing public service serves information pages without the Base44
// application's sign-in gate. Changing its host requires a deployment review.
export const PUBLIC_INFORMATION_ORIGIN = 'https://mindful-path-production-7704.up.railway.app';
export const PUBLIC_INFORMATION_PATHS = ['/privacy', '/terms', '/contact', '/account-deletion', '/data-deletion'];
export const PUBLIC_COMMERCIAL_PATHS = ['/pricing', '/refunds'];
export const INFORMATION_LANGUAGES = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];

function localizedUrl(origin, path, language) {
  if (![...PUBLIC_INFORMATION_PATHS, ...PUBLIC_COMMERCIAL_PATHS].includes(path)) throw new Error('Unknown information page');
  const normalized = String(language).toLowerCase().split('-')[0];
  const lang = INFORMATION_LANGUAGES.includes(normalized) ? normalized : 'en';
  return `${origin}${path}?lang=${lang}`;
}

export function publicLegalUrl(path, language = 'en') {
  return localizedUrl(PUBLIC_INFORMATION_ORIGIN, path, language);
}

// Keep existing native destinations and limit the branded web links to this dialog.
export function premiumPolicyLinks(language, isNative) {
  const origin = isNative ? PUBLIC_INFORMATION_ORIGIN : 'https://mindful-path.me';
  return {
    refunds: localizedUrl(origin, '/refunds', language),
    terms: localizedUrl(origin, '/terms', language),
    privacy: localizedUrl(origin, '/privacy', language),
  };
}
