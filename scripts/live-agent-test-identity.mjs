import { createHash } from 'node:crypto';

// An independent pin for the existing test account. Never derive the expected
// value from the runner's login environment. This is an identity check, not a
// secret or a way to erase addresses from earlier revisions.
const TEST_ACCOUNT_SHA256 = '284ca2e8758acabcf1b7df18fd2619a99cf8b65051d340e5f0c7607b1a74a35a';

export function isAgentTestIdentity(email) {
  return typeof email === 'string' && email.length > 0 &&
    createHash('sha256').update(email.toLowerCase()).digest('hex') === TEST_ACCOUNT_SHA256;
}
