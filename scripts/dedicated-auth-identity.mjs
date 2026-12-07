// Acceptance-only account. Never reuse these secrets for an agent benchmark,
// account mutation, password recovery or any content-reading operation.
export const AUTH_SMOKE_APP_ID = '69504b725a07f5aa75aeaf7d';
export const AUTH_SMOKE_EXPECTED_EMAIL = 'yosephdabby4+googleplayreview@gmail.com';
const codes = Object.freeze([
  'ACTIVATION_REQUIRED', 'APP_ID_MISMATCH', 'MISSING_AUTH_TEST_EMAIL',
  'MISSING_AUTH_TEST_PASSWORD', 'AUTH_TEST_EMAIL_MISMATCH',
]);
export function safeAuthPreflightCode(error) {
  return codes.includes(error?.code) ? error.code : null;
}
function reject(code) {
  throw Object.assign(new Error(code), { code });
}
export function resolveAuthSmokeConfig(env) {
  if (env.RUN_DEDICATED_AUTH_SMOKE !== 'true' ||
      env.GITHUB_ACTIONS !== 'true' || env.NODE_ENV !== 'production') reject('ACTIVATION_REQUIRED');
  if (env.BASE44_APP_ID !== AUTH_SMOKE_APP_ID) reject('APP_ID_MISMATCH');
  const email = env.BASE44_AUTH_TEST_EMAIL?.trim().toLowerCase();
  const password = env.BASE44_AUTH_TEST_PASSWORD;
  if (!email) reject('MISSING_AUTH_TEST_EMAIL');
  if (typeof password !== 'string' || !password.trim()) reject('MISSING_AUTH_TEST_PASSWORD');
  if (email !== AUTH_SMOKE_EXPECTED_EMAIL) reject('AUTH_TEST_EMAIL_MISMATCH');
  // Preserve the password exactly as supplied; never trim or normalize it.
  return { email, password };
}
