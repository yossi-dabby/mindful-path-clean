import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { it, expect, vi } from 'vitest';
import ts from 'typescript';

function fixture(getConversation) {
  const source = readFileSync('base44/functions/sanitizeConversation/entry.ts', 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const log = vi.fn();
  const client = { auth: { me: async () => ({ id: 'member' }) }, agents: { getConversation } };
  let handler;
  runInNewContext(js, {
    exports: {}, require: () => ({ createClientFromRequest: () => client }),
    Deno: { serve: fn => { handler = fn; } }, Response, console: { warn: log, error: log, log },
  });
  return { log, run: () => handler({ json: async () => ({ conversation_id: 'fixture' }) }) };
}

it('returns a stable error without leaking internal details', async () => {
  const h = fixture(async () => { throw new Error('private diagnostic'); });
  const res = await h.run();
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: 'SANITIZATION_FAILED' });
  expect(h.log).not.toHaveBeenCalled();
});

it('keeps malformed and structured messages out of diagnostics', async () => {
  const h = fixture(async () => ({ messages: [
    { role: 'assistant', content: '{private text' },
    { role: 'assistant', content: '{"assistant_message":"example"}' },
  ] }));
  const res = await h.run();
  expect(await res.json()).toMatchObject({ sanitized_count: 1, total_messages: 2 });
  expect(h.log).not.toHaveBeenCalled();
});
