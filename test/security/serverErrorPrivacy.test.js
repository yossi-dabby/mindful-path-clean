import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';
import ts from 'typescript';

const marker = 'synthetic-detail-for-private-diagnostics';

function fixture(name, options = {}) {
  const source = readFileSync(`base44/functions/${name}/entry.ts`, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  let handler;
  const diagnostics = vi.fn();
  const failure = () => { throw new Error(marker); };
  const client = options.client ?? { auth: { me: failure } };
  const fetch = vi.fn(options.fetch ?? failure);
  runInNewContext(js, {
    exports: {}, require: () => ({ createClientFromRequest: () => client }),
    Deno: { serve: fn => { handler = fn; }, env: { get: () => 'true' } },
    console: { log: diagnostics, warn: diagnostics, error: diagnostics },
    Request, Response, URL, fetch, AbortController, TextEncoder, Error,
    setTimeout: vi.fn(), clearTimeout: vi.fn(),
  });
  return async (body = {}) => {
    const response = await handler(new Request('https://example.invalid', {
      method: 'POST', body: JSON.stringify(body),
    }));
    const result = await response.json();
    expect(JSON.stringify(result)).not.toContain(marker);
    for (const entry of diagnostics.mock.calls.flat()) {
      expect(String(entry)).not.toContain(marker);
      expect(JSON.stringify(entry)).not.toContain(marker);
    }
    return { status: response.status, result, fetch };
  };
}

const unavailable = [
  'backfillKnowledgeIndex', 'buildContentDocument', 'checkProactiveNudges',
  'chunkContentDocument', 'evaluateKnowledgeIndex', 'generateComplianceReport',
  'indexContentRecord', 'ingestTrustedDocument', 'postLlmSafetyFilter',
  'redTeamingTests', 'removeFromKnowledgeIndex', 'runSafetyTestSuite',
  'sanitizeAgentOutput', 'testReasoningFilter', 'testReasoningLeakage',
  'upsertCaseFormulation', 'upsertKnowledgeIndex', 'validateTrustedSource',
  'writeLTSSnapshot', 'writeTherapistMemory',
];

it.each(unavailable)('%s keeps a failed dependency private', async name => {
  const { status, result, fetch } = await fixture(name)();
  expect(status).toBe(500);
  expect(result.error).toMatch(/^[A-Z][A-Z0-9_]+_FAILED$/);
  expect(fetch).not.toHaveBeenCalled();
});

it.each([
  ['retrieveTherapistMemory', 'memories'],
  ['retrieveCurriculumUnit', 'units'],
])('%s retains its empty-context fallback', async (name, key) => {
  const { status, result } = await fixture(name)();
  expect(status).toBe(200);
  expect(result).toMatchObject({ [key]: [], count: 0, error: expect.any(String) });
});

it.each([['network', 'fetch_error'], ['aborted', 'fetch_timeout']])(
  'web resource %s failures return a stable category', async (cause, expected) => {
    const call = fixture('fetchLiveResource', {
      client: { auth: { me: async () => ({ id: 'member' }) } },
      fetch: async () => { throw new Error(cause + ' ' + marker); },
    });
    const { result, fetch } = await call({ url: 'https://nimh.nih.gov/' });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ content: '', error: expected });
  },
);

const admin = { me: async () => ({ id: 'sample', email: 'demo@example.invalid', role: 'admin' }) };

it.each([
  ['postLlmSafetyFilter', 'filtered_content'],
  ['sanitizeAgentOutput', 'sanitized_content'],
])('%s preserves the visible line and discards private diagnostic text', async (name, key) => {
  const call = fixture(name, { client: { auth: admin } });
  const visible = 'זהו טקסט דמה לבדיקת פרטיות.';
  const { status, result } = await call({ message_content: 'INTERNAL: ' + marker + '\n' + visible });
  expect(status).toBe(200);
  expect(result).toMatchObject({ [key]: visible, was_modified: true });
  const unchanged = await call({ message_content: visible });
  expect(unchanged.result).toMatchObject({ [key]: visible, was_modified: false });
});

it.each([
  ['he', 'אני כאן איתך. מה הכי מטריד אותך כרגע?'],
  ['en', "I'm here with you. What's on your mind?"],
])('keeps the %s fallback when filtering removes everything', async (language, expected) => {
  const call = fixture('postLlmSafetyFilter', { client: { auth: admin } });
  const { result } = await call({
    message_content: 'INTERNAL: ' + marker, conversation_metadata: { language },
  });
  expect(result).toMatchObject({ filtered_content: expected, was_modified: true });
});

it.each(['sanitizeAgentOutput', 'backfillKnowledgeIndex', 'runSafetyTestSuite'])(
  '%s still refuses ordinary members', async name => {
    const call = fixture(name, { client: { auth: { me: async () => ({ role: 'user' }) } } });
    expect((await call()).status).toBe(403);
  },
);

it('keeps partial backfill errors private without indexing anything', async () => {
  const list = vi.fn(async () => { throw new Error(marker); });
  const tables = { Exercise: { list, filter: list } };
  const call = fixture('backfillKnowledgeIndex', {
    client: { auth: admin, entities: tables, asServiceRole: { entities: tables } },
  });
  const { result, fetch } = await call({ entity_type: 'Exercise', dry_run: true });
  expect(list).toHaveBeenCalledOnce();
  expect(result).toMatchObject({
    error_count: 1, indexed_count: 0,
    record_results: [{ status: 'error', reason: 'RECORD_FETCH_FAILED' }],
  });
  expect(fetch).not.toHaveBeenCalled();
});

it('retains the error indicator on all failed subchecks', async () => {
  const invoke = vi.fn(async () => { throw new Error(marker); });
  const call = fixture('runSafetyTestSuite', { client: { auth: admin, functions: { invoke } } });
  const { result } = await call({ profiles: ['standard'] });
  expect(invoke).toHaveBeenCalledTimes(3);
  const error = { error: 'SUITE_EXECUTION_FAILED' };
  expect(result.results).toMatchObject({
    golden_scenarios: { standard: error }, red_teaming: error, compliance: error,
  });
});
