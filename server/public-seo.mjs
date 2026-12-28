// The information site is the verified public hostname during the staged rollout.
// Never derive a canonical URL from Host, forwarded headers or user input.
import { getEntryCopy } from './introduction/app-entry.mjs';
import { LEGACY_APP_PATHS } from './app-paths.mjs';
import { INFORMATION_LANGUAGES, PUBLIC_INFORMATION_PATHS, PUBLIC_COMMERCIAL_PATHS } from '../src/lib/publicLegalUrls.js';
import { getIntroductionCopy } from './introduction/copy.mjs';
import { FILM_ASSETS } from './introduction/film.mjs';
import { SHARE_ASSETS, SHARE_WIDTH, SHARE_HEIGHT, shareImagePath } from './introduction/share-cards.mjs';
import { getSearchCopy } from './introduction/seo-copy.mjs';
import { getTourCopy, TOUR_ASSETS } from './introduction/tour-copy.mjs';
import { TRUST_PATHS, isTrustPath, getTrustMeta } from './introduction/trust-copy.mjs';
import { KNOWLEDGE_PATHS, isArticlePath, isKnowledgePath, ARTICLE_LANGUAGES, articleLanguage, getKnowledgeMeta } from './introduction/knowledge/catalog.mjs';

import { CANONICAL_PUBLIC_HOST, CANONICAL_PUBLIC_ORIGIN, isServingPublicHost, isPublicCrawlerHost, normalizedPublicHost, PUBLIC_SITE_MODE, WWW_HOST, APEX_HOST, isPublicMigrationHost } from './public-site-mode.mjs';

export const PUBLIC_DISCOVERY_ORIGIN = CANONICAL_PUBLIC_ORIGIN;
const LEGACY_INFORMATION_HOST = 'mindful-path-production-7704.up.railway.app';
export const DISCOVERY_PATHS = Object.freeze(['/', '/features', '/tour', ...KNOWLEDGE_PATHS, ...TRUST_PATHS, '/about', ...PUBLIC_COMMERCIAL_PATHS, ...PUBLIC_INFORMATION_PATHS, '/app']);
const IMAGE_PATH = '/icons/icon-512.png';
const socialLocales = Object.freeze({en:'en_GB',he:'he_IL',es:'es_ES',fr:'fr_FR',de:'de_DE',it:'it_IT',pt:'pt_PT'});
const DISCOVERY_ASSETS = Object.freeze([IMAGE_PATH, '/icons/icon-192.png', '/icons/apple-touch-icon.png', '/art/botanical/garden-path-v2.webp', '/art/botanical/landscape.svg', '/art/botanical/leaves.svg', ...TOUR_ASSETS, ...SHARE_ASSETS]);
const homeCopy = {
  en: ['CBT-informed self-help & mental wellness', 'Explore Mindful Path: guided self-help exercises, mindfulness, thought journaling, mood tracking and AI-assisted reflection for adults.'],
  he: ['כלים לרווחה נפשית, CBT וקשיבות', 'הכירו את Mindful Path: תרגילים מודרכים לעזרה עצמית, קשיבות, יומן מחשבות, מעקב מצב רוח והתבוננות בסיוע AI למבוגרים.'],
  es: ['Autoayuda basada en TCC y bienestar emocional', 'Conoce Mindful Path: ejercicios guiados, atención plena, diario de pensamientos, seguimiento del ánimo y reflexión con IA para adultos.'],
  fr: ['Bien-être mental et auto-assistance inspirée des TCC', 'Découvrez Mindful Path : exercices guidés, pleine conscience, journal de pensées, suivi de l’humeur et réflexion avec l’IA pour adultes.'],
  de: ['Mentales Wohlbefinden und KVT-orientierte Selbsthilfe', 'Entdecken Sie Mindful Path: angeleitete Übungen, Achtsamkeit, Gedankentagebuch, Stimmungserfassung und KI-gestützte Reflexion für Erwachsene.'],
  it: ['Benessere mentale e auto-aiuto ispirato alla CBT', 'Scopri Mindful Path: esercizi guidati, consapevolezza, diario dei pensieri, monitoraggio dell’umore e riflessione con IA per adulti.'],
  pt: ['Bem-estar mental e autoajuda inspirada na TCC', 'Conheça Mindful Path: exercícios guiados, atenção plena, diário de pensamentos, registo do humor e reflexão com IA para adultos.'],
};
const contactCopy = {
  en: 'Contact Mindful Path for product information, support and privacy-related requests.',
  he: 'פנו אל Mindful Path לקבלת מידע על האפליקציה, תמיכה ובקשות הנוגעות לפרטיות.',
  es: 'Contacta con Mindful Path para información sobre la aplicación, soporte y solicitudes de privacidad.',
  fr: 'Contactez Mindful Path pour des informations sur l’application, une assistance ou une demande de confidentialité.',
  de: 'Kontaktieren Sie Mindful Path für Produktinformationen, Unterstützung und Datenschutzanfragen.',
  it: 'Contatta Mindful Path per informazioni sull’app, assistenza e richieste relative alla privacy.',
  pt: 'Contacte o Mindful Path para informações sobre a aplicação, apoio e pedidos de privacidade.',
};
const xml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const normalizeLocale = language => INFORMATION_LANGUAGES.includes(language) ? language : 'en';

export function isPublicInformationHost(host) {
  return isServingPublicHost(host);
}
function isLegacyInformationHost(host) {
  return String(host || '').toLowerCase().replace(/:\d+$/, '') === LEGACY_INFORMATION_HOST;
}
export function discoveryLanguages(pathname) {
  return isArticlePath(pathname) ? ARTICLE_LANGUAGES : INFORMATION_LANGUAGES;
}
export function discoveryUrl(pathname, language = 'en') {
  if (!DISCOVERY_PATHS.includes(pathname)) throw new Error('Unknown public discovery path');
  return PUBLIC_DISCOVERY_ORIGIN + pathname + '?lang=' + (isArticlePath(pathname) ? articleLanguage(normalizeLocale(language)) : normalizeLocale(language));
}
export function isPublicDiscoveryAsset(pathname) {
  return DISCOVERY_ASSETS.includes(pathname) || FILM_ASSETS.includes(pathname);
}

export function publicSeoHead({ pathname, language, pageTitle, copy, ui, commerce }) {
  const lang = normalizeLocale(language);
  const canonical = discoveryUrl(pathname, lang);
  const search = getSearchCopy(pathname,lang);
  const selectedTitle=search.title || pageTitle;
  const title = pathname === '/' ? 'Mindful Path | ' + homeCopy[lang][0] : (selectedTitle.includes('Mindful Path') ? selectedTitle : selectedTitle + ' | Mindful Path');
  const shareImage=PUBLIC_DISCOVERY_ORIGIN+shareImagePath(pathname,lang);
  const shareAlt='Mindful Path — '+(pathname==='/'?homeCopy[lang][0]:selectedTitle);
  const descriptions = {
    '/': homeCopy[lang][1],
    '/features': getIntroductionCopy(lang).detailLead,
    '/tour': getTourCopy(lang).lead,
    '/app': getEntryCopy(lang).lead,
    '/about': ui.about_intro,
    '/pricing': commerce.availability,
    '/refunds': commerce.refund,
    '/privacy': copy.privacy.intro,
    '/terms': copy.terms.intro,
    '/contact': contactCopy[lang],
    '/account-deletion': ui.account_delete_intro,
    '/data-deletion': ui.data_delete_intro,
  };
  const description = search.description || (isTrustPath(pathname) ? getTrustMeta(pathname,lang).description : isKnowledgePath(pathname) ? getKnowledgeMeta(pathname,lang).description : descriptions[pathname]);
  const alternates = [...discoveryLanguages(pathname), 'x-default'].map(code =>
    '<link rel="alternate" hreflang="' + code + '" href="' + xml(discoveryUrl(pathname, code)) + '">').join('');
  const meta = (key, value, property = false) => '<meta ' + (property ? 'property' : 'name') + '="' + key + '" content="' + xml(value) + '">';
  return '<title>' + xml(title) + '</title>'
    + meta('description', description)
    + '<link rel="canonical" href="' + xml(canonical) + '">'
    + alternates
    + '<link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">'
    + '<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">'
    + meta('theme-color', '#124d49')
    + meta('robots', 'max-image-preview:large')
    + meta('og:type', isArticlePath(pathname) ? 'article' : 'website', true)
    + meta('og:site_name', 'Mindful Path', true)
    + meta('og:title', title, true)
    + meta('og:description', description, true)
    + meta('og:url', canonical, true)
    + meta('og:locale', socialLocales[lang], true)
    + discoveryLanguages(pathname).filter(code=>code!==lang).map(code=>meta('og:locale:alternate', socialLocales[code], true)).join('')
    + meta('og:image', shareImage, true)
    + meta('og:image:type', 'image/jpeg', true)
    + meta('og:image:width', SHARE_WIDTH, true)
    + meta('og:image:height', SHARE_HEIGHT, true)
    + meta('og:image:alt', shareAlt, true)
    + meta('twitter:card', 'summary_large_image')
    + meta('twitter:title', title)
    + meta('twitter:description', description)
    + meta('twitter:image', shareImage)
    + meta('twitter:image:alt', shareAlt);
}

export function renderDiscoverySitemap() {
  // Alternate languages are declared bidirectionally in HTML, not duplicated in XML.
  const urls = DISCOVERY_PATHS.flatMap(path => discoveryLanguages(path).map(lang =>
    '  <url><loc>' + xml(discoveryUrl(path, lang)) + '</loc></url>'));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n';
}

export function renderDiscoveryRobots(host) {
  const canonical = isPublicCrawlerHost(host);
  const legacy = isLegacyInformationHost(host);
  const lines = ['User-agent: *'];
  // Only the migrated public hosts serve a fixed allowlist of documents and
  // assets, with no SPA fallback. First-match crawlers treat a blanket deny
  // as final even when a more specific public URL is explicitly allowed.
  if (canonical && PUBLIC_SITE_MODE === 'apex-redirect') {
    const privatePaths = new Set([
      '/api', '/auth', '/oauth', '/login', '/register', '/forgot-password', '/reset-password',
      '/native-auth-callback', '/admin', '/private', '/assets', '/functions', '/library-v1',
      ...LEGACY_APP_PATHS, ...LEGACY_APP_PATHS.map(path => path.toLowerCase()),
    ]);
    for (const path of privatePaths) lines.push('Disallow: ' + path);
    lines.push('Allow: /film/', 'Allow: /');
  } else {
    lines.push('Disallow: /');
  }
  if (canonical || legacy) {
    for (const path of DISCOVERY_PATHS) {
      if ((['/', '/features', '/tour', '/app'].includes(path) || isKnowledgePath(path) || isTrustPath(path)) && !canonical) continue;
      lines.push('Allow: ' + path + '$', 'Allow: ' + path + '?lang=');
      if (path !== '/') lines.push('Allow: ' + path + '/$', 'Allow: ' + path + '/?lang=');
    }
    lines.push(...DISCOVERY_ASSETS.filter(path=>canonical || !SHARE_ASSETS.includes(path)).map(path => 'Allow: ' + path + '$'));
  }
  if (canonical) lines.push('Allow: /sitemap.xml$', 'Sitemap: ' + PUBLIC_DISCOVERY_ORIGIN + '/sitemap.xml');
  return lines.join('\n') + '\n';
}

export function handlePublicSeo(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname !== '/robots.txt' && pathname !== '/sitemap.xml') return false;
  const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { ...headers, Allow: 'GET, HEAD' }); res.end(); return true;
  }
  const host = req.headers.host;
  if (pathname === '/sitemap.xml' && normalizedPublicHost(host) !== CANONICAL_PUBLIC_HOST) {
    // Neither proposed hostname issues a permanent sitemap redirect during verification.
    const temporary = PUBLIC_SITE_MODE === 'apex-verify' && [APEX_HOST, WWW_HOST].includes(normalizedPublicHost(host));
    const target = PUBLIC_DISCOVERY_ORIGIN + '/sitemap.xml' + (isPublicMigrationHost(host) ? '#' : '');
    res.writeHead(temporary ? 302 : 301, { ...headers, Location: target });
    res.end(); return true;
  }
  const sitemap = pathname === '/sitemap.xml';
  res.writeHead(200, { ...headers, 'Content-Type': sitemap ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8' });
  res.end(req.method === 'HEAD' ? undefined : sitemap ? renderDiscoverySitemap() : renderDiscoveryRobots(host));
  return true;
}
