import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';
import ts from 'typescript';

const source = readFileSync('base44/functions/toggleCommunityReaction/entry.ts', 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
const member = { id: 'a', email: 'a@example.invalid', mp_adult_policy: '2026-11-11', mp_account_deletion_pending: false };
const post = { target_type: 'forum_post', target_id: 'item' };
const row = (id, author = 'a') => ({ ...post, id, created_by_id: author, created_by: author + '@example.invalid' });

function fixture(rows = [], user = member) {
  const get = vi.fn(async id => ({ id }));
  const update = vi.fn();
  const matches = target => rows.filter(r => r.target_id === target.target_id && r.target_type === target.target_type);
  const own = {
    filter: vi.fn(async (target, sort, limit, skip) => matches(target)
      .filter(r => r.created_by === user.email).slice(skip, skip + limit)),
    create: vi.fn(async target => rows.push({ ...row(String(rows.length)), ...target })),
    delete: vi.fn(async id => {
      const i = rows.findIndex(r => r.id === id);
      if (i < 0) throw Object.assign(new Error('gone'), { status: 404 });
      rows.splice(i, 1);
    })
  };
  const aggregate = vi.fn(async (target, sort, limit, skip) => matches(target).slice(skip, skip + limit));
  const client = {
    auth: { me: async () => user },
    entities: { ForumPost: { get }, SharedProgress: { get }, CommunityReaction: own },
    asServiceRole: { entities: {
      ForumPost: { update }, SharedProgress: { update }, CommunityReaction: { filter: aggregate }
    } }
  };
  let handler;
  runInNewContext(js, {
    exports: {}, require: () => ({ createClientFromRequest: () => client }),
    Deno: { serve: fn => { handler = fn; } }, Response
  });
  const call = (params = {}) => handler({ method: 'POST', json: async () => ({ ...post, ...params }) });
  const vote = async params => (await call(params)).json();
  return { vote, call, get, own, update, aggregate };
}

it('counts concurrent submissions from a single member once and supports replay and removal', async () => {
  const rows = [row('other', 'b')];
  const { vote, update } = fixture(rows);
  const results = await Promise.all([vote({ reacted: true }), vote({ reacted: true })]);
  for (const result of results) expect(result).toEqual({ reacted: true, count: 2 });
  expect(await vote({ reacted: true })).toEqual({ reacted: true, count: 2 });
  expect(update).toHaveBeenLastCalledWith('item', { upvotes: 2 });
  expect(await vote({ reacted: false })).toEqual({ reacted: false, count: 1 });
  expect(await vote({ reacted: false })).toEqual({ reacted: false, count: 1 });
  expect(rows).toEqual([row('other', 'b')]);
});

it('counts distinct IDs across pages, ignores unmatched rows and handles legacy addresses', async () => {
  const rows = Array.from({ length: 503 }, (_, i) => row('record-' + i, String(i)));
  rows.push({ ...row('same', '1'), created_by: 'changed@example.invalid' },
    { ...row('legacy'), created_by_id: null, created_by: '1@EXAMPLE.INVALID' },
    { ...row('legacy-2', 'old'), created_by_id: null },
    { ...row('legacy-3', 'old'), created_by_id: null },
    { ...row('unrelated'), target_id: 'other' },
    { ...row('missing'), created_by: '', created_by_id: null });
  const { vote } = fixture(rows);
  expect(await vote({ reacted: true })).toEqual({ reacted: true, count: 505 });
  expect(await vote({ target_type: 'shared_progress' })).toEqual({ reacted: true, count: 1 });
  expect(await vote({ target_type: 'shared_progress' })).toEqual({ reacted: false, count: 0 });
});

it('rechecks a simultaneous vote by a different member during the count write', async () => {
  const rows = [];
  const { vote, update } = fixture(rows);
  update.mockImplementationOnce(async () => { rows.push(row('other', 'b')); });
  expect(await vote({ reacted: true })).toEqual({ reacted: true, count: 2 });
  expect(update).toHaveBeenLastCalledWith('item', { upvotes: 2 });
});

it.each([null, { ...member, disabled: true }, { ...member, mp_account_deletion_pending: true },
  { ...member, mp_adult_policy: null }])('requires an eligible member before any lookup', async user => {
  const { call, get, aggregate, own } = fixture([], user);
  expect((await call()).status).toBe(user ? 403 : 401);
  expect(get).not.toHaveBeenCalled();
  expect(aggregate).not.toHaveBeenCalled();
  expect(own.create).not.toHaveBeenCalled();
});

it('validates the target and checks visibility before counting or writing', async () => {
  const { call, get, aggregate, update, own } = fixture();
  expect((await call({ target_type: 'invalid' })).status).toBe(400);
  expect((await call({ reacted: 1 })).status).toBe(400);
  get.mockResolvedValue(null);
  expect((await call()).status).toBe(404);
  expect(own.create).not.toHaveBeenCalled();
  expect(aggregate).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
});

it('fails without storing an incomplete count or returning internal details', async () => {
  const { call, aggregate, update } = fixture();
  aggregate.mockRejectedValueOnce(new Error('private diagnostic'));
  const res = await call({ reacted: true });
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: 'REACTION_FAILED' });
  expect(update).not.toHaveBeenCalled();
});
