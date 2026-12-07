// Dedicated live authentication smoke. No entity list, model, reset, OTP, account
// creation or password change. Never print the credential, session token, user
// record, raw error or provider response. Uses only the established CI test user.
import { readFile } from 'node:fs/promises';
import { createClient } from '@base44/sdk';
import { startLoginAttempt } from '../src/lib/loginAttempt.js';
import { DEFAULT_BASE44_AUTH_BASE_URL } from '../src/lib/base44AuthUrl.js';

const EXPECTED_APP_ID = '69504b725a07f5aa75aeaf7d';
const clients = [];
let stage = 'preflight';

function fail(message) { throw new Error(message); }
function required(name) {
  const value = process.env[name]?.trim();
  if (!value) fail('Required test configuration is missing');
  return value;
}
function bounded(promise, ms = 20000) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out')), ms);
  })]).finally(() => clearTimeout(timer));
}
function client(token) {
  const sdk = createClient({
    appId: EXPECTED_APP_ID,
    appBaseUrl: DEFAULT_BASE44_AUTH_BASE_URL,
    requiresAuth: false,
    ...(token ? { token } : {}),
  });
  clients.push(sdk);
  // No analytics heartbeat or unrelated operations in this acceptance check.
  sdk.analytics?.cleanup?.();
  return sdk;
}

try {
  if (process.env.RUN_DEDICATED_AUTH_SMOKE !== 'true' ||
      process.env.GITHUB_ACTIONS !== 'true' || process.env.NODE_ENV !== 'production') {
    fail('Explicit CI activation required');
  }
  if (required('BASE44_APP_ID') !== EXPECTED_APP_ID) fail('Unexpected application');
  // The live benchmark already has a strict, existing dedicated-account guard.
  // Reuse that exact identity instead of duplicating its email in another file.
  const benchmark = await readFile(new URL('./run-live-agent-response-benchmark.mjs', import.meta.url), 'utf8');
  const match = benchmark.match(/^const EXPECTED_EMAIL = '([^']+)';$/m);
  const expectedEmail = match?.[1];
  const email = required('BASE44_LIVE_TEST_EMAIL').toLowerCase();
  const password = required('BASE44_LIVE_TEST_PASSWORD');
  if (!expectedEmail || email !== expectedEmail) fail('Dedicated account guard failed');

  stage = 'email-login';
  const first = client();
  const login = await startLoginAttempt(first.auth, email, password).promise;
  if (typeof login?.access_token !== 'string' || !login.access_token.trim() ||
      !login.user?.id || login.user.email?.toLowerCase() !== expectedEmail ||
      !login.user.is_verified || login.user.disabled) fail('Unexpected test session');
  console.log('Dedicated account sign-in: PASS');

  stage = 'authenticated-identity';
  const me = await bounded(first.auth.me());
  if (me?.id !== login.user.id || me.email?.toLowerCase() !== expectedEmail || me.disabled) fail('Session identity mismatch');
  console.log('Authenticated test-account identity: PASS');

  stage = 'new-client-session';
  const second = client(login.access_token);
  const restored = await bounded(second.auth.me());
  if (restored?.id !== login.user.id || restored.email?.toLowerCase() !== expectedEmail || restored.disabled) fail('Restored identity mismatch');
  console.log('Token accepted by a fresh client: PASS');
  console.log('Live smoke complete; no account mutation, email delivery, or private-content access attempted.');
} catch (error) {
  // Deliberately discard provider payloads, request configuration, and messages.
  const status = Number(error?.status || error?.response?.status);
  console.error('Dedicated authentication smoke failed at ' + stage + (Number.isInteger(status) && status >= 100 && status <= 599 ? ' (HTTP ' + status + ')' : ''));
  process.exitCode = 1;
} finally {
  for (const sdk of clients) sdk.analytics?.cleanup?.();
}
