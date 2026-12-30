import { inlineCaption } from '../../src/components/video/captionTime.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { libraryCatalog, matches, originalFor, playhead, progressMap, suggested } from '../../src/components/video/catalog.js';
import { captionPreference, loadCovers, openLibrary, pilotLabels, rememberCaption, resetCaption } from '../../src/components/video/pilot.js';
afterEach(() => vi.unstubAllGlobals());

describe('Member video catalog', () => {
  const catalog = libraryCatalog('en');
  it.each(['en','he','es','fr','de','it','pt'])('provides the complete collection in %s', lang => {
    const { items, ui, byId, episodes, originals, locale } = libraryCatalog(lang);
    expect(locale).toBe(lang);
    expect(byId.size).toBe(83);
    expect(ui.tutorial).toBeTruthy();
    expect(ui.tutorial).not.toBe(ui.episode);
    expect(items.filter(item => matches(item, ui.tutorial + ' 08', ui)).map(item => item.id)).toEqual(['TC08']);
    expect(items.filter(item => matches(item, ui.episode + ' 08', ui)).map(item => item.id)).toEqual(['MP08']);
    expect(items.every(item => item.title?.trim() && item.duration > 0)).toBe(true);
    expect(ui.covers).toHaveLength(8);
    expect(new Set(episodes.map(item => item.story)).size).toBe(56);
    expect(episodes.filter(item => matches(item, ui.episode + ' 15', ui)).map(item => item.id)).toEqual(['MP15']);
    for (const n of [1,2,3,4,5,6,7,8]) expect(episodes.filter(item => item.series === n)).toHaveLength(7);
    expect(episodes.every(item => item.step && item.story && item.action.page && item.duration === ([36, 37, 38].includes(item.number) ? 144 : 180))).toBe(true);
    const guides = items.filter(item => item.tutorial);
    expect(guides).toHaveLength(10);
    expect(guides.every(item => item.tool && item.action.page && item.collection && item.duration < 27)).toBe(true);
    expect(guides.reduce((time, film) => time + film.duration, 0)).toBeCloseTo(229.28);
    expect(byId.get('TC08')).toMatchObject({ duration: 21.88, action: { page: 'MoodTracker' } });
    expect(items.filter(item => matches(item, 'TC08', ui)).map(item => item.id)).toEqual(['TC08']);
    expect(originals).toHaveLength(17);
    const slower = ['CB01', 'CB02', 'CB03', 'CB04', 'CB08', 'CB10', 'CB14', 'CB17'];
    expect(items.filter(item => item.playbackRate === 0.95).map(item => item.id)).toEqual(slower);
    expect(items.filter(item => (item.playbackRate ?? 1) === 1)).toHaveLength(75);
    expect(ui.total).toContain('83');
    expect(ui.topics.map((name, i) => originals.filter(item => item.topic === i + 1 &&
      matches(item, name, ui)).length)).toEqual([5, 6, 6]);
    for (const item of items) {
      expect(byId.has(item.related)).toBe(true);
      expect(!!byId.get(item.related).series).not.toBe(!!item.series);
    }
    for (const key of ['subtitleLanguages','seeAll','videos','explore','related','trackLoading']) expect(ui[key]?.trim()).toBeTruthy();
    expect(originals.every(item => matches(item, item.english, ui))).toBe(true);
  });
  it('uses numeric elapsed time across both formats, without counting completed items as paused', () => {
    const ep = catalog.byId.get('MP21');
    expect(playhead(ep, { progress: 4 })).toEqual({ elapsed: '00:07', percent: 4, fraction: 0.04 });
    expect(playhead(ep, { progress: true }).percent).toBe(0);
    expect(playhead(ep, { progress: 100, completed: true }).percent).toBe(0);
    expect(playhead(catalog.byId.get('CB04'), { progress: 50 }).elapsed).toBe('01:02');
  });

  it.each([
    [0.21, 0.21, '00:37'],
    [0, 0, '00:00'],
    [undefined, 0.75, '02:15'],
    [-1, 0.75, '02:15'],
    [1, 0.75, '02:15'],
    [NaN, 0.75, '02:15'],
  ])('keeps watched progress when the resume position is %s', (resume_fraction, fraction, elapsed) => {
    expect(playhead(catalog.byId.get('MP08'), { progress: 75, resume_fraction }))
      .toEqual({ percent: 75, fraction, elapsed });
  });
  it('keeps exact whole-second labels on legacy records without a resume position', () => {
    expect(playhead(catalog.byId.get('MP08'), { progress: 35 })).toEqual({
      percent: 35, fraction: 0.35, elapsed: '01:03',
    });
  });
  it('preserves a completed replay position without marking the episode unfinished', () => {
    expect(playhead(catalog.byId.get('MP08'), { progress: 100, completed: true, resume_fraction: 0.25 }))
      .toEqual({ percent: 0, fraction: 0.25, elapsed: '00:45' });
  });

  it('remembers explicit off and isolates caption preferences across accounts and blocked storage', () => {
    const store = new Map();
    vi.stubGlobal('window', { localStorage: { getItem: key => store.get(key), setItem: (k,v) => store.set(k,v) } });
    rememberCaption('a', 'de');
    rememberCaption('b', '');
    rememberCaption('a', 'invalid');
    expect(captionPreference('a', 'he')).toBe('de');
    expect(captionPreference('b', 'he')).toBe('');
    expect(captionPreference('c', 'he')).toBe('he');
    expect(captionPreference(null, 'fr')).toBe('fr');
    rememberCaption('a', 'en', 'TC08');
    expect(captionPreference('a', 'he', 'TC09')).toBe('en');
    expect(captionPreference('a', 'he', 'MP08')).toBe('he');
    vi.stubGlobal('window', { get localStorage() { throw Error('blocked'); } });
    rememberCaption('a', 'it');
    expect(captionPreference('a', 'fr')).toBe('fr');
  });

  it.each(['en','he','es','fr','de','it','pt'])('restores the %s default without affecting other viewers', lang => {
    const store = new Map();
    vi.stubGlobal('window', { localStorage: { getItem: key => store.get(key) ?? null,
      setItem: (k,v) => store.set(k,v), removeItem: key => store.delete(key) } });
    const ui = pilotLabels(lang);
    const initial = lang === 'en' ? '' : lang;
    expect(ui.initial).toBe(initial);
    for (const title of [ui.expand, ui.collapse, ui.unavailable, ui.reset]) expect(title).toBeTruthy();
    const selected = id => captionPreference(id, null, 'MP01') ?? ui.initial;
    expect(selected('member')).toBe(initial);
    rememberCaption('member', 'it', 'MP01');
    rememberCaption('other', '', 'MP01');
    expect(selected('member')).toBe('it');
    resetCaption('member');
    expect(selected('member')).toBe(initial);
    expect(selected('other')).toBe('');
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
    expect(() => openLibrary(signal, 'MP57')).toThrow('UNKNOWN_VIDEO');
    await expect(openLibrary(signal, 'MP56')).rejects.toThrow('SIGN_IN');
    await expect(loadCovers(10, signal)).rejects.toThrow('SIGN_IN');
    await expect(loadCovers(11, signal)).rejects.toThrow('INVALID_ART');
    expect(() => openLibrary(signal, 'TC11')).toThrow('UNKNOWN_VIDEO');
    await expect(openLibrary(signal, 'TC10')).rejects.toThrow('SIGN_IN');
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
    const originalCaption = await old.track('he');
    expect(await old.track('he')).toBe(originalCaption);
    for (const invalid of ['en', 'he?x', 'constructor', ['he']]) {
      expect(() => old.track(invalid)).toThrow('INVALID_LANGUAGE');
    }
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['MP08.mp4','MP08.he.vtt','CB17.mp4','CB17.he.vtt']
      .map(name => 'https://media.mindful-path.me/library-v1/' + name));
    for (const [, init] of fetch.mock.calls) {
      expect(init.credentials).toBe('omit');
      expect(init.headers.Authorization).toBe('Bearer synthetic-test-only');
    }
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    abort.abort();
    for (const src of [controller.video, caption, old.video, originalCaption]) expect(revoke).toHaveBeenCalledWith(src);
    revoke.mockRestore();
  });
});

describe('Inline captions and the media clock', () => {
  const cues = [
    { startTime: 83.66, endTime: 87.337, text: 'Before A' },
    { startTime: 88.06, endTime: 91.868, text: 'A' },
    { startTime: 150.06, endTime: 154.002, text: 'Before B' },
    { startTime: 154.56, endTime: 157.4, text: 'B' },
    { startTime: 156.5, endTime: 158, text: 'C' }
  ];

  it('handles both MP01 checkpoints, backward seeking, gaps and exclusive ends', () => {
    expect(inlineCaption(cues, 84)).toBe('Before A');
    expect(inlineCaption(cues, 150)).toBe('');
    expect(inlineCaption(cues, 150.06)).toBe('Before B');
    expect(inlineCaption(cues, 90)).toBe('A');
    expect(inlineCaption(cues, 156)).toBe('B');
    expect(inlineCaption(cues, 156.5)).toBe('B C');
    expect(inlineCaption(cues, 157.4)).toBe('C');
    expect(inlineCaption(cues, 91.868)).toBe('');
    expect(inlineCaption(cues, 88.06)).toBe('A');
    expect(inlineCaption(cues, 88.059)).toBe('');
    expect(inlineCaption(null, 90)).toBe('');
    expect(inlineCaption(cues, NaN)).toBe('');
  });
});
