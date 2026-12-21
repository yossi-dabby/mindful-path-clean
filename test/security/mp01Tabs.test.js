import { afterEach, expect, it, vi } from 'vitest';
import { openPilot } from '../../src/components/video/pilot.js';

const site = 'https://app.mindful-path.me';
const media = 'https://media.mindful-path.me';
afterEach(() => vi.unstubAllGlobals());

function mockBrowser(locks) {
  vi.stubGlobal('location', { origin: site });
  vi.stubGlobal('window', { localStorage: { getItem: () => 'synthetic-only' } });
  vi.stubGlobal('navigator', { locks });
  let live = false;
  const calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url, init) => {
    const method = init.method || 'GET';
    calls.push(method);
    if (url === media + '/session') {
      live = method === 'POST';
      return new Response(null, { status: 204 });
    }
    if (!live && !init.headers?.Authorization) return new Response(null, { status: 401 });
    return new Response('test', { headers: { 'Content-Type': url.endsWith('mp4') ? 'video/mp4' : 'text/vtt' } });
  }));
  return calls;
}

function lockManager() {
  let readers = 0;
  return {
    async request(name, options, callback) {
      if (options.mode === 'shared') {
        readers++;
        try { return await callback({ name }); } finally { readers--; }
      }
      if (!options.ifAvailable) throw Error('Cleanup must never queue behind another preview');
      return callback(readers ? null : { name });
    }
  };
}

it.each([0, 1])('leaving tab %i keeps the other viewer active until the last exit', async first => {
  const calls = mockBrowser(lockManager());
  const tabs = [new AbortController(), new AbortController()];
  const players = await Promise.all(tabs.map(t => openPilot(t.signal)));
  expect(players.every(p => p.stream)).toBe(true);
  tabs[first].abort();
  await new Promise(resolve => setTimeout(resolve, 0));
  const other = players[1 - first];
  expect((await fetch(other.track('he'), { credentials: 'include' })).status).toBe(200);
  expect((await fetch(other.video, { credentials: 'include', headers: { Range: 'bytes=80-' } })).status).toBe(200);
  expect(calls).not.toContain('DELETE');
  tabs[1 - first].abort();
  await vi.waitFor(() => expect(calls.filter(x => x === 'DELETE')).toHaveLength(1));
});

it('uses direct authenticated requests without changing the shared cookie if locks are unavailable', async () => {
  const calls = mockBrowser(undefined);
  const tab = new AbortController();
  const preview = await openPilot(tab.signal);
  expect(preview.stream).toBe(false);
  expect(await preview.track('he')).toMatch(/^blob:/);
  tab.abort();
  expect(calls).toEqual(['GET', 'GET']);
});

it.each(['abort', 'network'])('revokes the last grant after a pending HEAD ends in %s', async cause => {
  const calls = mockBrowser(lockManager());
  const normal = fetch.getMockImplementation();
  const tab = new AbortController();
  const problem = new Error('HEAD failed');
  let started;
  const head = new Promise(resolve => { started = resolve; });
  fetch.mockImplementation((url, init) => {
    if (init.method !== 'HEAD') return normal(url, init);
    started();
    if (cause === 'network') throw problem;
    return new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
  });
  const opening = openPilot(tab.signal);
  await head;
  if (cause === 'abort') tab.abort();
  await expect(opening).rejects.toBe(cause === 'abort' ? tab.signal.reason : problem);
  await vi.waitFor(() => expect(calls).toEqual(['POST', 'DELETE']), { timeout: 500 });
});

it('keeps the original initialization error if cleanup also fails', async () => {
  const calls = mockBrowser(lockManager());
  const normal = fetch.getMockImplementation();
  const problem = new Error('head failed');
  fetch.mockImplementation((url, init) => {
    if (init.method === 'HEAD') throw problem;
    if (init.method === 'DELETE') throw new Error('revocation failed');
    return normal(url, init);
  });
  await expect(openPilot(new AbortController().signal)).rejects.toBe(problem);
  expect(calls).toEqual(['POST']);
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledWith(media + '/session', expect.objectContaining({ method: 'DELETE' })), { timeout: 500 });
});

it('protects an existing viewer when another preview fails to initialize', async () => {
  const calls = mockBrowser(lockManager());
  const tab = new AbortController();
  const viewer = await openPilot(tab.signal);
  const normal = fetch.getMockImplementation();
  fetch.mockImplementationOnce(normal).mockRejectedValueOnce(new Error('head failed'));
  await expect(openPilot(new AbortController().signal)).rejects.toThrow('head failed');
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(calls).not.toContain('DELETE');
  expect((await fetch(viewer.track('he'), { credentials: 'include' })).status).toBe(200);
  tab.abort();
  await vi.waitFor(() => expect(calls.filter(x => x === 'DELETE')).toHaveLength(1));
});
