import { withTimeout } from './promiseTimeout.js';

// Memory-only resolver lifecycle. No signed URLs are logged or persisted.
// Transient failures get a bounded retry budget; access denials stay closed.
export function createAttachmentRefresh({ resolve, onResolved, onUnavailable, isOnline = () => true, now = Date.now }) {
  let disposed = false, active = null, timer, expiry = 0, failures = 0, blocked = false;
  const schedule = delay => {
    clearTimeout(timer);
    if (!disposed) timer = setTimeout(request, delay);
  };
  function request() {
    if (disposed || blocked || !isOnline()) return Promise.resolve();
    if (active) return active;
    clearTimeout(timer);
    const job = withTimeout(Promise.resolve().then(resolve), 20_000, 'Private file request timed out')
      .then(data => {
        if (disposed) return;
        const seconds = Number(data.expires_in);
        const ttl = Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 300) : 300;
        expiry = now() + ttl * 1000;
        failures = 0;
        onResolved(data, expiry);
        schedule(Math.max(1000, (ttl - Math.min(30, ttl / 2)) * 1000));
      })
      .catch(error => {
        if (disposed) return;
        expiry = 0;
        onUnavailable();
        const status = Number(error?.status ?? error?.response?.status);
        if ([400, 401, 403, 404, 410, 422].includes(status)) {
          blocked = true;
          return;
        }
        failures++;
        if (failures <= 2 && status !== 429 && isOnline()) schedule(failures === 1 ? 1000 : 3000);
      })
      .finally(() => { if (active === job) active = null; });
    active = job;
    return job;
  }
  return {
    request,
    resume() {
      if (disposed || blocked || active || !isOnline()) return;
      if (expiry && now() >= expiry) { expiry = 0; onUnavailable(); }
      if (!expiry || now() >= expiry - 30_000) { failures = 0; request(); }
    },
    dispose() { disposed = true; clearTimeout(timer); },
  };
}
