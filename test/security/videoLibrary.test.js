import { afterEach, describe, expect, it, vi } from 'vitest';
import { libraryCatalog, matches, originalFor, progressMap, suggested } from '../../src/components/video/catalog.js';
import { loadCovers, openLibrary } from '../../src/components/video/pilot.js';
afterEach(() => vi.unstubAllGlobals());

describe('Member video catalog', () => {
  const catalog = libraryCatalog('en');
  it.each(['en','he','es','fr','de','it','pt'])('provides the complete collection in %s', lang => {
    const { items, ui, byId, episodes, originals, locale } = libraryCatalog(lang);
    expect(locale).toBe(lang);
    expect(byId.size).toBe(38);
    expect(items.every(item => item.title?.trim() && item.duration > 0)).toBe(true);
    expect(ui.covers).toHaveLength(3);
    expect(new Set(episodes.map(item => item.story)).size).toBe(21);
    expect(episodes.filter(item => matches(item, ui.episode + ' 15', ui)).map(item => item.id)).toEqual(['MP15']);
    for (const n of [1,2,3]) expect(episodes.filter(item => item.series === n)).toHaveLength(7);
    expect(episodes.every(item => item.step && item.story && item.action.page && item.duration === 180)).toBe(true);
    expect(originals).toHaveLength(17);
    expect(originals.every(item => matches(item, item.english, ui))).toBe(true);
  });
  it('maps previous playlist files without ever reusing query credentials', () => {
    for (const film of catalog.originals) {
      const videoUrl = 'https://example.invalid/o/' + encodeURIComponent(film.file) + '?token=synthetic';
      expect(originalFor({ videoUrl }, catalog.originals)).toBe(film);
    }
    expect(originalFor({ title: 'Other' }, catalog.originals)).toBeUndefined();
  });
  it('resumes the latest unfinished episode owned by the viewer and keeps completed duplicates', () => {
    const row = { id: 'a', video_id: 'MP02', created_by: 'member', progress: 55 };
    const state = progressMap([row, { ...row, progress: 5 }, { ...row, created_by: 'other', completed: true },
      { ...row, video_id: 'MP01', completed: true }, { ...row, video_id: 'MP01', progress: 90 },
      { ...row, video_id: 'old' }], 'member', new Map([['old','CB01']]));
    expect(state.get('MP02').progress).toBe(55);
    expect(state.get('MP01').completed).toBe(true);
    expect(state.get('CB01').progress).toBe(55);
    expect(suggested(catalog.episodes, state).id).toBe('MP02');
    expect(progressMap([row], 'other').size).toBe(0);
  });
  it('refuses incomplete sessions and invalid identifiers locally', async () => {
    vi.stubGlobal('window', { localStorage: { getItem: () => null } });
    vi.stubGlobal('fetch', vi.fn());
    const { signal } = new AbortController();
    expect(() => openLibrary(signal, 'MP01?v=1')).toThrow('UNKNOWN_VIDEO');
    await expect(openLibrary(signal, 'MP01')).rejects.toThrow('SIGN_IN');
    await expect(loadCovers(0, signal)).rejects.toThrow('SIGN_IN');
    await expect(loadCovers(4, signal)).rejects.toThrow('INVALID_ART');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('uses a bearer only in headers for cookie-restricted players and revokes URLs on exit', async () => {
    vi.stubGlobal('window', { localStorage: { getItem: () => 'synthetic-test-only' } });
    vi.stubGlobal('location', { origin: 'https://localhost' });
    vi.stubGlobal('fetch', vi.fn(async url => new Response('sample', {
      headers: { 'Content-Type': url.endsWith('vtt') ? 'text/vtt' : 'video/mp4' },
    })));
    const abort = new AbortController();
    const controller = await openLibrary(abort.signal, 'MP08');
    const caption = await controller.track('he');
    expect(caption).toBe(await controller.track('he'));
    const old = await openLibrary(abort.signal, 'CB17');
    expect(() => old.track('he')).toThrow('INVALID_LANGUAGE');
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['MP08.mp4','MP08.he.vtt','CB17.mp4']
      .map(name => 'https://media.mindful-path.me/library-v1/' + name));
    for (const [, init] of fetch.mock.calls) {
      expect(init.credentials).toBe('omit');
      expect(init.headers.Authorization).toBe('Bearer synthetic-test-only');
    }
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    abort.abort();
    for (const src of [controller.video, caption, old.video]) expect(revoke).toHaveBeenCalledWith(src);
    revoke.mockRestore();
  });
});
