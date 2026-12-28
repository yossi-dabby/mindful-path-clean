import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { readOwnedSubscription } from '../../src/lib/subscriptionOwner.js';
import { inventoryDigest, verifiedHistory } from '../../base44/functions/verifiedHistory/handler.js';
import { readMemberRows } from '../../src/lib/memberActivity.js';
import { saveLibraryCompletion } from '../../src/lib/exerciseLibrary.js';

const subject = 'a'.repeat(24);
const source = 'b'.repeat(24);
const appId = 'c'.repeat(24);
const row = (n, data) => ({ id: n.toString(16).padStart(24, '0'), created_by_id: source,
  created_date: '2025-01-01T00:00:00Z', ...data });

function history() {
  const user = { id: subject, mp_adult_policy: '2026-11-11', mp_account_deletion_pending: false };
  const access = { schema_version: 1, user_id: subject, eligible: true, policy_version: '2026-11-11', adult_status: 'confirmed' };
  const data = {
    MindGameActivity: Array.from({ length: 417 }, (_, n) => row(n + 1, { completed: true, notes: 'private' })),
    UserExerciseProgress: Array.from({ length: 7 }, (_, n) => row(n + 501, { completed_count: n + 1 })),
    UserPoints: [row(600, { total_points: 987 })],
  };
  const entities = {
    User: { filter: vi.fn(async q => q.id === source ? [] : [{ id: subject, created_date: '2026-01-01' }]) },
    ProviderErasureRequest: { filter: vi.fn(async () => []) },
    ...Object.fromEntries(Object.keys(data).map(name => [name, {
      filter: vi.fn(async (query, order, size, skip) => data[name].slice(skip, skip + size)),
    }])),
  };
  const config = { appId, source, target: subject, expiresAt: Date.now() + 60000 };
  const client = { auth: { me: async () => user }, functions: { invoke: async () => ({ data: access }) },
    asServiceRole: { entities } };
  const digest = () => inventoryDigest(Object.entries(data).flatMap(([name, items]) => items.map(item => [name, item])));
  const call = async (body = {}, enabled = true) => {
    const request = new Request('https://test.invalid', { method: 'POST', body: JSON.stringify(body) });
    return verifiedHistory(request, { createClientFromRequest: () => client,
      read: key => key === 'BASE44_APP_ID' ? appId : enabled ? JSON.stringify(config) : '' });
  };
  return { user, access, data, entities, config, call, digest };
}

describe('separate, reviewed history', () => {
  it('returns only totals from an exact inventory across pages without mutating source data', async () => {
    const f = history();
    f.config.digest = await f.digest();
    const result = await f.call();
    expect(result.headers.get('Cache-Control')).toContain('no-store');
    expect(await result.json()).toEqual({ available: true, games: 417, points: 987, completions: 28, expiresAt: f.config.expiresAt });
    expect(f.entities.MindGameActivity.filter).toHaveBeenCalledTimes(3);
    expect(f.entities.MindGameActivity.filter).toHaveBeenLastCalledWith({ created_by_id: source }, 'id', 200, 400,
      ['id', 'created_by_id', 'created_date', 'completed']);
    expect(await f.digest()).toBe(f.config.digest);
  });
  it('ignores no proof and rejects client-selected links before any historical lookup', async () => {
    const f = history();
    expect(await (await f.call({}, false)).json()).toEqual({ available: false });
    expect((await f.call({ source })).status).toBe(400);
    expect(f.entities.User.filter).not.toHaveBeenCalled();
  });
  it.each(['other target', 'other app', 'expired', 'source active', 'deletion pending', 'wrong policy', 'denied access',
    'prior erasure', 'foreign row', 'inventory changed', 'too recent', 'duplicate page', 'invalid counter'])('rejects %s', async reason => {
    const f = history();
    f.config.digest = await f.digest();
    if (reason === 'other target') f.config.target = source;
    if (reason === 'other app') f.config.appId = subject;
    if (reason === 'expired') f.config.expiresAt = Date.now() - 1;
    if (reason === 'source active') f.entities.User.filter.mockResolvedValueOnce([{ id: source }]);
    if (reason === 'prior erasure') f.entities.ProviderErasureRequest.filter.mockResolvedValue([{ id: 'pending' }]);
    if (reason === 'deletion pending') f.user.mp_account_deletion_pending = true;
    if (reason === 'wrong policy') f.user.mp_adult_policy = 'old';
    if (reason === 'denied access') f.access.eligible = false;
    if (reason === 'foreign row') f.data.UserPoints[0].created_by_id = subject;
    if (reason === 'inventory changed') f.data.UserPoints[0].total_points++;
    if (reason === 'too recent') f.data.UserPoints[0].created_date = '2026-03-01';
    if (reason === 'duplicate page') f.data.MindGameActivity[401].id = f.data.MindGameActivity[0].id;
    if (reason === 'invalid counter') f.data.UserPoints[0].total_points = -1;
    if (reason !== 'inventory changed') f.config.digest = await f.digest();
    const response = await f.call();
    const body = await response.json();
    expect([200, 403, 503]).toContain(response.status);
    expect(body.available).not.toBe(true);
    expect(body).not.toHaveProperty('games');
  });
});
describe('member ownership', () => {
  it('accepts a verified billing owner even for a provider-created row and rejects the same email alone', async () => {
    const own = { id: 'paid', owner_user_id: subject, created_by_id: source };
    const filter = vi.fn(async () => [own]);
    expect(await readOwnedSubscription({ filter }, subject)).toEqual(own);
    expect(filter).toHaveBeenCalledWith({ owner_user_id: subject }, '-updated_date', 2);
    for (const rows of [[{ id: 'old', created_by_id: subject }], [{ ...own, owner_user_id: source }], [own, own], null]) {
      filter.mockResolvedValueOnce(rows);
      await expect(readOwnedSubscription({ filter }, subject)).rejects.toThrow();
    }
  });
  it('excludes foreign, unowned and forged nested records even with the same email', async () => {
    const email = 'same@example.invalid';
    const api = { filter: async () => [row(10, { created_by: email }),
      row(11, { created_by: email, created_by_id: subject }),
      { id: 'orphan', created_by: email, data: { created_by_id: subject } }] };
    expect((await readMemberRows(api, subject, [])).map(item => item.id)).toEqual([row(11).id]);
  });
  it('will not overwrite a foreign progress record or create a duplicate on an invalid response', async () => {
    const api = { filter: async () => [row(1, { exercise_id: 'a' })], update: vi.fn(), create: vi.fn() };
    await expect(saveLibraryCompletion(api, subject, 'a', 10)).rejects.toThrow();
    expect(api.update).not.toHaveBeenCalled();
    expect(api.create).not.toHaveBeenCalled();
  });
  it('keeps export and deletion selectors identical', () => {
    const code = name => readFileSync('base44/functions/' + name + '/entry.ts', 'utf8').split('function recordScope')[1].split('async function')[0];
    expect(code('exportMyData')).toBe(code('deleteMyAccount'));
  });
});
