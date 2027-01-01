import { queueProviderErasure } from '../../base44/functions/deleteMyAccount/providerErasureQueue.js';
import { requestFileDeletion } from '../../base44/functions/deleteMyAccount/fileDeletionQueue.js';
import { checkLegacyReferences, hasUnmanagedAttachments } from '../../base44/functions/deleteMyAccount/legacyFiles.js';
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function handlerFor(name, client) {
  const source = readFileSync(`base44/functions/${name}/entry.ts`, 'utf8').replace(/^import .*;\n/gm, '');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  let handler;
  new Function('Deno', 'createClientFromRequest', 'requestFileDeletion', 'checkLegacyReferences', 'hasUnmanagedAttachments', 'queueProviderErasure', js)({ serve: fn => { handler = fn; } }, () => client, requestFileDeletion, checkLegacyReferences, hasUnmanagedAttachments, queueProviderErasure);
  return handler;
}
function setup(rows = [{ id: 'own-row', subject_user_id: 'adult-a', adult_status: 'confirmed', policy_version: '2026-11-11', forms_review_allowed: true, forms_updated_by: 'private-admin-id' }]) {
  const empty = { filter: vi.fn(async () => []), delete: vi.fn() };
  const account = { filter: vi.fn(async () => rows), delete: vi.fn(async () => {}) };
  const user = { delete: vi.fn(async () => {}), update: vi.fn(async () => ({})) };
  const providerRows = [];
  const provider = { filter: vi.fn(async () => providerRows), create: vi.fn(async data => { const row = { id: 'provider-request-a', ...data }; providerRows.push(row); return row; }) };
  const client = {
    auth: { me: async () => ({ id: 'adult-a', email: 'a@example.test', role: 'user' }) },
    agents: { getConversations: async () => [] },
    asServiceRole: { entities: new Proxy({}, { get: (_target, name) => name === 'AccountAccess' ? account : name === 'User' ? user : name === 'ProviderErasureRequest' ? provider : empty }) },
  };
  return { account, user, client, provider, providerRows };
}
const request = () => new Request('https://app.test/function', { method: 'POST', body: '{}' });

describe('age/permission records in existing account lifecycle handlers', () => {
  it('exports self-owned declarations and grants without leaking grantor or service metadata', async () => {
    const f = setup();
    const response = await handlerFor('exportMyData', f.client)(request());
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.entities.AccountAccess).toEqual([{ adult_status: 'confirmed', policy_version: '2026-11-11', forms_review_allowed: true }]);
    expect(f.account.filter).toHaveBeenCalledWith({ subject_user_id: 'adult-a' }, 'created_date', 500, 0);
    expect(body.integrity.complete).toBe(true);
    expect(JSON.stringify(body)).not.toContain('private-admin-id');
  });
  it('exports only the callers safety reports and removes them before account deletion', async () => {
    const f = setup();
    const reports = { filter: vi.fn(async () => [{ id: 'report-a', subject_user_id: 'adult-a', reason: 'privacy', response_text: 'Synthetic excerpt', status: 'open', reviewed_by: 'internal-reviewer' }]), delete: vi.fn() };
    f.client.asServiceRole.entities = new Proxy(f.client.asServiceRole.entities, { get: (target, name) => name === 'AIContentReport' ? reports : target[name] });
    const body = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(body.data.entities.AIContentReport).toEqual([{ id: 'report-a', reason: 'privacy', response_text: 'Synthetic excerpt', status: 'open' }]);
    expect(reports.filter).toHaveBeenCalledWith({ subject_user_id: 'adult-a' }, 'created_date', 500, 0);
    expect(JSON.stringify(body)).not.toContain('internal-reviewer');
    const result = await handlerFor('deleteMyAccount', f.client)(request());
    expect(result.status).toBe(200); expect(reports.delete).toHaveBeenCalledWith('report-a');
    expect(reports.delete.mock.invocationCallOrder[0]).toBeLessThan(f.user.delete.mock.invocationCallOrder[0]);
  });
  it('rejects a foreign safety-report row during export and before account deletion', async () => {
    const f = setup();
    const reports = { filter: vi.fn(async () => [{ id: 'foreign-report', subject_user_id: 'adult-b', response_text: 'Never expose' }]), delete: vi.fn() };
    f.client.asServiceRole.entities = new Proxy(f.client.asServiceRole.entities, { get: (target, name) => name === 'AIContentReport' ? reports : target[name] });
    const body = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(body.data.entities.AIContentReport).toEqual([]); expect(body.integrity.complete).toBe(false); expect(JSON.stringify(body)).not.toContain('Never expose');
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500); expect(reports.delete).not.toHaveBeenCalled(); expect(f.user.delete).not.toHaveBeenCalled();
  });
  it('does not export another user if a provider ignores the filter', async () => {
    const f = setup([{ id: 'foreign', subject_user_id: 'adult-b' }]);
    const body = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(body.data.entities.AccountAccess).toEqual([]);
    expect(body.integrity.complete).toBe(false);
  });
  it('deletes the service-owned row before the platform account', async () => {
    const f = setup();
    const response = await handlerFor('deleteMyAccount', f.client)(request());
    expect(response.status).toBe(200);
    expect(f.account.filter).toHaveBeenCalledWith({ subject_user_id: 'adult-a' }, 'created_date', 100, 0);
    expect(f.account.delete).toHaveBeenCalledWith('own-row');
    expect(f.account.delete.mock.invocationCallOrder[0]).toBeLessThan(f.user.delete.mock.invocationCallOrder[0]);
  });
  it('stops account deletion if the row is foreign or its removal fails', async () => {
    const f = setup([{ id: 'foreign', subject_user_id: 'adult-b' }]);
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500);
    expect(f.account.delete).not.toHaveBeenCalled();
    expect(f.user.delete).not.toHaveBeenCalled();
    f.account.filter.mockResolvedValue([{ id: 'own', subject_user_id: 'adult-a' }]);
    f.account.delete.mockRejectedValue(new Error('storage unavailable'));
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500);
    expect(f.user.delete).not.toHaveBeenCalled();
  });
});

describe('account deletion retains support-assisted storage evidence', () => {
  it('records current and superseded file paths before removing the account, without deleting attachment rows', async () => {
    const f = setup();
    const files = [{ id: 'file-a', owner_user_id: 'adult-a', status: 'active', file_uri: 'private/synthetic/current.bin', superseded_file_uri: 'private/synthetic/old.pdf' }];
    const queue = [];
    const attachments = { filter: vi.fn(async () => files), update: vi.fn(async (id, data) => Object.assign(files.find(row => row.id === id), data)), delete: vi.fn() };
    const requests = { filter: vi.fn(async () => queue), create: vi.fn(async data => { const row = { id: 'request-a', ...data }; queue.push(row); return row; }), delete: vi.fn() };
    f.client.asServiceRole.entities = new Proxy(f.client.asServiceRole.entities, { get: (target, name) => name === 'PrivateAttachment' ? attachments : name === 'FileDeletionRequest' ? requests : target[name] });
    const response = await handlerFor('deleteMyAccount', f.client)(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ accountDeleted: true, fileDeletionPending: true, fileDeletionRequestId: 'request-a', providerConversationErasure: 'unconfirmed' });
    expect(f.providerRows).toHaveLength(1);
    expect(f.providerRows[0]).toMatchObject({ subject_user_id: 'adult-a', status: 'requested' });
    expect(f.providerRows[0]).not.toHaveProperty('subject_email');
    expect(f.provider.create.mock.invocationCallOrder[0]).toBeLessThan(f.user.delete.mock.invocationCallOrder[0]);
    expect(queue[0].file_uris).toEqual(['private/synthetic/current.bin', 'private/synthetic/old.pdf']);
    expect(requests.create.mock.invocationCallOrder[0]).toBeLessThan(f.user.delete.mock.invocationCallOrder[0]);
    expect(f.user.update).toHaveBeenCalledWith('adult-a', { mp_account_deletion_pending: true, mp_adult_policy: '' });
    expect(attachments.delete).not.toHaveBeenCalled(); expect(requests.delete).not.toHaveBeenCalled();
    expect(files[0].file_uri).toBe('private/synthetic/current.bin');
  });
  it('does not discard older unmanaged upload references or start account removal', async () => {
    const f = setup();
    const legacy = { filter: vi.fn(async () => [{ id: 'goal-a', created_by: 'a@example.test', attachments: [{ file_url: 'https://old.example.test/synthetic.pdf' }] }]), delete: vi.fn() };
    f.client.asServiceRole.entities = new Proxy(f.client.asServiceRole.entities, { get: (target, name) => name === 'Goal' ? legacy : target[name] });
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500);
    expect(legacy.delete).not.toHaveBeenCalled(); expect(f.user.update).not.toHaveBeenCalled(); expect(f.user.delete).not.toHaveBeenCalled();
  });
});


describe('round 3 data lifecycle isolation (synthetic records only)', () => {
  function install(f, replacements) {
    f.client.asServiceRole.entities = new Proxy(f.client.asServiceRole.entities, {
      get: (target, name) => replacements[name] ?? target[name],
    });
  }

  it.each(['Goal','ThoughtJournal','MoodEntry','DailyFlow','MindGameActivity','UserExerciseProgress',
    'UserStreak','UserPoints','Badge','Subscription','AppNotification'])('isolates %s export and removal despite email reuse', async name => {
    const f = setup([]);
    const field = name === 'Subscription' ? 'owner_user_id' : name === 'AppNotification' ? 'recipient_user_id' : 'created_by_id';
    const same = { created_by: 'a@example.test', server_delivered: true };
    const rows = [{ id: 'old', ...same, [field]: 'former' }, { id: 'current', ...same, [field]: 'adult-a' }];
    const api = {
      filter: vi.fn(async q => rows.filter(row => row[field] === (q.$or?.[0] || q)[field])),
      delete: vi.fn(async id => rows.splice(rows.findIndex(row => row.id === id), 1)),
    };
    install(f, { [name]: api });
    const body = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(body.data.entities[name].map(row => row.id)).toEqual(['current']);
    const response = await handlerFor('deleteMyAccount', f.client)(request());
    expect(response.status).toBe(200);
    expect(api.delete).toHaveBeenCalledExactlyOnceWith('current');
    expect(rows.map(row => row.id)).toEqual(['old']);
  });

  it('discards the entire ordinary entity export when a batch contains another owner', async () => {
    const f = setup([]);
    const journal = { filter: vi.fn(async () => [
      { id: 'own', created_by_id: 'adult-a', created_by: 'a@example.test', situation: 'Synthetic owned note' },
      { id: 'foreign', created_by_id: 'old-id', created_by: 'a@example.test', situation: 'SYNTHETIC_PRIVATE_FOREIGN' },
    ]) };
    install(f, { ThoughtJournal: journal });
    const response = await handlerFor('exportMyData', f.client)(request());
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(body.data.entities.ThoughtJournal).toEqual([]);
    expect(body.integrity.complete).toBe(false);
    expect(body.integrity.warnings).toContain('ThoughtJournal: export unavailable');
    expect(JSON.stringify(body)).not.toContain('SYNTHETIC_PRIVATE_FOREIGN');
  });

  it.each([
    { name: 'null', rows: null },
    { name: 'object instead of list', rows: {} },
    { name: 'missing owner', rows: [{ id: 'missing-owner' }] },
    { name: 'missing ID', rows: [{ created_by_id: 'adult-a', created_by: 'a@example.test' }] },
  ])(
    'fails closed on invalid ordinary export rows: $name', async ({ rows }) => {
      const f = setup([]);
      install(f, { MoodEntry: { filter: vi.fn(async () => rows) } });
      const body = await (await handlerFor('exportMyData', f.client)(request())).json();
      expect(body.data.entities.MoodEntry).toEqual([]);
      expect(body.integrity.complete).toBe(false);
    }
  );

  it('does not expose provider exceptions from records, conversations, or authentication', async () => {
    const f = setup([]);
    const fail = async () => { throw new Error('SYNTHETIC_INTERNAL_SECRET'); };
    install(f, { MoodEntry: { filter: fail } });
    f.client.agents.getConversations = fail;
    const body = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(body.integrity.complete).toBe(false);
    expect(body.integrity.warnings).toContain('MoodEntry: export unavailable');
    expect(body.integrity.warnings).toContain('Agent conversations: export unavailable');
    expect(JSON.stringify(body)).not.toContain('SYNTHETIC_INTERNAL_SECRET');
    f.client.auth.me = fail;
    const response = await handlerFor('exportMyData', f.client)(request());
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('SYNTHETIC_INTERNAL_SECRET');
  });

  it('revalidates the whole destructive batch after the legacy-file inventory', async () => {
    const f = setup([]);
    const goals = {
      filter: vi.fn().mockResolvedValueOnce([]).mockResolvedValue([
        { id: 'own', created_by_id: 'adult-a', created_by: 'a@example.test' },
        { id: 'foreign', created_by_id: 'old-id', created_by: 'a@example.test' },
      ]),
      delete: vi.fn(),
    };
    install(f, { Goal: goals });
    const response = await handlerFor('deleteMyAccount', f.client)(request());
    expect(response.status).toBe(500);
    expect(goals.filter).toHaveBeenCalledTimes(2);
    expect(goals.delete).not.toHaveBeenCalled();
    expect(f.user.delete).not.toHaveBeenCalled();
  });

  it('preserves a newly appearing unmanaged file reference after the inventory', async () => {
    const f = setup([]);
    const goals = {
      filter: vi.fn().mockResolvedValueOnce([]).mockResolvedValue([
        { id: 'own', created_by_id: 'adult-a', created_by: 'a@example.test', attachments: [{ file_url: 'https://old.example.test/synthetic.pdf' }] },
      ]),
      delete: vi.fn(),
    };
    install(f, { Goal: goals });
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500);
    expect(goals.delete).not.toHaveBeenCalled();
    expect(f.user.delete).not.toHaveBeenCalled();
  });

  it('exports all three missing personal record types and deletes the two omitted types', async () => {
    const f = setup([]);
    const names = ['StarterPath', 'CommunityReaction', 'UserExerciseProgress'];
    const apis = Object.fromEntries(names.map(name => {
      const rows = [{ id: name + '-own', created_by_id: 'adult-a', created_by: 'a@example.test', description: 'Synthetic record' }];
      return [name, { filter: vi.fn(async () => rows), delete: vi.fn(async () => {}) }];
    }));
    install(f, apis);
    const exported = await (await handlerFor('exportMyData', f.client)(request())).json();
    expect(exported.integrity.complete).toBe(true);
    for (const name of names) expect(exported.data.entities[name]).toEqual([
      { id: name + '-own', created_by_id: 'adult-a', created_by: 'a@example.test', description: 'Synthetic record' }
    ]);
    const response = await handlerFor('deleteMyAccount', f.client)(request());
    expect(response.status).toBe(200);
    for (const name of names) expect(apis[name].delete).toHaveBeenCalledWith(name + '-own');
    expect(f.user.delete).toHaveBeenCalledWith('adult-a');
  });

  it('rejects malformed authenticated identities before service-role work', async () => {
    const f = setup([]);
    f.client.auth.me = async () => ({ id: 'adult-a', role: 'user' });
    expect((await handlerFor('exportMyData', f.client)(request())).status).toBe(401);
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(401);
    expect(f.user.delete).not.toHaveBeenCalled();
    expect(f.account.filter).not.toHaveBeenCalled();
  });
});

 describe('provider erasure handoff before account removal', () => {
  it('fails closed when a durable request cannot be created', async () => {
    const f = setup([]);
    f.provider.create.mockRejectedValue(new Error('unavailable'));
    expect((await handlerFor('deleteMyAccount', f.client)(request())).status).toBe(500);
    expect(f.user.delete).not.toHaveBeenCalled();
    expect(f.user.update).not.toHaveBeenCalled();
  });
  it('reuses a pre-existing valid request and returns only its reference', async () => {
    const f = setup([]);
    f.providerRows.push({ id:'existing-request',subject_user_id:'adult-a',status:'requested',coverage:'account_wide_agent_support' });
    const res = await handlerFor('deleteMyAccount', f.client)(request());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({accountDeleted:true,providerErasurePending:true,providerErasureRequestId:'existing-request',providerConversationErasure:'unconfirmed'});
    expect(f.provider.create).not.toHaveBeenCalled();
    expect(res.headers.get('Cache-Control')).toContain('no-store');
  });
});

describe('Safety alert lifecycle', () => {
  function fixture(records) {
    const f=setup();
    const alerts={filter:vi.fn(async()=>records),delete:vi.fn()};
    f.client.asServiceRole.entities=new Proxy(f.client.asServiceRole.entities,{get:(t,n)=>n==='CrisisAlert'?alerts:t[n]});
    return {...f,alerts};
  }
  it('exports only member fields and removes server and legacy records in the same scope', async()=>{
    const f=fixture([{id:'server',subject_user_id:'adult-a',created_by:'service',description:'internal-note'},
      {id:'legacy',created_by_id:'adult-a'},{id:'old',created_by:'a@example.test'}]);
    const body=await (await handlerFor('exportMyData',f.client)(request())).json();
    expect(body.data.entities.CrisisAlert).toEqual([{id:'server'},{id:'legacy'},{id:'old'}]);
    expect(JSON.stringify(body)).not.toContain('internal-note');
    expect((await handlerFor('deleteMyAccount',f.client)(request())).status).toBe(200);
    expect(f.alerts.delete.mock.calls).toEqual([['server'],['legacy'],['old']]);
    const [scope]=f.alerts.filter.mock.calls[0];
    expect(scope.$or[0]).toEqual({subject_user_id:'adult-a'});
    for(const [query] of f.alerts.filter.mock.calls)expect(query).toEqual(scope);
  });
  it.each([{subject_user_id:'adult-b',created_by_id:'adult-a'},{created_by_id:'adult-b'}])('refuses foreign rows despite a matching old email %j',async extra=>{
    const f=fixture([{id:'other',created_by:'a@example.test',...extra}]);
    const body=await (await handlerFor('exportMyData',f.client)(request())).json();
    expect(body.data.entities.CrisisAlert).toEqual([]);expect(body.integrity.complete).toBe(false);
    expect((await handlerFor('deleteMyAccount',f.client)(request())).status).toBe(500);
    expect(f.alerts.delete).not.toHaveBeenCalled();expect(f.user.delete).not.toHaveBeenCalled();
  });
});
