import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../cloudflare/media-pilot/worker.js';
import { isPilotAdmin, pilotLabels } from '../../src/components/video/pilot.js';

const host = 'https://media.mindful-path.me';
const origin = 'https://app.mindful-path.me';
const auth = { Authorization: 'Bearer synthetic-test-only' };
const movie = '/MP01-v1.mp4';
const me = { id: 'synthetic', role: 'admin' };
const grant = { schema_version: 1, user_id: me.id, policy_version: '2026-11-11', eligible: true, adult_status: 'confirmed' };
function prepare(user = me, access = grant) {
  const store = new Map();
  vi.stubGlobal('caches', { default: { put: (key, value) => store.set(key, value),
    match: key => store.get(key)?.clone(), delete: key => store.delete(key) } });
  vi.stubGlobal('fetch', vi.fn(async url => Response.json(url.endsWith('/me') ? user : access)));
  const bucket = { head: vi.fn(async () => ({ size: 10, etag: 'v1' })),
    get: vi.fn(async (_, { range: { offset, length } }) => ({ body: '0123456789'.slice(offset, offset + length) })) };
  const run = (path = movie, headers = {}, method = 'GET') =>
    worker.fetch(new Request(host + path, { headers: { Origin: origin, ...headers }, method }), { PILOT: bucket });
  return { run, bucket };
}
afterEach(() => vi.unstubAllGlobals());

describe('MP01 admin pilot', () => {
  it('rejects unknown files and missing credentials before reading storage', async () => {
    const { run, bucket } = prepare();
    expect((await run()).status).toBe(401);
    expect((await run('/MP01-v1.he.vtt')).status).toBe(401);
    expect((await run('/MP02-v1.mp4', auth)).status).toBe(404);
    expect((await run(movie + '?token=synthetic', auth)).status).toBe(404);
    expect((await run(movie, { Origin: 'https://elsewhere.invalid', ...auth })).status).toBe(403);
    expect((await run(movie, auth, 'PUT')).status).toBe(405);
    expect(bucket.head).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([[{ ...me, role: 'user' }, grant], [me, { ...grant, user_id: 'other' }],
    [me, { ...grant, eligible: false }], [me, { ...grant, adult_status: 'pending' }],
    [{ ...me, mp_account_deletion_pending: true }, grant]])('rejects ineligible identities', async (user, status) => {
    const { run, bucket } = prepare(user, status);
    expect((await run('/session', auth, 'POST')).status).toBe(403);
    expect((await run(movie, auth)).status).toBe(403);
    expect(bucket.get).not.toHaveBeenCalled();
  });
  it('uses a short HttpOnly grant scoped to the issuing origin, then revokes it', async () => {
    const { run } = prepare();
    const result = await run('/session', auth, 'POST');
    const cookie = result.headers.get('set-cookie');
    expect(result.status).toBe(204);
    expect(cookie).toContain('Secure; HttpOnly; SameSite=Strict; Max-Age=480');
    expect(cookie).not.toContain('synthetic');
    const headers = { Cookie: cookie.split(';')[0] };
    expect((await run(movie, headers, 'HEAD')).status).toBe(200);
    expect((await run(movie, { ...headers, Origin: 'https://localhost' })).status).toBe(401);
    expect((await run('/session', headers, 'DELETE')).status).toBe(204);
    expect((await run(movie, headers)).status).toBe(401);
  });
  it('serves seeks and suffix ranges and rejects invalid ranges', async () => {
    const { run } = prepare();
    for (const [range, body] of [['0-1', '01'], ['7-', '789'], ['-2', '89'], ['8-15', '89']]) {
      const response = await run(movie, { ...auth, Range: 'bytes=' + range });
      expect(response.status).toBe(206);
      expect(response.headers.get('Cache-Control')).toContain('no-store');
      expect(response.headers.get('Content-Length')).toBe(String(body.length));
      expect(await response.text()).toBe(body);
    }
    for (const range of ['9-1', '10-', '-0', '-', '1-3,5-7']) {
      expect((await run(movie, { ...auth, Range: 'bytes=' + range })).status).toBe(416);
    }
  });
  it('supports exactly six subtitle locales plus off and checks user role', async () => {
    const { run } = prepare();
    for (const lang of ['he','fr','es','de','it','pt']) {
      expect(pilotLabels(lang + '-XX').initial).toBe(lang);
      const result = await run('/MP01-v1.' + lang + '.vtt', auth);
      expect(result.headers.get('Content-Type')).toBe('text/vtt; charset=utf-8');
    }
    expect(pilotLabels('en').initial).toBe('');
    expect(isPilotAdmin({ user: me, isAuthenticated: true })).toBe(true);
    expect(isPilotAdmin({ user: me, isAuthenticated: false })).toBe(false);
    expect(isPilotAdmin({ user: { id: '1', role: 'user' }, isAuthenticated: true })).toBe(false);
  });
});

describe('Registered library access', () => {
  const member = { ...me, role: 'user' };
  const root = '/library-v1/';
  const path = root + 'MP21.mp4';
  it('gates tutorials, captions and artwork before touching R2 and supports member seeking', async () => {
    const denied = prepare(member, { ...grant, eligible: false });
    for (const name of ['W00.mp4', 'W07.he.vtt', 'W08.mp4', 'W08.en.vtt', 'TC08.mp4', 'TC08.en.vtt', 'TC08.he.vtt', 'covers10.json']) {
      expect((await denied.run(root + name)).status).toBe(401);
      expect((await denied.run(root + name, auth)).status).toBe(403);
    }
    expect(denied.bucket.head).not.toHaveBeenCalled();
    const { run } = prepare(member);
    const part = await run(root + 'TC08.mp4', { ...auth, Range: 'bytes=2-5' });
    expect(part.status).toBe(206);
    expect(await part.text()).toBe('2345');
    expect(part.headers.get('Cache-Control')).toContain('no-store');
  });
  it('maps exactly 92 films, 571 subtitles and eleven art bundles to their private keys', async () => {
    const { libraryCatalog } = await import('../../src/components/video/catalog.js');
    const { items } = libraryCatalog('en');
    const { run, bucket } = prepare(member);
    const files = new Map();
    for (const item of items) {
      files.set(item.id + '.mp4', item.file && 'legacy-cbt/' + item.file);
      for (const lang of ['he', 'es', 'fr', 'de', 'it', 'pt']) files.set(item.id + '.' + lang + '.vtt', null);
    }
    for (let i = 1; i <= 10; i++) files.set('TC' + String(i).padStart(2, '0') + '.en.vtt', null);
    for (let i = 0; i <= 10; i++) files.set('covers' + i + '.json', null);
    for (let i = 0; i <= 8; i++) {
      files.set('W0' + i + '.mp4', null);
      for (const lang of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) files.set('W0' + i + '.' + lang + '.vtt', null);
    }
    expect(files.size).toBe(674);
    for (const [name, legacy] of files) {
      const response = await run(root + name, { ...auth, Origin: 'https://localhost' }, 'HEAD');
      expect(response.status, name).toBe(200);
      expect(response.headers.get('Content-Type')).toBe(name.endsWith('.json') ? 'application/json'
        : name.endsWith('.mp4') ? 'video/mp4' : 'text/vtt; charset=utf-8');
      expect(bucket.head).toHaveBeenLastCalledWith(legacy || 'library-v1/' + name);
    }
    expect(bucket.get).not.toHaveBeenCalled();
  });
  it('keeps the admin preview separate and limits renewable member access to the right origin', async () => {
    const { run, bucket } = prepare(member);
    expect((await run('/session', auth, 'POST')).status).toBe(403);
    expect((await run(movie, auth)).status).toBe(403);
    const session = await run(root + 'session', auth, 'POST');
    expect(session.status).toBe(204);
    const Cookie = session.headers.get('set-cookie').split(';')[0];
    expect(Cookie).toMatch(/^__Host-mplibrary=/);
    expect((await run(movie, { Cookie })).status).toBe(401);
    expect((await run(movie, { Cookie: Cookie.replace('mplibrary', 'mp01') })).status).toBe(401);
    expect((await run(path, { Cookie, Origin: 'https://localhost' })).status).toBe(401);
    expect(bucket.head).not.toHaveBeenCalled();
    const track = root + 'CB17.pt.vtt';
    const caption = await run(track, { Cookie });
    expect(caption.status).toBe(200);
    expect(caption.headers.get('content-type')).toBe('text/vtt; charset=utf-8');
    expect(caption.headers.get('cache-control')).toContain('no-store');
    expect(bucket.get).toHaveBeenLastCalledWith('library-v1/CB17.pt.vtt', expect.anything());
    const result = await run(path, { Cookie, Range: 'bytes=1-3' });
    expect(result.status).toBe(206);
    expect(result.headers.get('content-range')).toBe('bytes 1-3/10');
    expect(await result.text()).toBe('123');
    expect((await run(root + 'session', { Cookie }, 'DELETE')).status).toBe(204);
    expect((await run(path, { Cookie })).status).toBe(401);
    expect((await run(track, { Cookie })).status).toBe(401);
  });
  it('keeps English captions behind the same MP01 member checks', async () => {
    const { run, bucket } = prepare(member);
    const pilot = root + 'MP01.en.vtt';
    expect((await run(pilot)).status).toBe(401);
    expect((await run(pilot, { ...auth, Origin: 'https://elsewhere.invalid' })).status).toBe(403);
    expect((await run(root + 'MP02.en.vtt', auth)).status).toBe(404);
    expect(bucket.head).not.toHaveBeenCalled();
    expect((await run(pilot, auth, 'HEAD')).status).toBe(200);
    expect(bucket.head).toHaveBeenCalledWith('library-v1/MP01.en.vtt');
    const { availableCaptions } = await import('../../src/components/video/pilot.js');
    expect(availableCaptions('MP01').en).toBe('English');
    expect(availableCaptions('MP02').en).toBeUndefined();
    expect(availableCaptions().en).toBeUndefined();
    const track = await run(pilot, auth);
    expect(track.status).toBe(200);
    expect(track.headers.get('content-type')).toBe('text/vtt; charset=utf-8');
    expect(track.headers.get('cache-control')).toContain('no-store');
  });
  it('rejects anonymous, cross-site, invalid or non-catalog objects before storage', async () => {
    const { run, bucket } = prepare(member);
    for (const name of ['W09.mp4','W00.en.vtt?x=1','W1.mp4','W08.xx.vtt','W10.mp4','MP00.mp4','MP57.mp4','MP99.mp4','MP02.en.vtt','MP01.en.vtt?x=1','MP01.EN.vtt','CB18.mp4','CB00.he.vtt','CB18.fr.vtt','CB01.en.vtt','CB01.HE.vtt','CB01.he.vtt?x=1','CB00.mp4','covers11.json','TC00.mp4','TC11.mp4','TC1.mp4','TC08.xx.vtt','TC08.en.vtt?x=1',
      'MP01.mp4?x=1','legacy-cbt/CB01.mp4','MP01-v1.mp4','%2FMP01.mp4']) {
      expect((await run(root + name, auth)).status, name).toBe(404);
    }
    for (const name of ['MP01.he.vtt','MP01.en.vtt','MP21.mp4','MP22.mp4','MP56.mp4','MP56.pt.vtt','covers9.json','TC10.mp4','TC01.en.vtt','covers10.json','CB01.mp4','CB01.he.vtt','CB17.pt.vtt','covers2.json']) {
      expect((await run(root + name)).status).toBe(401);
      expect((await run(root + name, { ...auth, Origin: 'https://elsewhere.invalid' })).status).toBe(403);
    }
    expect(bucket.head).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([{ eligible: false }, { adult_status: 'pending' }, { user_id: 'other' },
    { deletion_pending: true }, { policy_version: 'old' }, { schema_version: 2 }])('fails closed on %j', async fields => {
    const { run, bucket } = prepare(member, { ...grant, ...fields });
    expect((await run(root + 'session', auth, 'POST')).status).toBe(403);
    expect((await run(path, auth)).status).toBe(403);
    expect(bucket.head).not.toHaveBeenCalled();
  });
  it('blocks a pending deletion irrespective of an earlier eligibility decision', async () => {
    const { run, bucket } = prepare({ ...member, mp_account_deletion_pending: true });
    expect((await run(path, auth)).status).toBe(403);
    expect(bucket.head).not.toHaveBeenCalled();
  });
});

describe('Project preview media access', () => {
  const path = '/library-v1/MP56.mp4';
  const previews = [
    'https://preview--mindful-path-75aeaf7d.base44.app',
    'https://preview-sandbox--69504b725a07f5aa75aeaf7d.base44.app',
  ];
  it.each(previews)('limits %s to member reads with matching credentials', async Origin => {
    const { run, bucket } = prepare({ ...me, role: 'user' });
    const headers = { Origin, ...auth, 'X-MP-Viewer': me.id };
    const preflight = await run(path, { Origin }, 'OPTIONS');
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(Origin);
    expect(preflight.headers.get('Access-Control-Allow-Methods')).toBe('GET, HEAD, OPTIONS');
    expect(preflight.headers.get('Access-Control-Allow-Headers')).toContain('X-MP-Viewer');
    expect(preflight.headers.has('Access-Control-Allow-Credentials')).toBe(false);
    for (const asset of [movie, '/session', '/library-v1/session']) {
      for (const method of ['OPTIONS','GET','POST','DELETE']) expect((await run(asset, headers, method)).status).toBe(403);
    }
    expect((await run(path, { Origin, ...auth })).status).toBe(401);
    expect((await run(path, { Origin, 'X-MP-Viewer': me.id })).status).toBe(401);
    expect((await run(path, { ...headers, Cookie: '__Host-mplibrary=' + crypto.randomUUID() })).status).toBe(401);
    expect((await run(path, { ...headers, 'X-MP-Viewer': 'another-account' })).status).toBe(403);
    expect((await run(path, headers, 'POST')).status).toBe(405);
    expect(bucket.head).not.toHaveBeenCalled();
    for (const asset of [path, '/library-v1/CB17.mp4', '/library-v1/MP01.he.vtt', '/library-v1/covers0.json']) {
      expect((await run(asset, headers, 'HEAD')).status).toBe(200);
      const response = await run(asset, { ...headers, Range: 'bytes=0-2' });
      expect(response.status).toBe(206);
      expect(response.headers.has('Set-Cookie')).toBe(false);
      expect(await response.text()).toBe('012');
    }
  });
  it('does not trust shared domains, suffixes, unconfirmed adults or pending deletions', async () => {
    const { run, bucket } = prepare();
    for (const Origin of ['https://mindful-path-75aeaf7d.base44.app', 'https://app.base44.com',
      previews[0] + '.example.org', 'https://preview--other.base44.app', 'null']) {
      const r = await run(path, { Origin, ...auth, 'X-MP-Viewer': me.id });
      expect(r.status).toBe(403);
      expect(r.headers.has('Access-Control-Allow-Origin')).toBe(false);
    }
    expect(bucket.head).not.toHaveBeenCalled();
    for (const fields of [{ adult_status: 'pending' }, { deletion_pending: true }, { user_id: 'other' }]) {
      const denied = prepare(me, { ...grant, ...fields });
      expect((await denied.run(path, { Origin: previews[0], ...auth, 'X-MP-Viewer': me.id })).status).toBe(403);
      expect(denied.bucket.head).not.toHaveBeenCalled();
    }
  });
});
