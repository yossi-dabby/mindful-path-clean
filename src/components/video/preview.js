// Only the two project-specific editor frames. The published platform alias
// can offer a link to the app, but never gets preview media permissions.
export const isVideoPreview = origin => [
  'https://preview--mindful-path-75aeaf7d.base44.app',
  'https://preview-sandbox--69504b725a07f5aa75aeaf7d.base44.app',
].includes(origin);
export const showAppLink = origin => isVideoPreview(origin) || origin === 'https://mindful-path-75aeaf7d.base44.app';

export function memberHeaders(token, viewerId) {
  const headers = { Authorization: 'Bearer ' + token };
  if (isVideoPreview(location.origin)) {
    if (!viewerId) throw Error('SIGN_IN');
    headers['X-MP-Viewer'] = viewerId;
  }
  return headers;
}

export const validFilm = id => typeof id === 'string' && /^(MP(0[1-9]|[1-4][0-9]|5[0-6])|CB(0[1-9]|1[0-7])|TC(0[1-9]|10))$/.test(id);

// One-time random salt per link. This hint can only block a mistaken switch
// of accounts. It grants no access and never replaces the app's own login.
// Keep the comparison in the fragment, outside the request and server logs.
async function accountHint(nonce, id, viewerId) {
  const bytes = new TextEncoder().encode(JSON.stringify(['viewer-v1', nonce, id, viewerId]));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

export async function playerLink(id, viewerId) {
  if (!validFilm(id) || !viewerId) return null;
  const nonce = crypto.randomUUID();
  const hint = await accountHint(nonce, id, viewerId);
  return 'https://app.mindful-path.me/VideoPlayer?film=' + id + '&fromPreview=1#' + nonce + '.' + hint;
}

export async function matchesViewer(hash, id, viewerId) {
  if (!validFilm(id) || !viewerId || !/^#[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(hash)) return false;
  const [nonce, hint] = hash.slice(1).split('.');
  return hint === await accountHint(nonce, id, viewerId);
}
