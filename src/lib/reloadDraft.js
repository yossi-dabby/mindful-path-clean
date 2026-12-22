// Opt-in text recovery for a refresh in this tab. The encrypted snapshot
// expires after 30 minutes of inactivity. The non-exportable browser key
// never shares storage with the snapshot. There is no server write.
const slot = 'mp:reload-draft:v1:';
const lifetime = 30 * 60 * 1000;
const revisions = new Map();
const timers = new Map();

function stopExpiry(name) {
  clearTimeout(timers.get(name));
  timers.delete(name);
}

function expire(name, expires) {
  stopExpiry(name);
  timers.set(name, setTimeout(() => {
    timers.delete(name);
    try { readEnvelope(name); } catch { /* Browser storage was disabled. */ }
  }, Math.min(lifetime, Math.max(0, expires - Date.now())) + 10));
}
const encoder = new TextEncoder();
let keyPromise;
let owner = null;
let epoch = 0;

function key() {
  if (!keyPromise) {
    keyPromise = crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
      .then(candidate => new Promise((resolve, reject) => {
        const request = indexedDB.open('mp-reload-key', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('keys');
        request.onerror = request.onblocked = () => reject(new Error('Draft key unavailable'));
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('keys', 'readwrite');
          const store = tx.objectStore('keys');
          const lookup = store.get('v1');
          lookup.onsuccess = () => { if (!lookup.result) store.put(candidate, 'v1'); };
          tx.oncomplete = () => { db.close(); resolve(lookup.result || candidate); };
          tx.onabort = () => { db.close(); reject(new Error('Draft key unavailable')); };
        };
      })).catch(error => { keyPromise = null; throw error; });
  }
  return keyPromise;
}

export function setReloadOwner(id) {
  if (owner === id && id) return;
  owner = id || null;
  epoch++;
  revisions.clear();
  for (const name of timers.keys()) stopExpiry(name);
  try {
    for (const name of Object.keys(sessionStorage).filter(name => name.startsWith(slot))) {
      const item = readEnvelope(name);
      if (!owner || item?.owner !== owner) sessionStorage.removeItem(name);
      else expire(name, item.expires);
    }
  } catch { /* Recovery stays disabled when storage is blocked. */ }
}

function readEnvelope(name) {
  let item;
  try { item = JSON.parse(sessionStorage.getItem(name)); }
  catch { sessionStorage.removeItem(name); return null; }
  if (!item || item.expires <= Date.now() || !Number.isFinite(item.expires)) {
    sessionStorage.removeItem(name);
    return null;
  }
  return item;
}

const aad = (name, id, expires, requestId) => encoder.encode(JSON.stringify([name, id, expires, requestId]));
const pack = bytes => Array.from(new Uint8Array(bytes));

export function reloadSlot(id, kind) {
  const name = slot + kind;
  const generation = epoch;
  const valid = () => id && id === owner && generation === epoch;
  return {
    has() {
      try { return !!valid() && readEnvelope(name)?.owner === id; } catch { return false; }
    },
    remaining() {
      try { return valid() ? Math.max(0, (readEnvelope(name)?.expires || 0) - Date.now()) : 0; }
      catch { return 0; }
    },
    matches(requestId) {
      try { return !!valid() && !!requestId && readEnvelope(name)?.requestId === requestId; }
      catch { return false; }
    },
    clear(requestId) {
      // Closing an unrelated form cannot discard another temporary copy.
      if (!valid()) return;
      const pending = revisions.get(name);
      if (requestId && (pending ? pending.requestId !== requestId : !this.matches(requestId))) return;
      stopExpiry(name);
      revisions.delete(name);
      try { sessionStorage.removeItem(name); } catch { /* unavailable */ }
    },
    async write(value) {
      if (!valid()) return false;
      const revision = { requestId: value.requestId };
      revisions.set(name, revision);
      const expires = Date.now() + lifetime;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const bytes = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(name, id, expires, value.requestId) },
        await key(), encoder.encode(JSON.stringify(value)));
      if (!valid() || revision !== revisions.get(name) || expires <= Date.now()) return false;
      sessionStorage.setItem(name, JSON.stringify({ owner: id, requestId: value.requestId, expires, iv: pack(iv), bytes: pack(bytes) }));
      expire(name, expires);
      return true;
    },
    async read() {
      if (!valid()) return null;
      const revision = revisions.get(name);
      const item = readEnvelope(name);
      if (!item || item.owner !== id) return null;
      const data = await crypto.subtle.decrypt({
        name: 'AES-GCM', iv: new Uint8Array(item.iv), additionalData: aad(name, id, item.expires, item.requestId)
      }, await key(), new Uint8Array(item.bytes));
      if (!valid() || revision !== revisions.get(name) || item.expires <= Date.now()) return null;
      return JSON.parse(new TextDecoder().decode(data));
    }
  };
}
