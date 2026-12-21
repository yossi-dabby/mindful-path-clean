// MP01 only. The app's bearer never becomes a media URL, a cookie or a stored value.
const host = 'https://media.mindful-path.me';
const appId = '69504b725a07f5aa75aeaf7d';
const origins = new Set(['https://app.mindful-path.me', 'https://mindful-path.me',
  'https://mindful-path-production-7704.up.railway.app', 'https://localhost', 'capacitor://localhost']);
const cookie = '__Host-mp01';
const ttl = 480;
const asset = /^\/MP01-v1\.(mp4|(?:he|es|fr|de|it|pt)\.vtt)$/;
const keyFor = id => host + '/_private/' + id;

async function authorize(bearer) {
  if (!/^Bearer [^\s,]{8,8192}$/.test(bearer || '')) return 401;
  const headers = { Authorization: bearer, 'X-App-Id': appId, 'Base44-App-Id': appId, 'Content-Type': 'application/json' };
  async function lookup(path, init = {}) {
    const result = await fetch('https://base44.app/api/apps/' + appId + path, {
      ...init, headers, redirect: 'manual', signal: AbortSignal.timeout(8000),
    });
    if (result.status === 401 || result.status === 403) return null;
    if (!result.ok) throw Error('Unavailable');
    return result.json();
  }
  const me = await lookup('/entities/User/me');
  if (!me?.id) return 401;
  if (me.role !== 'admin' || me.mp_account_deletion_pending) return 403;
  const grant = await lookup('/functions/accountAccess', { method: 'POST', body: '{"action":"status"}' });
  return grant?.schema_version === 1 && grant.user_id === me.id && grant.policy_version === '2026-11-11'
    && grant.eligible === true && grant.adult_status === 'confirmed' && !grant.deletion_pending ? 200 : 403;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const method = request.method;
    const origin = request.headers.get('Origin');
    const headers = new Headers({
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Vary': 'Origin',
      'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    });
    const reply = (status, body = null) => new Response(body, { status, headers });
    const path = url.pathname;
    if (url.origin !== host || url.search) return reply(404);
    if (path === '/health' && method === 'GET') return env.PILOT ? reply(200, 'MP01 online') : reply(503);
    if (path !== '/session' && !asset.test(path)) return reply(404);
    if (!origins.has(origin)) return reply(403);
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges');
    if (method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST, DELETE, GET, HEAD, OPTIONS');
      headers.set('Access-Control-Allow-Headers', 'Authorization, Range');
      headers.set('Access-Control-Max-Age', '600');
      return reply(204);
    }
    try {
      const id = request.headers.get('Cookie')?.match(/(?:^|; *)__Host-mp01=([a-f0-9-]{36})(?:;|$)/)?.[1];
      const bearer = request.headers.get('Authorization');
      if (path === '/session') {
        if (method === 'DELETE') {
          if (id) await caches.default.delete(keyFor(id));
          headers.set('Set-Cookie', cookie + '=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
          return reply(204);
        }
        if (method !== 'POST') return reply(405);
        const status = await authorize(bearer);
        if (status !== 200) return reply(status);
        const ticket = crypto.randomUUID();
        const until = Date.now() + ttl * 1000;
        await caches.default.put(keyFor(ticket), new Response(JSON.stringify({ origin, until }), {
          headers: { 'Cache-Control': 'max-age=' + ttl }
        }));
        headers.set('Set-Cookie', cookie + '=' + ticket + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + ttl);
        return reply(204);
      }
      if (!['GET','HEAD'].includes(method)) return reply(405);
      if (bearer) {
        // WebViews that block cookies fetch blobs with their current app credentials.
        const status = await authorize(bearer);
        if (status !== 200) return reply(status);
      } else {
        const hit = id && await caches.default.match(keyFor(id));
        const grant = hit && await hit.json();
        if (grant?.origin !== origin || !(grant.until > Date.now())) return reply(401);
      }
      const key = path.slice(1);
      const file = await env.PILOT.head(key);
      if (!file) return reply(404);
      const size = file.size;
      let start = 0, end = size - 1;
      const range = request.headers.get('Range');
      if (range !== null) {
        const match = /^bytes=(\d{0,12})-(\d{0,12})$/.exec(range);
        if (match?.[1]) {
          start = Number(match[1]);
          if (match[2]) end = Math.min(end, Number(match[2]));
        } else start = Math.max(0, size - Number(match?.[2] || 0));
        if (!match || start > end) {
          headers.set('Content-Range', 'bytes */' + size);
          return reply(416);
        }
        headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
      }
      const length = end - start + 1;
      const object = method === 'GET' && await env.PILOT.get(key, {
        onlyIf: { etagMatches: file.etag }, range: { offset: start, length }
      });
      if (method === 'GET' && !object?.body) return reply(503);
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Content-Length', String(length));
      headers.set('Content-Type', key.endsWith('.mp4') ? 'video/mp4' : 'text/vtt; charset=utf-8');
      return reply(range ? 206 : 200, object?.body || null);
    } catch {
      return reply(503);
    }
  }
};
