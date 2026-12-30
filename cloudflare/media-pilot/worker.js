// The admin pilot and member library have independent grants. The app's bearer never becomes a media URL, a cookie or a stored value.
const host = 'https://media.mindful-path.me';
const appId = '69504b725a07f5aa75aeaf7d';
const origins = new Set(['https://app.mindful-path.me', 'https://mindful-path.me',
  'https://mindful-path-production-7704.up.railway.app', 'https://localhost', 'capacitor://localhost']);
// Stable CB numbers map to exact private keys. Never accept a bucket key from a client.
const originals = [
  'CBT Explained Simply – Episode 1.mp4',
  'CBT ABC Model Explained.mp4',
  'What Is Anxiety_.mp4',
  'Thoughts Are Not Facts.mp4',
  'Cognitive Distortions Explained.mp4',
  'CBT_ Thinking Traps.mp4',
  'CBT_Automatic Negative Thoughts.mp4',
  'Reframe Your Thoughts.mp4',
  'Mastering Cognitive Distortions.mp4',
  'Uncover Core Beliefs.mp4',
  'CBT for Anxiety Relief.mp4',
  'Depression_ Understanding CBT.mp4',
  'CBT for Phobias.mp4',
  'CBT for Social Anxiety.mp4',
  'Conquer Flying Fear.mp4',
  'Practical CBT Tools.mp4',
  'Tame Your Worries.mp4',
];
function libraryKey(path, englishPilot) {
  // Activate only after the timed, reviewed English source is present in private storage.
  if (englishPilot === '1' && path === '/library-v1/MP01.en.vtt') return path.slice(1);
  if (/^\/library-v1\/W0[0-8]\.(?:mp4|(?:en|he|es|fr|de|it|pt)\.vtt)$/.test(path)) return path.slice(1);
  if (/^\/library-v1\/(?:TC(?:0[1-9]|10)\.(?:mp4|(?:en|he|es|fr|de|it|pt)\.vtt)|covers10\.json)$/.test(path)) return path.slice(1);
  const film = /^\/library-v1\/CB(0[1-9]|1[0-7])\.mp4$/.exec(path);
  if (film) return 'legacy-cbt/' + originals[Number(film[1]) - 1];
  if (/^\/library-v1\/CB(?:0[1-9]|1[0-7])\.(?:he|es|fr|de|it|pt)\.vtt$/.test(path)) return path.slice(1);
  if (/^\/library-v1\/(?:MP(?:0[1-9]|[1-4][0-9]|5[0-6])\.(?:mp4|(?:he|es|fr|de|it|pt)\.vtt)|covers[0-9]\.json)$/.test(path)) {
    return path.slice(1);
  }
  return null;
}
const ttl = 480;
const asset = /^\/MP01-v1\.(mp4|(?:he|es|fr|de|it|pt)\.vtt)$/;
const keyFor = id => host + '/_private/' + id;

async function authorize(bearer, library, viewer = null) {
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
  if (viewer !== null && me.id !== viewer) return 403;
  if ((!library && me.role !== 'admin') || me.mp_account_deletion_pending) return 403;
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
    const library = path.startsWith('/library-v1/');
    const session = path === (library ? '/library-v1/session' : '/session');
    const key = library ? libraryKey(path, env.MP01_EN_CAPTIONS) : asset.test(path) && path.slice(1);
    if (!session && !key) return reply(404);
    const cookie = library ? '__Host-mplibrary' : '__Host-mp01';
    // Project previews are read-only, bearer-only and never share a media session.
    const preview = library && !session && [
      'https://preview--mindful-path-75aeaf7d.base44.app',
      'https://preview-sandbox--69504b725a07f5aa75aeaf7d.base44.app',
    ].includes(origin);
    if (!preview && !origins.has(origin)) return reply(403);
    headers.set('Access-Control-Allow-Origin', origin);
    if (!preview) headers.set('Access-Control-Allow-Credentials', 'true');
    headers.set('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges');
    if (method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', preview ? 'GET, HEAD, OPTIONS' : 'POST, DELETE, GET, HEAD, OPTIONS');
      headers.set('Access-Control-Allow-Headers', preview ? 'Authorization, Range, X-MP-Viewer' : 'Authorization, Range');
      headers.set('Access-Control-Max-Age', '600');
      return reply(204);
    }
    try {
      const id = request.headers.get('Cookie')?.split(';').map(pair => pair.trim())
        .find(pair => pair.startsWith(cookie + '='))?.slice(cookie.length + 1);
      if (id && !/^[a-f0-9-]{36}$/.test(id)) return reply(401);
      const bearer = request.headers.get('Authorization');
      if (session) {
        if (method === 'DELETE') {
          if (id) await caches.default.delete(keyFor(cookie + '/' + id));
          headers.set('Set-Cookie', cookie + '=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
          return reply(204);
        }
        if (method !== 'POST') return reply(405);
        const status = await authorize(bearer, library);
        if (status !== 200) return reply(status);
        const ticket = crypto.randomUUID();
        const until = Date.now() + ttl * 1000;
        await caches.default.put(keyFor(cookie + '/' + ticket), new Response(JSON.stringify({ origin, until }), {
          headers: { 'Cache-Control': 'max-age=' + ttl }
        }));
        headers.set('Set-Cookie', cookie + '=' + ticket + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + ttl);
        return reply(204);
      }
      if (!['GET','HEAD'].includes(method)) return reply(405);
      const viewer = preview ? request.headers.get('X-MP-Viewer') : null;
      if (preview && (!viewer || !bearer || id)) return reply(401);
      if (bearer) {
        // WebViews that block cookies fetch blobs with their current app credentials.
        const status = await authorize(bearer, library, viewer);
        if (status !== 200) return reply(status);
      } else {
        const hit = id && await caches.default.match(keyFor(cookie + '/' + id));
        const grant = hit && await hit.json();
        if (grant?.origin !== origin || !(grant.until > Date.now())) return reply(401);
      }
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
      headers.set('Content-Type', key.endsWith('.mp4') ? 'video/mp4'
        : key.endsWith('.json') ? 'application/json' : 'text/vtt; charset=utf-8');
      return reply(range ? 206 : 200, object?.body || null);
    } catch {
      return reply(503);
    }
  }
};
