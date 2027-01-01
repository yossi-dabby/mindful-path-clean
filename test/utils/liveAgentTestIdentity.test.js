import { describe, expect, it } from 'vitest';
import { isAgentTestIdentity } from '../../scripts/live-agent-test-identity.mjs';
import { AUTH_SMOKE_EXPECTED_EMAIL } from '../../scripts/dedicated-auth-identity.mjs';

describe('Dedicated agent QA identity', () => {
  it('rejects the separate auth-only account', () => {
    expect(isAgentTestIdentity(AUTH_SMOKE_EXPECTED_EMAIL)).toBe(false);
  });
  it('rejects missing or unrelated identities without exposing them', () => {
    for (const email of [undefined, null, '', ' ', {}, 'synthetic@example.invalid']) {
      expect(isAgentTestIdentity(email)).toBe(false);
    }
  });
});
