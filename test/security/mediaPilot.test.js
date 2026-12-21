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
