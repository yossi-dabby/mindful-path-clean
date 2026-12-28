import { policyNavigation, POLICY_NAV_CSS } from './policy-navigation.mjs';
import { gzipSync } from 'node:zlib';
import { COMMERCIAL_OFFER, getCommercialCopy } from '../src/components/legal/commercialContent.js';
import { getLegalCopy, LEGAL_EFFECTIVE_DATE, LEGAL_CONTACT_EMAIL } from '../src/components/legal/legalContent.js';
import { stage6UiCopy } from '../src/components/i18n/stage6UiTranslations.js';
import { INFORMATION_LANGUAGES, PUBLIC_INFORMATION_PATHS, PUBLIC_COMMERCIAL_PATHS } from '../src/lib/publicLegalUrls.js';
import { DISCOVERY_PATHS, PUBLIC_DISCOVERY_ORIGIN, isPublicInformationHost, publicSeoHead } from './public-seo.mjs';
import { renderIntroduction } from './introduction/render.mjs';
import { hasIntroFilm } from './introduction/film.mjs';
import { getTourCopy } from './introduction/tour-copy.mjs';
import { getIntroductionCopy } from './introduction/copy.mjs';
import { isTrustPath } from './introduction/trust-copy.mjs';
import { isKnowledgePath, isArticlePath, articleLanguage } from './introduction/knowledge/catalog.mjs';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paragraph = (text) => `<p>${escapeHtml(text)}</p>`;
const list = (items, tag = 'ul') => `<${tag}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>`;
const section = (title, content) => `<section><h2>${escapeHtml(title)}</h2>${content}</section>`;
const languageNames = { en: 'English', he: 'עברית', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português' };

export function renderPublicInformation(pathname, language = 'en') {
  const requested = getLegalCopy(language).language;
  const copy = getLegalCopy(isArticlePath(pathname) ? articleLanguage(requested) : requested);
  const lang = copy.language;
  const ui = stage6UiCopy[lang];
  const commerce = getCommercialCopy(lang);
  if (['/', '/features', '/tour', '/app'].includes(pathname) || isKnowledgePath(pathname) || isTrustPath(pathname)) {
    return renderIntroduction({ pathname, copy, ui, commerce, offer: COMMERCIAL_OFFER });
  }
  const c = getIntroductionCopy(lang);
  const policyLinks = `<nav aria-label="${escapeHtml(commerce.policies)}"><a href="/pricing?lang=${lang}">${escapeHtml(commerce.pricing)}</a><a href="/refunds?lang=${lang}">${escapeHtml(commerce.refunds)}</a><a href="/privacy?lang=${lang}">${escapeHtml(copy.common.privacy)}</a><a href="/terms?lang=${lang}">${escapeHtml(copy.common.terms)}</a></nav>`;
  const availabilityNotice = `<aside class="notice" role="note">${paragraph(commerce.availability)}</aside>`;
  const emailLink = `<a dir="ltr" href="mailto:${LEGAL_CONTACT_EMAIL}">${LEGAL_CONTACT_EMAIL}</a>`;
  let title, body;
  if (pathname === '/pricing' || pathname === '/refunds') {
    title = pathname === '/pricing' ? commerce.pricing : commerce.refunds;
    body = availabilityNotice + paragraph(`${copy.common.effectiveDateLabel}: ${COMMERCIAL_OFFER.effectiveDate}`);
    if (pathname === '/pricing') {
      const price = `${new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(COMMERCIAL_OFFER.monthlyUsd)} USD`;
      body += section(commerce.priceTitle, `<p class="price"><bdi dir="ltr">${escapeHtml(price)}</bdi></p>` + paragraph(commerce.priceDetail))
        + section(commerce.includedTitle, paragraph(commerce.included))
        + section(commerce.limitsTitle, paragraph(commerce.limits));
    }
    body += section(commerce.renewTitle, paragraph(commerce.renew))
      + section(commerce.refundTitle, paragraph(commerce.refund) + paragraph(commerce.renewalRefund))
      + section(commerce.webTitle, paragraph(commerce.web) + `<nav aria-label="${escapeHtml(commerce.webTitle)}"><a href="https://paddle.net">paddle.net</a><a href="https://www.paddle.com/legal/checkout-buyer-terms">${escapeHtml(commerce.paddleTerms)}</a><a href="https://www.paddle.com/legal/refund-policy">${escapeHtml(commerce.paddleRefunds)}</a></nav>`)
      + section(commerce.storeTitle, paragraph(commerce.stores))
      + section(commerce.requestTitle, paragraph(commerce.request) + emailLink + paragraph(commerce.accessEnd))
      + paragraph(commerce.rights)
      + section(copy.businessDetails.title, copy.businessDetails.paragraphs.map(paragraph).join(''))
      + section(commerce.policies, policyLinks);
  } else if (pathname === '/about') {
    title = ui.about_title;
    body = ['about_intro', 'about_routines', 'about_limits'].map((key) => paragraph(ui[key])).join('')
      + section(commerce.toolsTitle, paragraph(commerce.tools))
      + section(commerce.howTitle, paragraph(commerce.how));
    body += policyLinks
      + section(copy.businessDetails.title, copy.businessDetails.paragraphs.map(paragraph).join(''))
      + `<p><a href="https://app.mindful-path.me/login">${escapeHtml(c.open)}</a></p>`;
  } else if (pathname === '/privacy' || pathname === '/terms') {
    const document = pathname === '/privacy' ? copy.privacy : copy.terms;
    title = document.title;
    body = paragraph(`${copy.common.effectiveDateLabel}: ${document.effectiveDate || LEGAL_EFFECTIVE_DATE}`)
      + paragraph(document.intro)
      + document.sections.map((item) => section(item.title, (item.paragraphs || []).map(paragraph).join('') + (item.bullets ? list(item.bullets) : ''))).join('');
  } else if (pathname === '/contact') {
    title = copy.common.contact;
    body = paragraph(copy.privacy.sections[0].paragraphs[0])
      + section(copy.businessDetails.title, copy.businessDetails.paragraphs.map(paragraph).join(''))
      + paragraph(copy.privacy.intro) + emailLink;
  } else {
    const partial = pathname === '/data-deletion';
    title = partial ? ui.data_delete_title : ui.account_delete_title;
    body = paragraph(partial ? ui.data_delete_intro : ui.account_delete_intro);
    if (!partial) {
      body += section(ui.delete_from_app, list([ui.sign_in_step, ui.settings_account_step, ui.delete_account_step, ui.confirm_delete_step], 'ol'));
    }
    body += section(ui.selected_data_title, paragraph(ui.selected_data_intro) + list([ui.sign_in_step, ui.find_record_step, ui.item_delete_step], 'ol') + paragraph(ui.selected_data_result));
    const subject = partial ? 'Mindful Path partial data deletion request' : 'Mindful Path account deletion request';
    body += section(ui.request_delete, paragraph((partial ? ui.partial_email : ui.account_email).replaceAll('{{email}}', LEGAL_CONTACT_EMAIL))
      + `<a dir="ltr" href="mailto:${LEGAL_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}">${LEGAL_CONTACT_EMAIL}</a>`);
    if (!partial) body += section(ui.what_deleted, list([ui.deleted_profile, ui.deleted_records, ui.deleted_preferences]));
    body += section(ui.limited_retention, paragraph(ui.retention_body)) + paragraph(partial ? ui.data_keeps_account : ui.uninstall_note);
    body += section(copy.providerLimits.title, copy.providerLimits.paragraphs.map(paragraph).join(''));
  }
  const labels = [copy.common.privacy, copy.common.terms, copy.common.contact, ui.account_delete_title, ui.data_delete_title];
  const aboutLink = `<a href="/about?lang=${lang}"${pathname === '/about' ? ' aria-current="page"' : ''}>${escapeHtml(ui.about_title)}</a>`;
  const commerceLinks = PUBLIC_COMMERCIAL_PATHS.map((path) => `<a href="${path}?lang=${lang}"${path === pathname ? ' aria-current="page"' : ''}>${escapeHtml(path === '/pricing' ? commerce.pricing : commerce.refunds)}</a>`).join('');
  const tourLink = `<a href="${PUBLIC_DISCOVERY_ORIGIN}/tour?lang=${lang}">${escapeHtml(getTourCopy(lang).nav)}</a>`;
  const navigation = tourLink + aboutLink + commerceLinks + PUBLIC_INFORMATION_PATHS.map((path, i) => `<a href="${path}?lang=${lang}"${path === pathname ? ' aria-current="page"' : ''}>${escapeHtml(labels[i])}</a>`).join('');
  const languages = INFORMATION_LANGUAGES.map((l) => `<a lang="${l}" href="${pathname}?lang=${l}"${l === lang ? ' aria-current="true"' : ''}>${languageNames[l]}</a>`).join('');
  return `<!doctype html><html lang="${lang}" dir="${copy.direction}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${publicSeoHead({ pathname, language: lang, pageTitle: title, copy, ui, commerce })}<style>
    .notice{padding:12px 20px;background:#fff4d5;border:1px solid #b8943b;border-radius:12px;margin-block:24px}.price{font-size:2rem;font-weight:700}*{box-sizing:border-box}body{margin:0;color:#193b38;background:#eff5f1;font-family:system-ui,sans-serif;line-height:1.8}.legal-document{max-width:850px;margin:32px auto;padding:32px;background:#fff;border:1px solid #ccdcd3;border-radius:20px}.legal-skip{position:absolute;top:8px;inset-inline-start:8px;transform:translateY(-180%);padding:10px;background:#fff;border:2px solid #193b38;z-index:10}.legal-skip:focus{transform:none}main:focus{outline:none}h1{font-size:2rem;line-height:1.3;overflow-wrap:anywhere}h2{font-size:1.2rem;margin:0 0 10px;overflow-wrap:anywhere}section{margin:28px 0}a{color:#1f6259;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:8px 20px;margin:20px 0}nav a{display:inline-flex;align-items:center;min-height:44px}a:focus-visible{outline:3px solid #318376;outline-offset:4px}[aria-current]{font-weight:700}header,footer{border-block-end:1px solid #ccdcd3}footer{border-block-start:1px solid #ccdcd3;border-block-end:0}p,li{overflow-wrap:anywhere}li{margin-block:8px}@media(max-width:600px){.legal-document{margin:12px;padding:20px}h1{font-size:1.7rem}}
    ${POLICY_NAV_CSS}</style></head><body><a class="legal-skip" href="#main">${escapeHtml(c.skip)}</a><div class="legal-document"><header><a href="${PUBLIC_DISCOVERY_ORIGIN}/?lang=${lang}"><strong>Mindful Path</strong></a><nav aria-label="${escapeHtml(c.language)}">${languages}</nav>${policyNavigation(copy, commerce, escapeHtml, pathname)}</header><main id="main" tabindex="-1"><h1>${escapeHtml(title)}</h1>${body}</main><footer><nav aria-label="${escapeHtml(c.infoNav)}">${navigation}</nav><p>${emailLink}</p><a href="${PUBLIC_DISCOVERY_ORIGIN}/?lang=${lang}">${escapeHtml(copy.common.back)}</a></footer></div></body></html>`;
}

// Public documents contain only release-owned, deterministic content. The cache
// is keyed by the allowlisted route and normalized language, never raw queries,
// cookies, authorization, or other request-controlled values.
const compressedPublicDocuments = new Map();
const maxCompressedDocuments = DISCOVERY_PATHS.length * INFORMATION_LANGUAGES.length;

function publicContentEncoding(header) {
  // Preserve the uncompressed representation for clients without a preference.
  if (typeof header !== 'string' || !header.trim()) return 'identity';
  const qualities = new Map();
  for (const member of header.split(',')) {
    const [name, ...parameters] = member.trim().split(';');
    const coding = name.trim().toLowerCase();
    if (!coding) continue;
    let quality = 1;
    for (const parameter of parameters) {
      const [key, value] = parameter.split('=').map(part => part.trim());
      if (key.toLowerCase() === 'q') {
        quality = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(value || '') ? Number(value) : 0;
      }
    }
    // An explicit refusal cannot be overridden by a duplicate or wildcard.
    qualities.set(coding, Math.min(qualities.get(coding) ?? 1, quality));
  }
  const gzip = qualities.get('gzip') ?? qualities.get('*') ?? 0;
  const identity = qualities.get('identity') ?? (qualities.get('*') === 0 ? 0 : 1);
  if (gzip > 0 && (!qualities.has('identity') || gzip >= identity)) return 'gzip';
  return identity > 0 ? 'identity' : null;
}

function publicDocumentBytes(pathname, language, encoding) {
  if (encoding === 'identity') return Buffer.from(renderPublicInformation(pathname, language));
  const key = pathname + '?lang=' + language;
  const cached = compressedPublicDocuments.get(key);
  if (cached) return cached;
  const bytes = gzipSync(Buffer.from(renderPublicInformation(pathname, language)));
  if (compressedPublicDocuments.size < maxCompressedDocuments) {
    compressedPublicDocuments.set(key, bytes);
  }
  return bytes;
}

export function handlePublicInformation(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname.replace(/\/$/, '') || '/';
  // The information site's root must be readable without JavaScript or a login.
  // Keep the SPA entry point on the shared service's other hosts unchanged.
  const infoHost = isPublicInformationHost(req.headers.host);
  const informationExperience = (['/', '/features', '/tour', '/app'].includes(pathname) || isKnowledgePath(pathname) || isTrustPath(pathname)) && infoHost;
  if (infoHost && pathname.startsWith('/knowledge/') && !isKnowledgePath(pathname)) {
    res.writeHead(404, { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' }); res.end(); return true;
  }
  if (!informationExperience && !['/about', ...PUBLIC_COMMERCIAL_PATHS].includes(pathname) && !PUBLIC_INFORMATION_PATHS.includes(pathname)) return false;
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  };
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { ...headers, Allow: 'GET, HEAD' }); res.end(); return true;
  }
  const requested = getLegalCopy(url.searchParams.get('lang') || 'en').language;
  // Never compress the app shell, private API responses, or other host routes.
  if (infoHost && DISCOVERY_PATHS.includes(pathname)) {
    if (hasIntroFilm(pathname, requested)) headers['Content-Security-Policy'] += "; media-src 'self'";
    const encoding = publicContentEncoding(req.headers['accept-encoding']);
    const representationHeaders = { ...headers, Vary: 'Accept-Encoding' };
    if (!encoding) {
      res.writeHead(406, representationHeaders); res.end(); return true;
    }
    const bytes = publicDocumentBytes(pathname, requested, encoding);
    if (encoding === 'gzip') representationHeaders['Content-Encoding'] = 'gzip';
    representationHeaders['Content-Length'] = bytes.length;
    res.writeHead(200, representationHeaders);
    res.end(req.method === 'HEAD' ? undefined : bytes);
    return true;
  }
  const html = renderPublicInformation(pathname, requested);
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : html);
  return true;
}
