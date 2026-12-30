import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { request as httpRequest } from 'node:http';
import { createAppServer } from '../../server/index.mjs';
import { INFORMATION_LANGUAGES, PUBLIC_INFORMATION_PATHS, publicLegalUrl } from '../../src/lib/publicLegalUrls.js';
import { stage6UiCopy } from '../../src/components/i18n/stage6UiTranslations.js';
import { getLegalCopy } from '../../src/components/legal/legalContent.js';
import { getCommercialCopy } from '../../src/components/legal/commercialContent.js';
import { handlePublicInformation, renderPublicInformation } from '../../server/public-information.mjs';
import { getIntroductionCopy } from '../../server/introduction/copy.mjs';

describe('public information HTTP access without a session or JavaScript', () => {
  let server, origin;
  const verifyAdmin = vi.fn(async () => ({ status: 401 }));
  const informationRequest = (path, method = 'GET', headers = {}) => new Promise((resolve, reject) => {
    // Node fetch rewrites Host to its connection target; exercise the real
    // virtual-host boundary with an HTTP request carrying the public hostname.
    const request = httpRequest(`${origin}${path}`, { method, headers: { Host: 'info.mindful-path.me', ...headers } }, (response) => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode, headers: new Headers(response.headers),
        text: async () => Buffer.concat(chunks).toString('utf8'),
      }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.end();
  });
  beforeAll(async () => {
    server = await createAppServer({ verifyAdmin });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  it.each(INFORMATION_LANGUAGES)('serves the information-domain homepage as complete anonymous HTML in %s', async (lang) => {
    const response = await informationRequest(`/?lang=${lang}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
    const html = await response.text();
    expect(html).toContain(`<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">`);
    expect(html).toContain('<h1 id="intro-heading">');
    const policy = response.headers.get('content-security-policy');
    expect(html.match(/<video\b/g)).toHaveLength(5);
    for (const id of ["what-is-mindful-path","thought-journal","friend","app-tour","watch"]) {
      expect(html).toContain(`href="#${id}"`);
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain(`id="${id}-title"`);
    }
    expect(html.match(/controls playsinline preload="none"/g)).toHaveLength(5);
    expect(html.match(/kind="captions"/g)).toHaveLength(5);
    expect(html).not.toContain('autoplay');
    expect(policy).toContain("media-src 'self'");
    const subtitles = [...html.matchAll(/<track kind="subtitles" src="([^"]+)" srclang="([^"]+)" label="([^"]+)" default>/g)];
    expect(subtitles).toHaveLength(lang === 'en' ? 0 : 5);
    expect(html.match(/<track kind="captions" [^>]+srclang="en" label="English">/g)).toHaveLength(5);
    const movies = ['info-01', 'info-02', 'info-03', 'info-04', 'info-05'];
    for (const [index, [, path, language, label]] of subtitles.entries()) {
      expect(language).toBe(lang);
      expect(label).toBeTruthy();
      expect(path).toBe(`/film/${movies[index]}-${lang}-v3.vtt`);
      expect(html).toContain(`src="/film/${movies[index]}-en-v3.mp4"`);
      const res = await informationRequest(path);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/vtt');
      expect(res.headers.get('set-cookie')).toBeNull();
      const blocks = (await res.text()).trim().split(/\r?\n\r?\n/);
      expect(blocks.shift()).toBe('WEBVTT');
      expect(blocks).toHaveLength([[11,13,14,15,13,12,16],[11,15,16,16,15,15,17],[11,13,13,12,13,13,16],[10,15,15,15,15,15,16],[15,18,17,16,18,17,20]][index][['he','es','fr','de','it','pt'].indexOf(lang)]);
      let previous = 0;
      const seconds = time => time.split(':').reduce((sum, n) => 60*sum + Number(n), 0);
      for (const block of blocks) {
        const [id, time, ...lines] = block.split(/\r?\n/);
        expect(id).toMatch(/^\d+\.\d+$/);
        const [start,end] = time.split(' line:')[0].split(' --> ').map(seconds);
        expect(start).toBeGreaterThanOrEqual(previous);
        expect(end).toBeGreaterThan(start);
        expect(end).toBeLessThanOrEqual([62.5,75,62.5,75.834,87.5][index]);
        expect(lines.length).toBeGreaterThan(0);
        expect(lines.length).toBeLessThanOrEqual(2);
        expect(lines.every(line => line.length <= 42 && line.trim())).toBe(true);
        expect(lines.join(' ').length / (end - start)).toBeLessThanOrEqual(20);
        expect(html).toContain(lines.join(' '));
        previous = end;
      }
    }
    expect(html).toContain('<span>Mindful Path</span>');
    expect(html).toContain(getCommercialCopy(lang).toolsTitle);
    expect(html).toContain(getCommercialCopy(lang).includedTitle);
    expect(html).toContain('USD');
    expect(html).toContain('558524088');
    expect(html).toContain('contact@mindful-path.me');
    for (const route of ['/about', '/pricing', '/refunds', '/terms', '/privacy', '/contact']) {
      expect(html).toContain(`href="${route}?lang=${lang}"`);
    }
    expect(html).toContain('href="https://app.mindful-path.me/signin?lang='+lang+'"');
    expect(html).not.toMatch(/<script|<form|buy\.paddle\.com|undefined/);
    expect(verifyAdmin).not.toHaveBeenCalled();
  });
  it.each([
    '/film/info-01-en-v3',
    '/film/info-02-en-v3',
    '/film/info-03-en-v3',
    '/film/info-04-en-v3',
    '/film/info-05-en-v3',
  ])('serves %s, captions and poster with seeking and no session', async (base) => {
    const html = renderPublicInformation('/', 'en');
    for (const [ext, type] of [['mp4','video/mp4'],['webp','image/webp'],['vtt','text/vtt']]) {
      const path = base + '.' + ext;
      expect(html).toContain('="' + path + '"');
      const head = await informationRequest(path, 'HEAD');
      expect(head.status).toBe(200);
      expect(head.headers.get('content-type')).toContain(type);
      expect(head.headers.get('set-cookie')).toBeNull();
      expect(await head.text()).toBe('');
    }
    const part = await informationRequest(base + '.mp4', 'GET', { Range: 'bytes=0-31' });
    expect(part.status).toBe(206);
    expect(part.headers.get('content-range')).toMatch(/^bytes 0-31\/\d+$/);
    expect((await part.text()).slice(4,8)).toBe('ftyp');
    expect(await (await informationRequest(base + '.vtt')).text()).toMatch(/^WEBVTT/);
    expect((await informationRequest(base + '.mp4', 'POST')).status).toBe(405);
  });
  it.each(INFORMATION_LANGUAGES)('keeps video embeds off the feature catalogue in %s', async (lang) => {
    const features = await informationRequest('/features?lang=' + lang);
    expect(await features.text()).not.toContain('<video');
    expect(features.headers.get('content-security-policy')).not.toContain('media-src');
  });
  it('supports homepage HEAD and refuses writes without opening protected routes', async () => {
    const head = await informationRequest('/', 'HEAD');
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    expect((await informationRequest('/', 'POST')).status).toBe(405);
    expect((await informationRequest('/api/hebrew-forms-pilot/catalog')).status).toBe(401);
  });
  it('preserves SPA entry points on other hosts and ignores forwarded-host overrides', () => {
    for (const host of ['mindful-path.me', 'app.mindful-path.me', 'localhost:3000', 'info.mindful-path.me.evil.example']) {
      const req = { url: '/', method: 'GET', headers: { host, 'x-forwarded-host': 'info.mindful-path.me' } };
      expect(handlePublicInformation(req, {})).toBe(false);
    }
  });
  it.each(INFORMATION_LANGUAGES)('serves all five complete pages in %s without redirecting to login', async (lang) => {
    for (const path of PUBLIC_INFORMATION_PATHS) {
      const response = await fetch(`${origin}${path}?lang=${lang}`, { redirect: 'manual' });
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(response.headers.get('content-type')).toContain('text/html');
      const html = await response.text();
      expect(html).toContain(`<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">`);
      expect(html).toContain('mailto:contact@mindful-path.me');
      expect(html).toContain('<h1>');
      expect(html).not.toContain('<script');
      expect(html).not.toContain('support@mindful-path.app');
      expect(html).not.toMatch(/90 (days|יום|días|jours|Tage|giorni|dias)/);
      if (['/privacy', '/account-deletion', '/data-deletion'].includes(path)) {
        const limits = getLegalCopy(lang).providerLimits;
        expect(limits.paragraphs).toHaveLength(3);
        expect(html).toContain(limits.title);
        for (const paragraph of limits.paragraphs) {
          // The public HTTP page must expose the same provider limitations as
          // the signed-in app, even when JavaScript and cookies are absent.
          const escaped = paragraph.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
          expect(html).toContain(escaped);
        }
      }
      if (['/privacy', '/terms', '/contact'].includes(path)) {
        expect(html).toContain('דבי יוסף ודבי נצחיה');
        expect(html).toContain('558524088');
      }
    }
    expect(verifyAdmin).not.toHaveBeenCalled();
  });
  it.each(INFORMATION_LANGUAGES)('serves the app purpose and policy links as anonymous HTML in %s', async (lang) => {
    const response = await fetch(`${origin}/about?lang=${lang}`, { redirect: 'manual' });
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    const html = await response.text();
    expect(html).toContain(`<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">`);
    for (const key of ['about_title', 'about_intro', 'about_routines', 'about_limits']) {
      const escaped = stage6UiCopy[lang][key].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
      expect(html).toContain(escaped);
    }
    expect(html).toContain(`href="/privacy?lang=${lang}"`);
    expect(html).toContain(`href="/terms?lang=${lang}"`);
    expect(html).toContain(`href="/contact?lang=${lang}"`);
    expect(html).toContain('mailto:contact@mindful-path.me');
    expect(html).toContain('href="https://app.mindful-path.me/signin?lang='+lang+'"');
    expect(html).toContain('558524088');
    expect(html).not.toContain('<script');
    expect(verifyAdmin).not.toHaveBeenCalled();
  });
  it('supports anonymous HEAD and rejects writes on the public about page', async () => {
    const head = await fetch(`${origin}/about/`, { method: 'HEAD', redirect: 'manual' });
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toContain('text/html');
    expect(await head.text()).toBe('');
    expect((await fetch(`${origin}/about`, { method: 'POST' })).status).toBe(405);
  });
  it('does not turn public information access into private-form access', async () => {
    expect((await fetch(`${origin}/api/hebrew-forms-pilot/catalog`)).status).toBe(401);
    expect((await fetch(`${origin}/server/private/forms/example.pdf`)).status).toBe(404);
    expect((await fetch(`${origin}/base44/entities/PrivateAttachment.jsonc`)).status).toBe(404);
  });
  it('supports HEAD and rejects POST on information routes', async () => {
    const head = await fetch(`${origin}/privacy/`, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    expect((await fetch(`${origin}/contact`, { method: 'POST' })).status).toBe(405);
  });
  it('ignores unsupported language and redirect injection and sends restrictive headers', async () => {
    const response = await fetch(`${origin}/privacy?lang=${encodeURIComponent('<script>bad</script>')}&returnTo=https://attacker.example`);
    const html = await response.text();
    expect(html).toContain('<html lang="en"');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('attacker.example');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    for (const lang of ['__proto__', 'constructor', 'toString']) {
      const unusual = await fetch(`${origin}/privacy?lang=${lang}`);
      expect(unusual.status).toBe(200);
      expect(await unusual.text()).toContain('<html lang="en"');
    }
  });
  it('builds links only to known information paths and supported languages', () => {
    expect(publicLegalUrl('/privacy', 'he-IL')).toBe('https://mindful-path-production-7704.up.railway.app/privacy?lang=he');
    expect(publicLegalUrl('/terms', 'unknown')).toMatch(/\/terms\?lang=en$/);
    expect(() => publicLegalUrl('//attacker.example')).toThrow('Unknown');
  });
  it.each(INFORMATION_LANGUAGES)('states 18+ for the whole service and keeps provider limits explicit in %s', (lang) => {
    const copy = getLegalCopy(lang);
    const text = JSON.stringify(copy);
    expect(text).not.toMatch(/13|17/);
    expect(copy.terms.sections[2].paragraphs[0]).toContain('18');
    expect(copy.privacy.sections[4].paragraphs[0]).toContain('Base44');
    expect(copy.privacy.sections[5].paragraphs[1]).toContain('Base44');
    expect(copy.terms.effectiveDate).toBe('2026-12-01');
  });
});

describe('accessible public policy and commercial documents',()=>{
  it.each(INFORMATION_LANGUAGES)('has localized skip links and uniquely named navigation in %s',lang=>{
    const c=getIntroductionCopy(lang);
    for(const path of ['/about','/pricing','/refunds',...PUBLIC_INFORMATION_PATHS]){
      const html=renderPublicInformation(path,lang);
      expect(html).toContain('<main id="main" tabindex="-1">');
      expect(html).toContain('href="#main"');
      expect(html).toContain(c.skip);
      expect(html).toContain('href="https://info.mindful-path.me/?lang='+lang+'"');
      const { window } = new JSDOM(html);
      const back = window.document.querySelector('footer > a');
      expect(back.href).toBe('https://info.mindful-path.me/?lang=' + lang);
      expect(back.textContent).toBe(getLegalCopy(lang).common.back);
      expect(window.document.querySelector('footer a[href="https://info.mindful-path.me/tour?lang=' + lang + '"]')).toBeTruthy();
      if (path === '/about') expect(window.document.querySelector('main a[href="https://app.mindful-path.me/signin?lang='+lang+'"]').textContent).toBe(c.open);
      window.close();
      const labels=[...html.matchAll(/<nav aria-label="([^"]+)">/g)].map(m=>m[1]);
      expect(labels.length).toBeGreaterThanOrEqual(2);
      expect(new Set(labels).size).toBe(labels.length);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      expect(html).not.toMatch(/<script|<form|undefined/);
    }
  });
});

describe('approved commercial information cannot take payment', () => {
  let server, origin;
  beforeAll(async () => {
    server = await createAppServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });
  it.each(INFORMATION_LANGUAGES)('shows the offer, cancellation, refund and privacy paths without sign-in in %s', async (lang) => {
    const { getCommercialCopy } = await import('../../src/components/legal/commercialContent.js');
    const copy = getCommercialCopy(lang);
    const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
    for (const path of ['/pricing', '/refunds']) {
      const response = await fetch(`${origin}${path}?lang=${lang}`, { redirect: 'manual' });
      expect(response.status).toBe(200);
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(response.headers.get('content-security-policy')).toContain("form-action 'none'");
      const html = await response.text();
      expect(html).toContain(`<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">`);
      for (const key of ['availability', 'renew', 'refund', 'renewalRefund', 'web', 'stores', 'request', 'rights', 'accessEnd']) {
        expect(html).toContain(escape(copy[key]));
      }
      for (const route of ['/pricing', '/refunds', '/terms', '/privacy', '/contact', '/account-deletion']) {
        expect(html).toContain(`href="${route}?lang=${lang}"`);
      }
      expect(html).toContain('558524088');
      expect(html).toContain('2026-12-01');
      expect(html).not.toMatch(/Draft launch|subject to owner approval|טיוטת הצעה|החזר מוצע/);
      expect(html).not.toMatch(/<script|<form|checkout\.stripe\.com|buy\.paddle\.com|undefined/);
      expect((await fetch(`${origin}${path}/`, { method: 'HEAD' })).status).toBe(200);
      expect((await fetch(`${origin}${path}`, { method: 'POST' })).status).toBe(405);
    }
  });
  it('keeps the approved price aligned with the existing reference catalog, without enabling billing', async () => {
    const { COMMERCIAL_OFFER } = await import('../../src/components/legal/commercialContent.js');
    const { PREMIUM_MONTHLY_PLAN } = await import('../../src/components/subscription/subscriptionCatalog.js');
    expect(COMMERCIAL_OFFER.status).toBe('approved');
    expect(COMMERCIAL_OFFER.monthlyUsd).toBe(PREMIUM_MONTHLY_PLAN.amount);
    expect(COMMERCIAL_OFFER.firstPurchaseRefundDays).toBe(14);
    expect(publicLegalUrl('/refunds', 'he-IL')).toMatch(/\/refunds\?lang=he$/);
    expect(publicLegalUrl('/pricing', 'fr')).toMatch(/\/pricing\?lang=fr$/);
    const response = await fetch(`${origin}/refunds?lang=__proto__`);
    expect(await response.text()).toContain('<html lang="en"');
  });
});
