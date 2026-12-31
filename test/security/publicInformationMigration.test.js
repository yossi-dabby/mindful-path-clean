import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { request } from 'node:http';
import { gunzipSync } from 'node:zlib';
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

const old = 'info.mindful-path.me';
const apex = 'mindful-path.me';
const www = 'www.mindful-path.me';
const app = 'app.mindful-path.me';
const legacy = 'mindful-path-production-7704.up.railway.app';
const oldOrigin = 'https://' + old, apexOrigin = 'https://' + apex;
let dist, sources, mapping, modes;
const servers = [];

async function launch(mode) {
  vi.stubEnv('PUBLIC_SITE_MIGRATION_MODE', mode);
  vi.resetModules();
  const { createAppServer } = await import('../../server/index.mjs');
  const seo = await import('../../server/public-seo.mjs');
  const config = await import('../../server/public-site-mode.mjs');
  const migration = await import('../../server/public-domain-migration.mjs');
  const server = await createAppServer({ distRoot: dist, verifyAdmin: async () => ({ status: 401 }) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  return { server, seo, config, migration };
}
function send(mode, host, path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = request({ hostname: '127.0.0.1', port: modes[mode].server.address().port,
      path, method, headers: { Host: host, ...headers } }, res => {
      const chunks = [];
      res.on('data', data => chunks.push(data));
      res.on('end', () => {
        const bytes = Buffer.concat(chunks);
        resolve({ status: res.statusCode, headers: res.headers, bytes, body: bytes.toString('utf8') });
      });
    });
    req.on('error', reject);
    req.end();
  });
}
const csvUrl = (url, origin) => url.slice(origin.length);

beforeAll(async () => {
  dist = await mkdtemp(join(tmpdir(), 'mp-domain-migration-'));
  await writeFile(join(dist, 'index.html'), '<html><body>PRIVATE SHELL FIXTURE</body></html>');
  for (const dir of ['art', 'icons', '.well-known']) {
    await cp(new URL('../../public/' + dir, import.meta.url), join(dist, dir), { recursive: true });
  }
  await mkdir(join(dist,'assets'));
  await writeFile(join(dist,'assets','private-bundle.js'),'PRIVATE BUNDLE FIXTURE');
  mapping = (await readFile(new URL('../../docs/public-experience-phase7c-url-map.csv', import.meta.url), 'utf8')).trim().split('\n').slice(1).map(row => row.split(','));
  // Keep the original release map intact. The public entry was added after cutover.
  expect(mapping).toHaveLength(154);
  for (const lang of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) {
    const path = '/app?lang=' + lang;
    mapping.push([oldOrigin + path, apexOrigin + path, '301']);
  }
  sources = await readFile(new URL('../../src/pages.config.js', import.meta.url), 'utf8');
  modes = {};
  for (const [label, mode] of [['off','info'], ['verify','apex-verify'], ['final','apex-redirect'], ['invalid','invalid-mode']]) {
    modes[label] = await launch(mode);
  }
  vi.unstubAllEnvs();
  vi.resetModules();
}, 30000);
afterAll(async () => {
  vi.unstubAllEnvs();
  for (const server of servers) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  if (dist) await rm(dist, { recursive: true, force: true });
});

describe('phase 7C — guarded public host migration', () => {
  it('defaults to info, validates the frozen exact route inventory and rejects a typo', () => {
    expect(mapping).toHaveLength(161);
    expect(new Set(mapping.map(x => x[0])).size).toBe(161);
    expect(new Set(mapping.map(x => x[1])).size).toBe(161);
    expect(modes.off.seo.PUBLIC_DISCOVERY_ORIGIN).toBe(oldOrigin);
    expect(modes.verify.seo.PUBLIC_DISCOVERY_ORIGIN).toBe(oldOrigin);
    expect(modes.final.seo.PUBLIC_DISCOVERY_ORIGIN).toBe(apexOrigin);
    expect(modes.invalid.config.PUBLIC_SITE_MODE).toBe('info');
    expect(modes.off.config.resolvePublicSiteMode(undefined)).toBe('info');
    const registered = [...sources.matchAll(/^\s+"([A-Za-z0-9]+)":\s*[A-Za-z0-9]+,/gm)].map(m => '/' + m[1]);
    expect(modes.final.migration.LEGACY_APP_PATHS.slice().sort()).toEqual(
      [...registered, '/KnowledgeStudio', '/AdminFeatureFlags', '/TherapistTraining', '/pdf-viewer'].sort());
  });

  it('keeps all 161 documents byte-identical in verification mode, then changes only the canonical origin in final mode', async () => {
    for (const [from, to, status] of mapping) {
      expect(status).toBe('301');
      const oldPath = csvUrl(from, oldOrigin), newPath = csvUrl(to, apexOrigin);
      expect(oldPath).toBe(newPath);
      const [before, retained, preview, after] = await Promise.all([
        send('off', old, oldPath), send('verify', old, oldPath),
        send('verify', apex, newPath), send('final', apex, newPath),
      ]);
      for (const result of [before, retained, preview, after]) {
        expect(result.status, oldPath).toBe(200);
        expect(result.headers['cache-control']).toBe('no-store');
        expect(result.headers['content-security-policy']).toBe(before.headers['content-security-policy']);
        expect(result.headers['set-cookie']).toBeUndefined();
      }
      expect(retained.body, oldPath).toBe(before.body);
      expect(preview.body, newPath).toBe(before.body);
      expect(preview.headers['x-robots-tag']).toBe('noindex, nofollow');
      expect(retained.headers['x-robots-tag']).toBeUndefined();
      expect(after.headers['x-robots-tag']).toBeUndefined();
      expect(after.body, newPath).toBe(before.body.replaceAll(old, apex));
      expect(after.body).toContain('<link rel="canonical" href="' + to + '">');
      expect(after.body).not.toContain('PRIVATE SHELL FIXTURE');
      const dom = new JSDOM(after.body, { url: to });
      try {
        const d = dom.window.document;
        expect(d.querySelectorAll('link[rel=alternate][hreflang]')).toHaveLength(8);
        expect([...d.querySelectorAll('link[rel=alternate]')].every(a => a.href.startsWith(apexOrigin + '/'))).toBe(true);
        expect(d.querySelector('meta[property="og:url"]').content).toBe(to);
        expect(d.querySelector('meta[property="og:image"]').content.startsWith(apexOrigin + '/art/share/')).toBe(true);
        expect(d.querySelectorAll('script,form')).toHaveLength(0);
      } finally { dom.window.close(); }
    }
  }, 90000);

  it('checks the complete one-to-one old info and www redirect matrix including HEAD', async () => {
    for (const [from, to] of mapping) {
      const path = csvUrl(from, oldOrigin);
      const [r, head, alias] = await Promise.all([
        send('final', old, path), send('final', old, path, { method:'HEAD' }), send('final', www, path),
      ]);
      for (const result of [r, head, alias]) {
        expect(result.status, from).toBe(301);
        expect(result.headers.location, from).toBe(to + '#');
        expect(result.headers['cache-control']).toBe('no-store');
        expect(result.headers['x-robots-tag']).toBeUndefined();
        expect(result.bytes.length).toBe(0);
      }
    }
  }, 60000);

  it('keeps verification mode reversible and generates the correct crawl policy and sitemap per host', async () => {
    const before = await send('off', old, '/sitemap.xml');
    expect(before.body).toBe(await readFile(new URL('../../public/sitemap.xml',import.meta.url),'utf8'));
    expect((await send('verify',old,'/sitemap.xml')).body).toBe(before.body);
    expect((await send('verify',apex,'/robots.txt')).body).toBe('User-agent: *\nDisallow: /\n');
    expect((await send('verify',www,'/features?lang=he')).headers.location).toBe(oldOrigin+'/features?lang=he#');
    expect((await send('verify',www,'/features?lang=he')).status).toBe(302);
    for (const host of [apex,www]) {
      const stagedSitemap = await send('verify',host,'/sitemap.xml');
      expect(stagedSitemap.status).toBe(302);
      expect(stagedSitemap.headers.location).toBe(oldOrigin+'/sitemap.xml#');
    }
    const final = await send('final',apex,'/sitemap.xml');
    expect(final.body).toBe(before.body.replaceAll(oldOrigin,apexOrigin));
    expect([...final.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1])).toEqual(mapping.map(x=>x[1]));
    for(const host of [old,www]){
      const r=await send('final',host,'/sitemap.xml');
      expect(r.status).toBe(301);expect(r.headers.location).toBe(apexOrigin+'/sitemap.xml#');
    }
    for(const host of [apex,old,www]){
      const r=await send('final',host,'/robots.txt');
      expect(r.status).toBe(200);expect(r.body).toContain('Sitemap: '+apexOrigin+'/sitemap.xml');
      for(const path of modes.final.seo.DISCOVERY_PATHS)expect(r.body).toContain('Allow: '+path+'?lang=');
      expect(r.body).not.toMatch(/Allow: \/(?:api|login|register|Home|Settings|native-auth-callback)/);
    }
    const rollback = await send('invalid',old,'/sitemap.xml');
    expect(rollback.body).toBe(before.body);
    expect((await send('invalid',apex,'/')).body).toContain('PRIVATE SHELL FIXTURE');
  });

  it('opens the localized public handoff without forwarding callback parameters or credentials', async () => {
    for (const host of [apex, www]) {
      for (const [language, expected] of [['he-IL', 'he'], ['it', 'it'], ['invalid', 'en']]) {
        const path = '/signin?lang=' + language + '&access_token=fixture&returnTo=/Journal&from_url=/Home';
        const r = await send('final', host, path);
        expect(r.status).toBe(302);
        expect(r.headers.location).toBe(apexOrigin + '/app?lang=' + expected + '#');
        expect(r.headers['referrer-policy']).toBe('no-referrer');
        expect(r.headers['cache-control']).toBe('no-store');
        expect(r.headers['set-cookie']).toBeUndefined();
        expect((await send('final', host, path, { method:'POST' })).status).toBe(405);
      }
    }
  });

  it('localizes plain Hebrew login links while preserving the legacy private flow', async () => {
    for (const host of [apex, www]) {
      for (const [path, language, dest] of [
        ['/login?lang=he', 'en-US', apexOrigin + '/app?lang=he'],
        ['/login?lang=he-IL', 'en-US', apexOrigin + '/app?lang=he'],
        ['/login', 'he-IL,he;q=0.9,en;q=0.8', apexOrigin + '/app?lang=he'],
        ['/signin', 'he', apexOrigin + '/app?lang=he'],
        ['/signin?lang=fr', 'he', apexOrigin + '/app?lang=fr'],
        ['/login?lang=en', 'he', 'https://' + app + '/login'],
        ['/login', 'he;q=0', 'https://' + app + '/login'],
        ['/login?lang=he&returnTo=/Journal', 'he', 'https://' + app + '/login?returnTo=%2FJournal'],
        ['/login?lang=he&code=fixture', 'he', 'https://' + app + '/login'],
        ['/login?lang=he&from_url=/Home', 'he', 'https://' + app + '/login?returnTo=%2FHome'],
      ]) {
        const r = await send('final', host, path, { headers: { 'Accept-Language': language } });
        expect(r.status).toBe(302);
        expect(r.headers.location).toBe(dest + '#');
        expect(r.headers['cache-control']).toBe('no-store');
        expect(r.headers['referrer-policy']).toBe('no-referrer');
        expect(r.headers['set-cookie']).toBeUndefined();
      }
    }
  });

  it('keeps app entry anonymous and separate from account actions on every host', async () => {
    const path = '/app?lang=he';
    const clean = await send('final', apex, path);
    const signed = await send('final', apex, path + '&returnTo=/Home&token=fixture-secret', {
      headers: { Cookie: 'session=fixture-secret', Authorization: 'Bearer fixture-secret' },
    });
    expect(clean.status).toBe(200);
    expect(signed.body).toBe(clean.body);
    expect(signed.headers['set-cookie']).toBeUndefined();
    expect(signed.headers['referrer-policy']).toBe('no-referrer');
    expect(clean.body).not.toMatch(/fixture-secret|PRIVATE SHELL|<script|<form|<iframe|<input|<video|<audio|media\.mindful-path|\/api\//i);
    expect(clean.body).toContain('href="https://app.mindful-path.me/signin?lang=he"');
    for (const route of ['/tour', '/pricing', '/terms', '/privacy', '/refunds', '/contact']) {
      expect(clean.body).toContain('href="' + route + '?lang=he"');
    }
    expect((await send('final', apex, path, { method: 'HEAD' })).body).toBe('');
    expect((await send('final', apex, path, { method: 'POST' })).status).toBe(405);
    expect((await send('final', apex, '/app/private')).status).toBe(404);
    for (const host of [app, legacy, 'other.example']) {
      const response = await send('final', host, path, { headers: { 'X-Forwarded-Host': apex } });
      expect(response.headers['x-robots-tag']).toBe('noindex, nofollow');
      expect(response.body).not.toContain('id="entry-heading"');
      expect((await send('final', host, '/robots.txt')).body).not.toContain('Allow: /app$');
    }
  });

  it('lets first-match crawlers reach the entire public sitemap and films but excludes app routes', async () => {
    for (const host of [apex, old, www]) {
      const { body } = await send('final', host, '/robots.txt');
      const rules = [...body.matchAll(/^(Allow|Disallow): (.+)$/gm)];
      const allowed = path => rules.find(([, , prefix]) => path.startsWith(prefix))?.[1] === 'Allow';
      for (const [, url] of mapping) expect(allowed(url.slice(apexOrigin.length)), url).toBe(true);
      for (const path of ['/', '/tour', '/film/info-01-en-v3.mp4', '/sitemap.xml']) expect(allowed(path)).toBe(true);
      for (const path of [...modes.final.migration.LEGACY_APP_PATHS, '/api/user', '/login', '/native-auth-callback', '/library-v1/MP01.mp4']) {
        expect(allowed(path), path).toBe(false);
        expect(allowed(path.toLowerCase()), path).toBe(false);
      }
    }
  });

  it('preserves normal app and Railway legacy routing and never moves native callbacks or association claims', async () => {
    for(const host of [app,legacy,'info.mindful-path.me.evil.test']){
      for(const path of ['/','/login','/native-auth-callback','/assets/private-bundle.js','/.well-known/assetlinks.json']){
        const before=await send('off',host,path);
        const after=await send('final',host,path,{headers:{'X-Forwarded-Host':apex}});
        expect(after.status).toBe(before.status);expect(after.body).toBe(before.body);
        expect(after.headers['x-robots-tag']).toBe(before.headers['x-robots-tag']);
        expect(after.headers['content-encoding']).toBe(before.headers['content-encoding']);
      }
      expect((await send('final',host,'/api/hebrew-forms-pilot/catalog')).status).toBe(401);
    }
    for(const host of [apex,www]){
      for(const path of ['/.well-known/assetlinks.json','/.well-known/apple-app-site-association','/apple-app-site-association','/native-auth-callback?access_token=fixture']){
        const r=await send('final',host,path);
        expect(r.status).toBe(404);expect(r.headers.location).toBeUndefined();
      }
    }
    const a=await send('off',legacy,'/.well-known/apple-app-site-association');
    const b=await send('final',legacy,'/.well-known/apple-app-site-association');
    expect(b.status).toBe(a.status);expect(b.body).toBe(a.body);
    expect((await send('final',old,'/.well-known/assetlinks.json')).body).toBe((await send('off',old,'/.well-known/assetlinks.json')).body);
  });

  it('allows only safe known legacy entry redirects and discards cross-host credentials, query and fragment material', async () => {
    for(const host of [apex,www]){
      for(const [path,target] of [
        ['/login','/login'],['/register','/register'],['/forgot-password?email=fixture@example.test','/forgot-password'],
        ['/reset-password?token=synthetic-token','/forgot-password'],['/Home','/Home'],['/Journal/?id=private-fixture','/Journal'],
        ['/login?returnTo=%2FSettings','/login?returnTo=%2FSettings'],
        ['/login?from_url=%2FHome','/login?returnTo=%2FHome'],
        ['/login?returnTo=https%3A%2F%2Fevil.test','/login'],
        ['/register?returnTo=%2F%2Fevil.test','/register'],
        ['/login?returnTo=%2FSettings%3Faccess_token%3Dfixture&access_token=fixture','/login'],
        ['/login?returnTo=%2FSettings%23secret&next=https%3A%2F%2Fevil.test','/login'],
      ]){
        const r=await send('final',host,path);
        expect(r.status,path).toBe(302);
        expect(r.headers.location,path).toBe('https://'+app+target+'#');
        expect(r.headers['x-robots-tag']).toBe('noindex, nofollow');
        expect(r.headers['referrer-policy']).toBe('no-referrer');
        expect(r.body).toBe('');
      }
    }
    for(const [path,target] of [
      ['/?lang=HE-il&token=synthetic','/?lang=he'],['/features/?lang=unknown&returnTo=https%3A%2F%2Fevil.test','/features?lang=en'],
      ['/knowledge/cbt-basics?lang=pt-BR&access_token=fixture','/knowledge/cbt-basics?lang=pt'],
    ]){
      const r=await send('final',old,path);
      expect(r.status).toBe(301);expect(r.headers.location).toBe(apexOrigin+target+'#');
    }
  });

  it('never routes unknown paths or private handlers through managed public hosts, even with forwarded headers', async () => {
    for(const mode of ['verify','final'])for(const host of [apex,old,www]){
      for(const path of ['/unrecognized','/server/index.mjs','/base44/entities/PrivateAttachment.jsonc','/api/hebrew-forms-pilot/catalog','/assets/private-bundle.js','/knowledge/not-an-article','/art/share/v1/unknown.jpg','/native-auth-callback?code=fixture','//evil.test/features','/a/../features','/%66eatures']){
        const r=await send(mode,host,path,{headers:{'X-Forwarded-Host':app}});
        expect(r.status,path+' '+host).toBe(404);
        expect(r.headers.location).toBeUndefined();expect(r.body).not.toContain('PRIVATE SHELL');
      }
      for(const path of ['/','/pricing','/robots.txt','/sitemap.xml','/login','/api/hebrew-forms-pilot/catalog']){
        const r=await send(mode,host,path,{method:'POST'});
        expect(r.status).toBe(405);expect(r.headers.allow).toBe('GET, HEAD');
      }
    }
  });

  it('keeps gzip, HEAD, cache policy and the exact public image bytes after switching host', async () => {
    for(const path of ['/?lang=he','/knowledge/cbt-basics?lang=en','/privacy?lang=pt']){
      const [plain,gzip,head]=await Promise.all([
        send('final',apex,path), send('final',apex,path,{headers:{'Accept-Encoding':'gzip'}}),
        send('final',apex,path,{method:'HEAD',headers:{'Accept-Encoding':'gzip'}}),
      ]);
      expect(gzip.headers['content-encoding']).toBe('gzip');
      expect(gunzipSync(gzip.bytes).equals(plain.bytes)).toBe(true);
      expect(head.headers['content-length']).toBe(gzip.headers['content-length']);
      expect(head.bytes.length).toBe(0);
    }
    const assets=await import('../../server/introduction/share-cards.mjs');
    for(const path of ['/art/botanical/garden-path-v2.webp',...assets.SHARE_ASSETS]){
      const expected=await readFile(new URL('../../public'+path,import.meta.url));
      for(const host of [old,apex]){
        const r=await send('final',host,path);
        expect(r.status,path).toBe(200);
        expect(r.bytes.equals(expected),path).toBe(true);
        expect(r.headers['cache-control']).toBe('public, max-age=86400, must-revalidate');
      }
    }
    const file=join(dist,'art','botanical','garden-path-v2.webp');
    await rm(file);
    try{
      const r=await send('final',apex,'/art/botanical/garden-path-v2.webp');
      expect(r.status).toBe(404);expect(r.headers['cache-control']).toBe('no-cache, must-revalidate');
      expect(r.body).not.toContain('PRIVATE SHELL');
    }finally{await writeFile(file,await readFile(new URL('../../public/art/botanical/garden-path-v2.webp',import.meta.url)))}
  }, 30000);
});
