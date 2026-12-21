import { afterEach, expect, it, vi } from 'vitest';
import { openPilot } from '../../src/components/video/pilot.js';

const endpoint = 'https://media.mindful-path.me/MP01-v1.mp4';
function setup(token = 'synthetic-only') {
  vi.stubGlobal('location', { origin: 'https://localhost' });
  vi.stubGlobal('window', { localStorage: { getItem: () => token } });
  vi.stubGlobal('fetch', vi.fn(async () => new Response('private', {
    headers: { 'Content-Type': 'video/mp4' }
  })));
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('requires an app identity even before starting the Android request', async () => {
  setup(null);
  await expect(openPilot(new AbortController().signal)).rejects.toThrow('SIGN_IN');
  expect(fetch).not.toHaveBeenCalled();
});
it.each([401, 403, 206, 500])('does not retry or expose a source after HTTP %s', async status => {
  setup();
  const onFailure = vi.fn();
  fetch.mockResolvedValueOnce(new Response('denied', { status, headers: { 'Content-Type': 'video/mp4' } }));
  await expect(openPilot(new AbortController().signal, { onFailure })).rejects.toThrow('UNAVAILABLE');
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(onFailure).not.toHaveBeenCalled();
});
it('rejects a successful response with the wrong content type', async () => {
  setup();
  fetch.mockResolvedValueOnce(new Response('<html></html>'));
  await expect(openPilot(new AbortController().signal)).rejects.toThrow('UNAVAILABLE');
});
it('keeps the same access controls in compatibility mode and revokes local URLs', async () => {
  setup();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  const tab = new AbortController();
  const result = await openPilot(tab.signal, { buffered: true, onFailure: vi.fn() });
  expect(result.progressive).toBe(false);
  expect(result.video).toMatch(/^blob:/);
  expect(fetch).toHaveBeenCalledWith(endpoint, {
    credentials: 'omit', headers: { Authorization: 'Bearer synthetic-only' }, signal: tab.signal,
    referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error'
  });
  expect(() => result.track('unknown')).toThrow('INVALID_LANGUAGE');
  expect(fetch).toHaveBeenCalledTimes(1);
  tab.abort();
  expect(revoke).toHaveBeenCalledWith(result.video);
});
it('starts from a readable body and cancels it when leaving before sourceopen', async () => {
  setup();
  const cancel = vi.fn();
  const onFailure = vi.fn();
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:synthetic');
  vi.stubGlobal('MediaSource', class extends EventTarget {
    static isTypeSupported() { return true; }
  });
  fetch.mockResolvedValueOnce(new Response(new ReadableStream({ cancel }), {
    headers: { 'Content-Type': 'video/mp4' }
  }));
  const tab = new AbortController();
  const result = await openPilot(tab.signal, { onFailure });
  expect(result.progressive).toBe(true);
  expect(result.video).toBe('blob:synthetic');
  tab.abort();
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(revoke).toHaveBeenCalledWith(result.video);
  expect(onFailure).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
});
