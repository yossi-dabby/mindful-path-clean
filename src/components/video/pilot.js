import { memberHeaders, validFilm } from './preview.js';
const server = 'https://media.mindful-path.me';
const options = { cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };
export const captions = { he: 'עברית', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português' };
const isWeekFilm = id => typeof id === 'string' && /^W0[0-8]$/.test(id);
const tutorialCaptions = { en: 'English', ...captions };
export const availableCaptions = id => (
  id?.startsWith('TC') || isWeekFilm(id) || id === 'MP01'
) ? tutorialCaptions : captions;
const captionKey = viewerId => 'mp:caption-language:v1:' + viewerId;
export function captionPreference(viewerId, fallback, id) {
  if (!viewerId) return fallback;
  try {
    const value = window.localStorage.getItem(captionKey(viewerId));
    if (value === '' || Object.hasOwn(availableCaptions(id), value)) return value;
  } catch { /* Some webviews disallow durable preferences. */ }
  return fallback;
}

export function rememberCaption(viewerId, code, id) {
  if (!viewerId || (code !== '' && !Object.hasOwn(availableCaptions(id), code))) return;
  try { window.localStorage.setItem(captionKey(viewerId), code); }
  catch { /* The current selection still works in memory. */ }
}

export function resetCaption(viewerId) {
  if (!viewerId) return;
  try { window.localStorage.removeItem(captionKey(viewerId)); }
  catch { /* Still reset the current session. */ }
}

const playerControls = {
  en: ['Full screen', 'Exit full screen', 'Full screen is unavailable here.', 'Use default subtitles'],
  he: ['מסך מלא', 'יציאה ממסך מלא', 'לא ניתן לפתוח כאן מסך מלא.', 'חזרה לברירת המחדל של הכתוביות'],
  es: ['Pantalla completa', 'Salir de pantalla completa', 'La pantalla completa no está disponible aquí.', 'Restablecer subtítulos'],
  fr: ['Plein écran', 'Quitter le plein écran', 'Le plein écran est indisponible ici.', 'Réinitialiser les sous-titres'],
  de: ['Vollbild', 'Vollbild beenden', 'Vollbild ist hier nicht verfügbar.', 'Untertitel zurücksetzen'],
  it: ['Schermo intero', 'Esci da schermo intero', 'Schermo intero non disponibile qui.', 'Ripristina sottotitoli'],
  pt: ['Ecrã inteiro', 'Sair do ecrã inteiro', 'O ecrã inteiro não está disponível aqui.', 'Repor legendas'],
};

const copy = {
  en: ['Why did the shoes go back?', 'Admin preview', 'Subtitles', 'Off', 'English audio', 'Loading video…', 'Video unavailable', 'Retry', 'Subtitles unavailable'],
  he: ['למה הנעליים חזרו לארון?', 'תצוגה למנהלים', 'כתוביות', 'ללא כתוביות', 'קריינות באנגלית', 'טוען את הסרטון…', 'הסרטון אינו זמין', 'ניסיון חוזר', 'הכתוביות אינן זמינות'],
  es: ['¿Por qué guardó los zapatos?', 'Vista de administrador', 'Subtítulos', 'Desactivados', 'Audio en inglés', 'Cargando vídeo…', 'Vídeo no disponible', 'Reintentar', 'Subtítulos no disponibles'],
  fr: ['Pourquoi a-t-il rangé ses chaussures ?', 'Aperçu admin', 'Sous-titres', 'Désactivés', 'Audio en anglais', 'Chargement…', 'Vidéo indisponible', 'Réessayer', 'Sous-titres indisponibles'],
  de: ['Warum hat er die Schuhe zurückgestellt?', 'Admin-Vorschau', 'Untertitel', 'Aus', 'Englischer Ton', 'Video wird geladen…', 'Video nicht verfügbar', 'Erneut versuchen', 'Untertitel nicht verfügbar'],
  it: ['Perché ha rimesso via le scarpe?', 'Anteprima amministratore', 'Sottotitoli', 'Disattivati', 'Audio in inglese', 'Caricamento…', 'Video non disponibile', 'Riprova', 'Sottotitoli non disponibili'],
  pt: ['Por que guardou os sapatos?', 'Prévia do administrador', 'Legendas', 'Desativadas', 'Áudio em inglês', 'Carregando…', 'Vídeo indisponível', 'Tentar novamente', 'Legendas indisponíveis'],
};
export function pilotLabels(locale) {
  const lang = (locale || 'en').split('-')[0];
  const [title, preview, label, off, audio, loading, error, retry, trackError] = Object.hasOwn(copy, lang) ? copy[lang] : copy.en;
  const [expand, collapse, unavailable, reset] = Object.hasOwn(playerControls, lang) ? playerControls[lang] : playerControls.en;
  return { title, preview, label, off, audio, loading, error, retry, trackError, expand, collapse, unavailable, reset,
    initial: Object.hasOwn(captions, lang) ? lang : '' };
}

export function isPilotAdmin(auth) {
  return Boolean(auth.isAuthenticated && auth.user?.id && auth.user.role === 'admin' && !auth.user.mp_account_deletion_pending);
}

// A session cookie is shared by tabs of the same collection. Keep a shared Web Lock
// while streaming. Only the last tab can get the exclusive lock to revoke it.
async function openStream(signal, get, headers, video, root) {
  const name = root === server ? 'mindful-path-mp01' : 'mindful-path-library';
  const locks = navigator.locks;
  if (!locks?.request) return false;
  return new Promise((resolve, reject) => {
    let entered = false;
    locks.request(name, { mode: 'shared', signal }, async () => {
      entered = true;
      const session = await get(root + '/session', { method: 'POST', headers, credentials: 'include' });
      if (!session.ok) throw Error('NO_ACCESS');
      const response = await get(video, { method: 'HEAD', credentials: 'include' });
      signal.throwIfAborted();
      resolve(response.ok);
      if (response.ok) {
        await new Promise(release => signal.addEventListener('abort', release, { once: true }));
      }
    }).catch(reject).then(async () => {
      // Report the original error first. Even an interrupted HEAD may have
      // received a cookie, so check for other viewers on either exit path.
      if (!entered) return;
      await locks.request(name, { mode: 'exclusive', ifAvailable: true }, async lock => {
        if (!lock) return;
        await fetch(root + '/session', {
          ...options, method: 'DELETE', credentials: 'include', keepalive: true, signal: AbortSignal.timeout(5000)
        });
      });
    }).catch(() => {
      // The short server-side expiry still applies if cleanup cannot reach the worker.
    });
  });
}

// Native WebViews and third-party cookie restrictions require a fetch fallback.
// Playback URLs never contain the app token. Clean up all temporary URLs on exit.
export async function openPilot(signal, options) {
  return openMedia(signal, null, options);
}

const library = server + '/library-v1';

export async function loadCovers(group, signal, viewerId) {
  if (![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(group)) throw Error('INVALID_ART');
  const token = window.localStorage.getItem('base44_access_token');
  if (!token) throw Error('SIGN_IN');
  const response = await fetch(library + '/covers' + group + '.json', {
    ...options, headers: memberHeaders(token, viewerId), credentials: 'omit', signal
  });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) throw Error('UNAVAILABLE');
  return response.json();
}

export function openLibrary(signal, id, options) {
  if (!validFilm(id) && !isWeekFilm(id)) throw Error('UNKNOWN_VIDEO');
  return openMedia(signal, id, options);
}

async function openMedia(signal, id, { buffered = false, onFailure, viewerId } = {}) {
  const token = window.localStorage.getItem('base44_access_token');
  if (!token) throw Error('SIGN_IN');
  const headers = id ? memberHeaders(token, viewerId) : { Authorization: 'Bearer ' + token };
  const root = id ? library : server;
  const path = root + '/' + (id || 'MP01-v1');
  const video = path + '.mp4';
  const track = code => {
    if (typeof code !== 'string' || !Object.hasOwn(availableCaptions(id), code)) throw Error('INVALID_LANGUAGE');
    return path + '.' + code + '.vtt';
  };
  const sameSite = ['https://app.mindful-path.me', 'https://mindful-path.me'].includes(location.origin);
  const get = (url, init) => fetch(url, { ...options, ...init, signal });
  const stream = sameSite && await openStream(signal, get, headers, video, root);
  if (stream) return { video, track, stream };
  const pending = new Map();
  let usingMediaSource = false;
  async function local(url, type, progressive = false) {
    const res = await get(url, { headers, credentials: 'omit' });
    if (res.status !== 200 || res.headers.get('content-type')?.split(';')[0] !== type) {
      await res.body?.cancel().catch(() => {});
      throw Error('UNAVAILABLE');
    }
    if (progressive && res.body?.getReader) {
      try {
        const { progressiveSource } = await import('./mp01Progressive');
        const src = progressiveSource(res, signal, onFailure);
        usingMediaSource = true;
        return src;
      } catch (err) {
        // Unsupported implementations can still use this authenticated response.
        if (signal.aborted || res.body.locked) throw err;
      }
    }
    const blob = await res.blob();
    signal.throwIfAborted();
    const src = URL.createObjectURL(blob);
    signal.addEventListener('abort', () => URL.revokeObjectURL(src), { once: true });
    return src;
  }
  // Use progressive delivery on Android and compatible cookie-restricted browsers. Keep the same authorized
  // request, including on fallback, without a cookie, query string or cache.
  const mse = !buffered && (id || location.origin === 'https://localhost') && !!onFailure &&
    typeof MediaSource !== 'undefined' &&
    MediaSource.isTypeSupported?.('video/mp4; codecs="avc1.640028"') &&
    MediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"');
  const src = await local(video, 'video/mp4', mse);
  return {
    video: src,
    progressive: usingMediaSource,
    track(code) {
      const url = track(code);
      if (!pending.has(code)) pending.set(code, local(url, 'text/vtt').catch(err => {
        pending.delete(code);
        throw err;
      }));
      return pending.get(code);
    },
    stream: false,
  };
}
