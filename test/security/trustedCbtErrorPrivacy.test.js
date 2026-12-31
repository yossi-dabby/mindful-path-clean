import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { it, expect, vi } from 'vitest';
import ts from 'typescript';

const js = ts.transpileModule(readFileSync('base44/functions/retrieveTrustedCBTContent/entry.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function fixture({ member = true, json, lookup } = {}) {
  const log = vi.fn();
  const filter = vi.fn(lookup ?? (async () => []));
  const client = {
    auth: { me: async () => member ? { id: 'sample' } : null },
    asServiceRole: { entities: { TrustedCBTChunk: { filter } } },
  };
  let handler;
  runInNewContext(js, {
    exports: {}, require: () => ({ createClientFromRequest: () => client }),
    Deno: { serve: fn => { handler = fn; } }, Response, console: { warn: log, error: log, log },
  });
  return { log, filter, run: () => handler({ json: json ?? (async () => ({ language: 'he-IL' })) }) };
}

const internal = 'synthetic-private-detail-202';
const failure = async () => { throw new Error(internal); };

it.each([
  ['input decoding', { json: failure }],
  ['content lookup', { lookup: failure }],
  ['unexpected thrown value', { lookup: async () => { throw null; } }],
])('keeps %s errors out of the response and diagnostics', async (_stage, options) => {
  const h = fixture(options);
  const res = await h.run();
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: 'TRUSTED_CBT_RETRIEVAL_FAILED' });
  expect(JSON.stringify(h.log.mock.calls)).not.toContain(internal);
});

it('keeps anonymous requests out of retrieval', async () => {
  const h = fixture({ member: false });
  const res = await h.run();
  expect(res.status).toBe(401);
  expect(h.filter).not.toHaveBeenCalled();
});

it('retains the language check and the empty-result contract', async () => {
  const h = fixture({ json: async () => ({ language: 'unknown' }) });
  expect(await (await h.run()).json()).toMatchObject({
    results: [], total_results: 0, reason: 'missing_or_unsupported_language',
  });
  expect(h.filter).not.toHaveBeenCalled();
});

it('retains the normalized language filter and successful results', async () => {
  const h = fixture({ lookup: async () => [{ id: 'demo', language: 'he' }] });
  const res = await h.run();
  expect(h.filter).toHaveBeenCalledWith({ is_active: true, language: 'he' });
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ results: [{ id: 'demo' }], total_results: 1, language: 'he' });
});
