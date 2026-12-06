import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { request } from 'node:http';
import { gunzipSync } from 'node:zlib';
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAppServer } from '../../server/index.mjs';
import { DISCOVERY_PATHS, PUBLIC_DISCOVERY_ORIGIN, discoveryUrl, discoveryLanguages, renderDiscoverySitemap, renderDiscoveryRobots } from '../../server/public-seo.mjs';
import { INFORMATION_LANGUAGES } from '../../src/lib/publicLegalUrls.js';
import { TOUR_ASSETS } from '../../server/introduction/tour-copy.mjs';
import { SHARE_ASSETS, shareImagePath } from '../../server/introduction/share-cards.mjs';

const host = 'info.mindful-path.me';
const legacy = 'mindful-path-production-7704.up.railway.app';
let server, port, dist;
function send(path, { hostname = host, method = 'GET', forwardedHost, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ hostname: '127.0.0.1', port, path, method,
      headers: { Host: hostname, ...(forwardedHost ? { 'X-Forwarded-Host': forwardedHost } : {}), ...headers } },
      res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => {
          const bytes = Buffer.concat(chunks);
          resolve({ status: res.statusCode, headers: res.headers, bytes, body: bytes.toString('utf8') });
        });
      });
    req.on('error', reject);
    req.end();
  });
}

beforeAll(async () => {
  dist = await mkdtemp(join(tmpdir(), 'mp-public-seo-'));
  await mkdir(join(dist, 'icons'));
  await writeFile(join(dist, 'index.html'), '<html><body>PRIVATE APP SHELL FIXTURE</body></html>');
  for (const asset of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
    await writeFile(join(dist, 'icons', asset), await readFile(new URL('../../public/icons/' + asset, import.meta.url)));
  }
  await mkdir(join(dist,'art','botanical'),{recursive:true});
  await writeFile(join(dist,'art','botanical','garden-path-v2.webp'),await readFile(new URL('../../public/art/botanical/garden-path-v2.webp',import.meta.url)));
  await mkdir(join(dist,'art','tour'),{recursive:true});
  for(const asset of TOUR_ASSETS) await writeFile(join(dist,asset.slice(1)),await readFile(new URL('../../public'+asset,import.meta.url)));
  await mkdir(join(dist,'art','share','v1'),{recursive:true});
  for(const asset of SHARE_ASSETS) await writeFile(join(dist,asset.slice(1)),await readFile(new URL('../../public'+asset,import.meta.url)));
  server = await createAppServer({ distRoot: dist, verifyAdmin: async () => ({ status: 401 }) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});
afterAll(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  if (dist) await rm(dist, { recursive: true, force: true });
});

describe('public discovery: multilingual metadata and safe host routing', () => {
  for (const language of INFORMATION_LANGUAGES) {
    it('serves complete indexable metadata and reciprocal alternates for every public route in ' + language, async () => {
      const descriptions = new Set();
      for (const path of DISCOVERY_PATHS) {
        if (!discoveryLanguages(path).includes(language)) continue;
        const result = await send(path + '?lang=' + language);
        expect(result.status).toBe(200);
        expect(result.headers['x-robots-tag']).toBeUndefined();
        expect(result.headers['set-cookie']).toBeUndefined();
        expect(result.headers.location).toBeUndefined();
        expect(result.body).toContain('<html lang="' + language + '" dir="' + (language === 'he' ? 'rtl' : 'ltr') + '">');
        expect(result.body).toContain('<link rel="canonical" href="' + discoveryUrl(path, language) + '">');
        expect(result.body.match(/<link rel="canonical"/g)).toHaveLength(1);
        expect(result.body.match(/<link rel="alternate" hreflang=/g)).toHaveLength(discoveryLanguages(path).length+1);
        for (const other of [...discoveryLanguages(path), 'x-default']) {
          expect(result.body).toContain('<link rel="alternate" hreflang="' + other + '" href="' + discoveryUrl(path, other) + '">');
        }
        const desc = result.body.match(/<meta name="description" content="([^"]+)">/)?.[1];
        expect(desc).toBeTruthy();
        expect(desc.length).toBeGreaterThan(20);
        expect(descriptions.has(desc)).toBe(false);
        descriptions.add(desc);
        expect(result.body).toMatch(/<title>[^<]*Mindful Path[^<]*<\/title>/);
        expect(result.body).toContain('<meta property="og:url" content="' + discoveryUrl(path, language) + '">');
        expect(result.body).toContain('<meta property="og:description" content="' + desc + '">');
        expect(result.body).toContain('<meta property="og:image" content="' + PUBLIC_DISCOVERY_ORIGIN + shareImagePath(path, language) + '">');
        expect(result.body).toContain('<meta name="twitter:card" content="summary_large_image">');
        expect(result.body).not.toMatch(/<script|<form|noindex|buy\.paddle\.com|undefined/);
        expect(result.headers['content-security-policy']).toContain("default-src 'none'");
        expect(result.headers['content-security-policy']).toContain("form-action 'none'");
      }
    });
  }

  it('publishes exactly 154 unique branded canonical URLs, with no auth or private paths', async () => {
    const r = await send('/sitemap.xml');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('application/xml');
    const urls = [...r.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
    expect(urls).toHaveLength(154);
    expect(new Set(urls).size).toBe(154);
    expect(urls).toEqual(DISCOVERY_PATHS.flatMap(path => discoveryLanguages(path).map(lang => discoveryUrl(path, lang))));
    expect(r.body).not.toMatch(/up\.railway\.app|\/login|\/register|\/api\/|\/Home/);
    expect(r.body).toBe(renderDiscoverySitemap());
    expect(await readFile(new URL('../../public/sitemap.xml', import.meta.url), 'utf8')).toBe(r.body);
  });

  it('allows only explicit public discovery routes and public icons through the branded robots file', async () => {
    const r = await send('/robots.txt');
    expect(r.status).toBe(200);
    expect(r.headers['content-type']).toContain('text/plain');
    expect(r.body).toContain('Disallow: /\n');
    for (const path of DISCOVERY_PATHS) {
      expect(r.body).toContain('Allow: ' + path + '$\n');
      expect(r.body).toContain('Allow: ' + path + '?lang=\n');
    }
    expect(r.body).toContain('Allow: /icons/icon-512.png$');
    expect(r.body).toContain('Sitemap: ' + PUBLIC_DISCOVERY_ORIGIN + '/sitemap.xml');
    expect(r.body).not.toMatch(/Allow: \/(api|login|register|Home|src|base44|server|content|assets)\b/);
    expect(r.body).toBe(renderDiscoveryRobots(host));
  });

  it('does not open the application or legacy root to discovery, even with spoofed forwarded headers', async () => {
    for (const hostname of ['mindful-path.me','app.mindful-path.me','info.mindful-path.me.evil.test','localhost']) {
      const r = await send('/robots.txt', { hostname, forwardedHost: host });
      expect(r.status).toBe(200);
      expect(r.body).toBe('User-agent: *\nDisallow: /\n');
      expect((await send('/', { hostname, forwardedHost: host })).headers['x-robots-tag']).toBe('noindex, nofollow');
    }
    const r = await send('/robots.txt', { hostname: legacy });
    expect(r.body).not.toContain('Allow: /$');
    expect(r.body).toContain('Allow: /privacy$');
    expect(await readFile(new URL('../../public/robots.txt', import.meta.url), 'utf8')).toBe(renderDiscoveryRobots('app.mindful-path.me'));
  });

  it('redirects old sitemaps to the fixed branded host and never trusts request headers', async () => {
    for (const hostname of [legacy,'app.mindful-path.me','evil.test']) {
      const r = await send('/sitemap.xml?url=https://evil.test', { hostname, forwardedHost: host });
      expect(r.status).toBe(301);
      expect(r.headers.location).toBe(PUBLIC_DISCOVERY_ORIGIN + '/sitemap.xml');
    }
    const r = await send('/privacy?lang=he', { hostname: legacy, forwardedHost: 'evil.test' });
    expect(r.status).toBe(200);
    expect(r.body).toContain('<link rel="canonical" href="' + discoveryUrl('/privacy','he') + '">');
    expect(r.body).not.toContain('evil.test');
  });

  it('serves only the actual synthetic tour JPEG assets for discovery and rejects writes to the tour', async () => {
    for(const asset of TOUR_ASSETS){
      const r=await send(asset,{method:'HEAD'});
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toContain('image/jpeg');
      expect(r.headers['x-robots-tag']).toBeUndefined();
    }
    expect((await send('/tour?lang=he',{method:'POST'})).status).toBe(405);
    expect((await send('/tour?lang=he',{method:'HEAD'})).body).toBe('');
    for(const hostname of ['app.mindful-path.me',legacy]){
      expect((await send('/robots.txt',{hostname})).body).not.toContain('Allow: /tour$');
      expect((await send('/tour?lang=he',{hostname})).headers['x-robots-tag']).toBe('noindex, nofollow');
    }
  });

  it('serves the share asset allowlist and never rewrites missing share images to the app shell', async()=>{
    for(const path of SHARE_ASSETS){
      const r=await send(path,{method:'HEAD'});
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toContain('image/jpeg');
      expect(r.headers['x-robots-tag']).toBeUndefined();
      expect(r.body).toBe('');
    }
    for(const path of ['/art/share/v1/unknown.jpg','/art/share/does-not-exist.jpg']){
      const r=await send(path);
      expect(r.status).toBe(404);
      expect(r.body).not.toContain('PRIVATE APP SHELL FIXTURE');
      expect(r.headers['x-robots-tag']).toBe('noindex, nofollow');
    }
  });

  it('serves actual article translations and never serves unknown articles', async () => {
    for(const path of DISCOVERY_PATHS.filter(p=>p.startsWith('/knowledge/'))){
      for(const lang of INFORMATION_LANGUAGES){
        const r=await send(path+'?lang='+lang);
        expect(r.status).toBe(200);
        expect(r.headers.location).toBeUndefined();
        expect(r.body).toContain('<html lang="'+lang+'"');
        expect(r.body).toContain('rel="canonical" href="'+discoveryUrl(path,lang)+'"');
      }
      const invalid=await send(path+'?lang=unsupported');
      expect(invalid.status).toBe(200);
      expect(invalid.body).toContain('<html lang="en"');
      expect(invalid.body).toContain('rel="canonical" href="'+discoveryUrl(path,'en')+'"');
      expect((await send(path+'?lang=he',{method:'HEAD'})).body).toBe('');
      expect((await send(path+'?lang=he',{method:'POST'})).status).toBe(405);
    }
    expect((await send('/knowledge/not-a-real-article')).status).toBe(404);
    expect((await send('/knowledge/not-a-real-article')).headers['x-robots-tag']).toBe('noindex, nofollow');
  });

  it('serves the new public trust pages only on the information host and rejects writes',async()=>{
    for(const path of ['/faq','/start']){
      expect((await send(path+'?lang=he',{method:'HEAD'})).body).toBe('');
      expect((await send(path+'?lang=he',{method:'POST'})).status).toBe(405);
      for(const hostname of ['app.mindful-path.me',legacy]){
        expect((await send(path+'?lang=he',{hostname})).headers['x-robots-tag']).toBe('noindex, nofollow');
        expect((await send('/robots.txt',{hostname})).body).not.toContain('Allow: '+path+'$');
      }
    }
  });
  it('returns HEAD without a body and rejects writes to discovery endpoints', async () => {
    for (const path of ['/robots.txt','/sitemap.xml']) {
      const r = await send(path, { method: 'HEAD' });
      expect(r.status).toBe(200);
      expect(r.body).toBe('');
      expect((await send(path, { method: 'POST' })).status).toBe(405);
    }
  });

  it('provides a real accessible brand image without indexing the app shell', async () => {
    const icon = await send('/icons/icon-512.png');
    expect(icon.status).toBe(200);
    expect(icon.headers['content-type']).toContain('image/png');
    expect(icon.headers['x-robots-tag']).toBeUndefined();
    for (const path of ['/login','/register','/Home','/Settings','/unexpected-page']) {
      const r = await send(path);
      expect(r.headers['x-robots-tag']).toBe('noindex, nofollow');
      expect(r.body).not.toContain('rel="canonical"');
    }
    expect((await send('/api/hebrew-forms-pilot/catalog')).status).toBe(401);
    expect((await send('/server/private/forms/example.pdf')).status).toBe(404);
    expect((await send('/base44/entities/PrivateAttachment.jsonc')).status).toBe(404);
  });

  it('normalizes aliases and malicious locale values without reflecting input into metadata', async () => {
    for (const language of ['__proto__','constructor','<script>alert(1)</script>']) {
      const r = await send('/about/?lang=' + encodeURIComponent(language) + '&returnTo=https://evil.test');
      expect(r.status).toBe(200);
      expect(r.body).toContain('<link rel="canonical" href="' + discoveryUrl('/about','en') + '">');
      expect(r.body).not.toMatch(/<script>|evil\.test/);
    }
  });
});

describe('phase 6B: public delivery performance and unchanged privacy boundaries', () => {
  const gzipHeaders = { 'Accept-Encoding': 'gzip' };
  const versionedArt = ['/art/botanical/garden-path-v2.webp', ...SHARE_ASSETS];
  const publicTtl = 'public, max-age=86400, must-revalidate';
  const revalidate = 'no-cache, must-revalidate';

  it('compresses all 154 public documents losslessly without changing HTML, CSP or cache policy', async () => {
    let count = 0, rawTotal = 0, gzipTotal = 0;
    for (const path of DISCOVERY_PATHS) {
      for (const lang of discoveryLanguages(path)) {
        const url = path + '?lang=' + lang;
        const plain = await send(url);
        const zipped = await send(url, { headers: gzipHeaders });
        expect(plain.status, url).toBe(200);
        expect(zipped.status, url).toBe(200);
        expect(plain.headers['content-encoding'], url).toBeUndefined();
        expect(zipped.headers['content-encoding'], url).toBe('gzip');
        expect(gunzipSync(zipped.bytes).equals(plain.bytes), url).toBe(true);
        for (const response of [plain, zipped]) {
          expect(response.headers.vary, url).toBe('Accept-Encoding');
          expect(response.headers['cache-control'], url).toBe('no-store');
          expect(response.headers['set-cookie'], url).toBeUndefined();
          expect(Number(response.headers['content-length']), url).toBe(response.bytes.length);
        }
        expect(zipped.headers['content-security-policy'], url).toBe(plain.headers['content-security-policy']);
        expect(zipped.headers['referrer-policy'], url).toBe(plain.headers['referrer-policy']);
        expect(zipped.headers['content-type'], url).toBe(plain.headers['content-type']);
        rawTotal += plain.bytes.length;
        gzipTotal += zipped.bytes.length;
        count++;
      }
    }
    expect(count).toBe(154);
    expect(gzipTotal / rawTotal).toBeLessThan(0.45);
  }, 30000);

  it('negotiates gzip, identity, wildcard, quality values and explicit refusals', async () => {
    for (const [value, expected] of [
      ['', 'identity'], ['br', 'identity'], ['GZIP', 'gzip'],
      ['gzip, br', 'gzip'], ['gzip;q=0', 'identity'],
      ['gzip;q=0, *;q=1', 'identity'], ['gzip;q=0.3, identity;q=1', 'identity'],
      ['gzip;q=1, identity;q=0', 'gzip'], ['*;q=0.5, identity;q=0', 'gzip'],
      ['gzip;q=0, gzip;q=1', 'identity'], ['gzip;q=invalid', 'identity'],
      ['gzip;q=0, identity;q=0', null], ['*;q=0', null],
      ['identity;q=0, br;q=1', null],
    ]) {
      const response = await send('/?lang=he', { headers: { 'Accept-Encoding': value } });
      expect(response.headers.vary, value).toBe('Accept-Encoding');
      expect(response.headers['cache-control'], value).toBe('no-store');
      expect(response.status, value).toBe(expected ? 200 : 406);
      expect(response.headers['content-encoding'], value).toBe(expected === 'gzip' ? 'gzip' : undefined);
      if (!expected) expect(response.bytes.length, value).toBe(0);
    }
  });

  it('returns correct representation headers for HEAD and normalizes cache keys', async () => {
    const base = await send('/about?lang=en', { headers: gzipHeaders });
    const alias = await send('/about/?lang=unsupported&unused=arbitrary', { headers: gzipHeaders });
    expect(alias.bytes.equals(base.bytes)).toBe(true);
    for (const headers of [gzipHeaders, { 'Accept-Encoding': 'identity' }]) {
      const get = await send('/knowledge/cbt-basics?lang=he', { headers });
      const head = await send('/knowledge/cbt-basics?lang=he', { headers, method: 'HEAD' });
      expect(head.status).toBe(200);
      expect(head.bytes.length).toBe(0);
      for (const key of ['content-encoding','content-length','content-type','cache-control','vary','content-security-policy']) {
        expect(head.headers[key]).toBe(get.headers[key]);
      }
    }
    expect((await send('/?lang=he', { method: 'POST', headers: gzipHeaders })).status).toBe(405);
    expect((await send('/knowledge/not-a-real-article', { headers: gzipHeaders })).status).toBe(404);
  });

  it('caches only existing versioned public artwork on the canonical public host', async () => {
    for (const path of versionedArt) {
      const get = await send(path);
      const head = await send(path, { method: 'HEAD' });
      expect(get.status, path).toBe(200);
      expect(head.status, path).toBe(200);
      expect(get.headers['cache-control'], path).toBe(publicTtl);
      expect(head.headers['cache-control'], path).toBe(publicTtl);
      expect(head.bytes.length, path).toBe(0);
      expect(get.bytes.equals(await readFile(new URL('../../public' + path, import.meta.url))), path).toBe(true);
      expect(get.headers['content-encoding'], path).toBeUndefined();
    }
    const art = versionedArt[0];
    for (const path of ['/icons/icon-192.png', TOUR_ASSETS[0]]) {
      expect((await send(path)).headers['cache-control']).toBe(revalidate);
    }
    for (const hostname of ['app.mindful-path.me', legacy, 'info.mindful-path.me.evil.test']) {
      const r = await send(art, { hostname, forwardedHost: host });
      expect(r.headers['cache-control']).toBe(revalidate);
    }
    for (const headers of [{ Cookie: 'test=synthetic' }, { Authorization: 'Bearer synthetic-fixture' }]) {
      expect((await send(art, { headers })).headers['cache-control']).toBe(revalidate);
    }
    const partial = await send(art, { headers: { Range: 'bytes=0-9' } });
    expect(partial.status).toBe(206);
    expect(partial.bytes.length).toBe(10);
    expect(partial.headers['cache-control']).toBe(revalidate);
    const unknown = await send('/art/share/v1/unknown.jpg');
    expect(unknown.status).toBe(404);
    expect(unknown.headers['cache-control']).toBe(revalidate);
    expect(unknown.body).not.toContain('PRIVATE APP SHELL FIXTURE');
  });

  it('does not cache or rewrite a missing allowlisted image', async () => {
    // Remove one real file from the disposable fixture only, then restore it.
    const path = '/art/botanical/garden-path-v2.webp';
    const target = join(dist, path.slice(1));
    const bytes = await readFile(target);
    await rm(target);
    try {
      const missing = await send(path);
      expect(missing.status).toBe(404);
      expect(missing.headers['cache-control']).toBe(revalidate);
      expect(missing.body).not.toContain('PRIVATE APP SHELL FIXTURE');
    } finally {
      await writeFile(target, bytes);
    }
  });

  it('keeps private, legacy, discovery and protected routes outside the optimization', async () => {
    for (const hostname of ['app.mindful-path.me', legacy, 'info.mindful-path.me.evil.test']) {
      const legal = await send('/privacy?lang=he', { hostname, forwardedHost: host, headers: gzipHeaders });
      expect(legal.status).toBe(200);
      expect(legal.headers['content-encoding']).toBeUndefined();
      expect(legal.headers['cache-control']).toBe('no-store');
      const shell = await send('/', { hostname, forwardedHost: host, headers: gzipHeaders });
      expect(shell.headers['content-encoding']).toBeUndefined();
      expect(shell.headers['cache-control']).toBe(revalidate);
      expect(shell.headers['x-robots-tag']).toBe('noindex, nofollow');
    }
    for (const path of ['/robots.txt','/sitemap.xml']) {
      const response = await send(path, { headers: gzipHeaders });
      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.headers['content-encoding']).toBeUndefined();
    }
    for (const [path, status] of [['/api/hebrew-forms-pilot/catalog',401], ['/server/private/forms/example.pdf',404], ['/base44/entities/PrivateAttachment.jsonc',404]]) {
      const response = await send(path, { headers: gzipHeaders });
      expect(response.status, path).toBe(status);
      expect(response.headers['content-encoding'], path).toBeUndefined();
      expect(response.headers['cache-control'] || '', path).not.toContain('public, max-age');
    }
  });
});
