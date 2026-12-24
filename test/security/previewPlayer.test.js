import { afterEach, describe, expect, it, vi } from 'vitest';
import { matchesViewer, playerLink, showAppLink } from '../../src/components/video/preview.js';
import { loadCovers, openLibrary } from '../../src/components/video/pilot.js';
import { libraryCatalog } from '../../src/components/video/catalog.js';
afterEach(() => vi.unstubAllGlobals());

describe('Preview to authenticated player', () => {
  it('uses a fixed destination and an account check for all 73 films', async () => {
    for (const { id } of libraryCatalog('he').items) {
      const url = new URL(await playerLink(id, 'synthetic-viewer'));
      expect(url.origin + url.pathname).toBe('https://app.mindful-path.me/VideoPlayer');
      expect(url.search).toBe('?film=' + id + '&fromPreview=1');
      expect(url.href).not.toContain('synthetic-viewer');
      expect(await matchesViewer(url.hash, id, 'synthetic-viewer')).toBe(true);
      expect(await matchesViewer(url.hash, id, 'other-viewer')).toBe(false);
      expect(await matchesViewer(url.hash, id === 'MP01' ? 'CB17' : 'MP01', 'synthetic-viewer')).toBe(false);
      expect(await matchesViewer('', id, 'synthetic-viewer')).toBe(false);
      expect(await playerLink(id, 'synthetic-viewer')).not.toBe(url.href);
    }
    expect(await playerLink('MP01&videoUrl=external', 'viewer')).toBeNull();
    expect(await playerLink('MP01', null)).toBeNull();
    expect(showAppLink('https://app.mindful-path.me')).toBe(false);
    expect(showAppLink('https://mindful-path-75aeaf7d.base44.app')).toBe(true);
    expect(showAppLink('https://preview--other.base44.app')).toBe(false);
  });
  it.each(['https://preview--mindful-path-75aeaf7d.base44.app',
    'https://preview-sandbox--69504b725a07f5aa75aeaf7d.base44.app'])('binds every preview request to its viewer on %s', async origin => {
    vi.stubGlobal('location', { origin });
    vi.stubGlobal('window', { localStorage: { getItem: () => 'synthetic-test-only' } });
    vi.stubGlobal('fetch', vi.fn(async url => new Response('{}', {
      headers: { 'Content-Type': url.endsWith('json') ? 'application/json' : url.endsWith('vtt') ? 'text/vtt' : 'video/mp4' },
    })));
    expect(showAppLink(origin)).toBe(true);
    const abort = new AbortController();
    await expect(openLibrary(abort.signal, 'MP02')).rejects.toThrow('SIGN_IN');
    expect(fetch).not.toHaveBeenCalled();
    const movie = await openLibrary(abort.signal, 'MP02', { viewerId: 'member' });
    await movie.track('he');
    await loadCovers(1, abort.signal, 'member');
    expect(fetch).toHaveBeenCalledTimes(3);
    for (const [url, init] of fetch.mock.calls) {
      expect(url).not.toMatch(/session|member|synthetic|\?/);
      expect(init.credentials).toBe('omit');
      expect(init.headers).toEqual({ Authorization: 'Bearer synthetic-test-only', 'X-MP-Viewer': 'member' });
    }
    abort.abort();
  });
});
