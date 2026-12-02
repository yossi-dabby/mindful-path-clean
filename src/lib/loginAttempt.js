import { PromiseTimeoutError } from './promiseTimeout.js';

export const LOGIN_TIMEOUT_MS = 20_000;

// The SDK login method calls this.setToken() before returning. Stage that token
// locally: a response arriving after timeout/unmount must never change a session.
export function startLoginAttempt(auth, email, password, { timeoutMs = LOGIN_TIMEOUT_MS, expectedUserId } = {}) {
  let active = true;
  let timer;
  let rejectAttempt;
  const scopedAuth = Object.create(auth);
  scopedAuth.setToken = () => {};
  scopedAuth.logout = async () => {}; // Failed credentials must not sign out another attempt.
  const promise = new Promise((resolve, reject) => {
    rejectAttempt = reject;
    timer = setTimeout(() => {
      active = false;
      reject(new PromiseTimeoutError('Login timed out'));
    }, timeoutMs);
    Promise.resolve().then(() => auth.loginViaEmailPassword.call(scopedAuth, email, password))
      .then(result => {
        if (!active) return;
        if (!result?.access_token) throw new Error('incomplete');
        if (expectedUserId && result.user?.id !== expectedUserId) {
          const error = new Error('Account does not match this draft');
          error.code = 'ACCOUNT_MISMATCH';
          throw error;
        }
        auth.setToken(result.access_token);
        resolve(result);
      }).catch(error => { if (active) reject(error); });
  }).finally(() => { active = false; clearTimeout(timer); });
  return {
    promise,
    cancel() {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      rejectAttempt(Object.assign(new Error('Login cancelled'), { name: 'AbortError' }));
    },
  };
}
