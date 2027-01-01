import { describe, expect, it } from 'vitest';
import { AUTH_SMOKE_APP_ID, AUTH_SMOKE_EXPECTED_EMAIL, resolveAuthSmokeConfig, safeAuthPreflightCode } from '../../scripts/dedicated-auth-identity.mjs';

const configured = () => ({
  GITHUB_ACTIONS:'true', NODE_ENV:'production', RUN_DEDICATED_AUTH_SMOKE:'true',
  BASE44_APP_ID:AUTH_SMOKE_APP_ID, BASE44_AUTH_TEST_EMAIL:AUTH_SMOKE_EXPECTED_EMAIL,
  BASE44_AUTH_TEST_PASSWORD:' synthetic-password ',
});
describe('Isolated live auth acceptance identity guard', () => {
  it('accepts only the explicitly selected reviewer identity and preserves the password', () => {
    expect(resolveAuthSmokeConfig(configured())).toEqual({email:AUTH_SMOKE_EXPECTED_EMAIL,password:' synthetic-password '});
  });
  it('normalizes email case and outer whitespace, not password bytes', () => {
    expect(resolveAuthSmokeConfig({...configured(),BASE44_AUTH_TEST_EMAIL:' '+AUTH_SMOKE_EXPECTED_EMAIL.toUpperCase()+' '})).toEqual({email:AUTH_SMOKE_EXPECTED_EMAIL,password:' synthetic-password '});
  });
  it.each(['RUN_DEDICATED_AUTH_SMOKE','GITHUB_ACTIONS','NODE_ENV'])('fails closed without %s', key => {
    expect(() => resolveAuthSmokeConfig({...configured(),[key]:undefined})).toThrow('ACTIVATION_REQUIRED');
  });
  it('rejects a different application', () => expect(() => resolveAuthSmokeConfig({...configured(),BASE44_APP_ID:'another-app'})).toThrow('APP_ID_MISMATCH'));
  it.each([undefined,'','   '])('requires a nonblank auth-only email (%s)', value => {
    expect(() => resolveAuthSmokeConfig({...configured(),BASE44_AUTH_TEST_EMAIL:value})).toThrow('MISSING_AUTH_TEST_EMAIL');
  });
  it.each([undefined,'','   '])('requires a nonblank auth-only password (%s)', value => {
    expect(() => resolveAuthSmokeConfig({...configured(),BASE44_AUTH_TEST_PASSWORD:value})).toThrow('MISSING_AUTH_TEST_PASSWORD');
  });
  it.each(['separate-benchmark@example.invalid','other@example.test',AUTH_SMOKE_EXPECTED_EMAIL.replace('@', '+unapproved@')])('refuses any different account (case %#)', email => {
    expect(() => resolveAuthSmokeConfig({...configured(),BASE44_AUTH_TEST_EMAIL:email})).toThrow('AUTH_TEST_EMAIL_MISMATCH');
  });
  it('never falls back to credentials intended for agent experiments', () => {
    const env=configured();
    delete env.BASE44_AUTH_TEST_EMAIL;delete env.BASE44_AUTH_TEST_PASSWORD;
    env.BASE44_LIVE_TEST_EMAIL=AUTH_SMOKE_EXPECTED_EMAIL;env.BASE44_LIVE_TEST_PASSWORD='synthetic';
    expect(() => resolveAuthSmokeConfig(env)).toThrow('MISSING_AUTH_TEST_EMAIL');
  });
  it('exposes only fixed preflight diagnostic codes', () => {
    expect(safeAuthPreflightCode({code:'AUTH_TEST_EMAIL_MISMATCH',message:'secret'})).toBe('AUTH_TEST_EMAIL_MISMATCH');
    expect(safeAuthPreflightCode({code:'synthetic-secret'})).toBeNull();
    expect(safeAuthPreflightCode(null)).toBeNull();
  });
});
