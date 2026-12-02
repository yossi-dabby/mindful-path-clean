import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Execute the real handler with synthetic auth, environment and upstream fetch.
// Never read the deployed secrets or send a provider request.
const source = readFileSync('base44/functions/retrieveRelevantContent/entry.ts', 'utf8').replace(/^import .*;\n/gm, '');
const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const syntheticSecret = 'SYNTHETIC_PROVIDER_SECRET_FOR_REGRESSION';
function setup(fetchMock, { auth = async () => ({ id: 'synthetic-user' }), enabled = 'true' } = {}) {
  const env = {
    KNOWLEDGE_RETRIEVAL_ENABLED: enabled,
    KNOWLEDGE_PROVIDER: 'openai_pinecone',
    KNOWLEDGE_EMBEDDING_KEY: syntheticSecret,
    KNOWLEDGE_INDEX_KEY: syntheticSecret,
    KNOWLEDGE_INDEX_HOST: 'https://synthetic.example.test',
    KNOWLEDGE_INDEX_NAME: 'synthetic',
  };
  const log = { log: vi.fn(), error: vi.fn() };
  let handler;
  new Function('Deno', 'createClientFromRequest', 'fetch', 'console', js)(
    { env: { get: key => env[key] }, serve: fn => { handler = fn; } },
    () => ({ auth: { me: auth } }), fetchMock, log,
  );
  const call = (body = { query: 'synthetic shared-content query' }) => handler(new Request('https://app.example.test/retrieve', { method: 'POST', body: JSON.stringify(body) }));
  return { call, log };
}
const embedding = () => Response.json({ data: [{ embedding: [0.1, 0.2] }] });
const matches = () => Response.json({ matches: [{ id: 'chunk', score: 0.8, metadata: { title: 'Synthetic exercise', entity_type: 'Exercise', language: 'en' } }] });
afterEach(() => vi.useRealTimers());

describe('live retrieval provider boundaries (synthetic provider)', () => {
  it.each([401, 403, 429, 503])('sanitizes upstream embedding HTTP %s without exposing its body', async status => {
    const fetchMock = vi.fn(async () => new Response('invalid key: ' + syntheticSecret, { status }));
    const { call, log } = setup(fetchMock);
    const res = await call();
    expect(res.status).toBe(status >= 429 ? 503 : 502);
    expect(await res.json()).toEqual({ error: 'Knowledge retrieval is temporarily unavailable. Please try again.', code: 'KNOWLEDGE_PROVIDER_UNAVAILABLE' });
    expect(JSON.stringify(log.error.mock.calls)).not.toContain(syntheticSecret);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
  it('sanitizes the vector-provider body and does not retry', async () => {
    const fetchMock = vi.fn().mockImplementationOnce(async () => embedding()).mockImplementationOnce(async () => new Response(syntheticSecret, { status: 503 }));
    const { call, log } = setup(fetchMock);
    const res = await call();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain(syntheticSecret);
    expect(JSON.stringify(log.error.mock.calls)).not.toContain(syntheticSecret);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it('does not expose a transport exception', async () => {
    const { call, log } = setup(async () => { throw new Error(syntheticSecret); });
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain(syntheticSecret);
    expect(JSON.stringify(log.error.mock.calls)).not.toContain(syntheticSecret);
  });
  it.each(['headers', 'body', 'search'])('bounds a stalled %s and aborts the request', async mode => {
    vi.useFakeTimers();
    let signal;
    const fetchMock = vi.fn(async (_url, options) => {
      if (mode === 'search' && fetchMock.mock.calls.length === 1) return embedding();
      signal = options.signal;
      if (mode === 'body') return { ok: true, json: () => new Promise(() => {}) };
      return new Promise(() => {});
    });
    const { call } = setup(fetchMock);
    const pending = call();
    await vi.advanceTimersByTimeAsync(10_001);
    const res = await pending;
    expect(res.status).toBe(504);
    expect(await res.json()).toMatchObject({ code: 'KNOWLEDGE_PROVIDER_TIMEOUT' });
    expect(signal.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(mode === 'search' ? 2 : 1);
  });
  it('preserves the successful result and filter contract', async () => {
    const fetchMock = vi.fn().mockImplementationOnce(async () => embedding()).mockImplementationOnce(async () => matches());
    const { call } = setup(fetchMock);
    const res = await call({ query: 'exercise', language: 'en', entity_types: ['Exercise'], top_k: 3, min_score: 0.5 });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: 'live', provider: 'openai_pinecone', total_results: 1, results: [{ chunk_id: 'chunk', title: 'Synthetic exercise' }], filters_applied: { entity_types: ['Exercise'], top_k: 3 } });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ topK: 3, filter: { entity_type: { '$in': ['Exercise'] } } });
  });
  it('handles malformed successful provider responses as unavailable', async () => {
    const { call } = setup(async () => Response.json({ data: [] }));
    const res = await call();
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ code: 'KNOWLEDGE_PROVIDER_UNAVAILABLE' });
  });
  it('does not contact providers for dry-run, disabled or unauthenticated requests', async () => {
    const f = vi.fn();
    expect(await (await setup(f).call({ query: 'test', dry_run: true })).json()).toMatchObject({ mode: 'dry_run' });
    expect(await (await setup(f, { enabled: 'false' }).call()).json()).toMatchObject({ mode: 'no_op' });
    expect((await setup(f, { auth: async () => { throw { response: { status: 401 } }; } }).call()).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });
});
