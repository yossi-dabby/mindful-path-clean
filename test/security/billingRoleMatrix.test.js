import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

// Exercise the checked-in rules offline. This models only the operators in
// these schemas. Unsupported syntax must break the test instead of passing.
const tables = [
  'Subscription', 'CreemTestCheckout', 'PaddleBuyer', 'PaddleCheckout',
  'PaddleCustomer', 'PaddleSubscription', 'PaddleTransaction',
  'RevenueCatProcessedEvent', 'StripeProcessedEvent',
];
const alice = { id: 'a', role: 'user', data: { mp_adult_policy: '2026-11-11', mp_account_deletion_pending: false } };
const bob = { ...alice, id: 'b' };
const cases = [
  ['member A', alice, 'a'],
  ['member B', bob, 'b'],
  ['other administrator', { ...bob, role: 'admin', id: 'administrator' }, null],
  ['deletion pending', { ...alice, data: { ...alice.data, mp_account_deletion_pending: true } }, null],
  ['unsigned policy', { ...alice, data: { mp_account_deletion_pending: false } }, null],
  ['missing account status', { ...alice, data: { mp_adult_policy: '2026-11-11' } }, null],
  ['visitor', null, null],
];
const records = [
  { owner_user_id: 'a', created_by_id: 'b' },
  { owner_user_id: 'b', created_by_id: 'a' },
  { created_by_id: 'a' },
];
function allows(rule, user, row) {
  if (typeof rule === 'boolean') return rule;
  if (Object.keys(rule).length !== 1) throw new Error('Unexpected rule shape');
  if (Array.isArray(rule.$and)) return rule.$and.map(child => allows(child, user, row)).every(Boolean);
  if (rule.user_condition) {
    return Object.entries(rule.user_condition).every(([key, value]) =>
      key.split('.').reduce((obj, name) => obj?.[name], user) === value);
  }
  if (rule['data.owner_user_id'] === '{{user.id}}') return !!user?.id && row.owner_user_id === user.id;
  throw new Error('Unsupported billing rule');
}

describe.each(tables)('%s client permissions', table => {
  const { rls } = JSON.parse(readFileSync('base44/entities/' + table + '.jsonc', 'utf8'));
  it.each(cases)('%s', (_, user, permittedOwner) => {
    expect(Object.keys(rls).sort()).toEqual(['create', 'delete', 'read', 'update']);
    for (const row of records) {
      for (const [action, rule] of Object.entries(rls)) {
        const expected = table === 'Subscription' && action === 'read' &&
          permittedOwner !== null && permittedOwner === row.owner_user_id;
        expect(allows(rule, user, row), action + ' on ' + JSON.stringify(row)).toBe(expected);
      }
    }
  });
});
