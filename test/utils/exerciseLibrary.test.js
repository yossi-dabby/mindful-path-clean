import { describe, expect, it, vi } from 'vitest';
import { SUPPORTED_APP_LOCALES } from '../../src/components/i18n/appLocale.js';
import { LOCAL_EXERCISES, mergeExercises } from '../../src/components/exercises/exercisesData.js';
import { localizeExercise, localizeExerciseCollection, matchesExerciseSearch } from '../../src/components/exercises/exerciseLocalization.js';
import { loadExerciseAudio, loadExerciseLibrary, saveLibraryCompletion, saveLibraryFavorite } from '../../src/lib/exerciseLibrary.js';

// Reproduce the non-breathing library using only titles and synthetic IDs.
const extra = ['Post-Setback Reset Plan', 'Safe Place Visualization', 'Self-Compassion Break',
  'Approach vs Avoidance', 'Positive Data Log', 'Mindful Listening Practice',
  'Mindful Walking Meditation', 'Mindful Breathing Anchor'];
const aliases = ['Sleep Body Scan', 'Body Scan Meditation', 'Full Body Scan Meditation',
  '5-4-3-2-1 Grounding Technique', 'Five Senses Grounding', '5-4-3-2-1 Grounding',
  'Thought Record Challenge', 'Cognitive Reframing Worksheet', 'Behavioral Activation Scheduling',
  'Behavioral Activation', 'Scheduled Worry Time', 'Urge Surfing Basics', 'Pleasure-Mastery Balance'];
const copies = ['Activity Scheduling', 'Decatastrophizing Practice', 'Evidence-Based Reality Testing',
  'Cognitive Distortion Detective', 'Progressive Muscle Relaxation', 'Progressive Muscle Relaxation', 'Thought Challenging'];
const remote = [...extra, ...aliases, ...copies].map((title, index) =>
  ({ id: 'copy-' + index, title, category: 'mindfulness', language: 'en' }));
const all = mergeExercises(remote);

describe('Exercise catalog QA', () => {
  it.each(SUPPORTED_APP_LOCALES)('shows the same 48 distinct complete practices in %s', language => {
    const rows = localizeExerciseCollection(all, language);
    expect(rows).toHaveLength(48);
    expect(new Set(rows.map(row => row.title)).size).toBe(48);
    expect(new Set(rows.map(row => row.instructions)).size).toBe(48);
    expect(rows.flatMap(row => row.aliasIds).sort()).toEqual(all.map(row => row.id).sort());
    for (const row of rows) {
      expect(row.content_language).toBe(language);
      expect(row.detailed_steps.length).toBeGreaterThan(1);
      const text = [row.title, row.description, row.instructions, ...row.tags, ...row.tips, ...row.benefits,
        ...row.detailed_steps.flatMap(step => [step.title, step.description])];
      for (const value of text) {
        expect(value.trim()).not.toBe('');
        expect(value).not.toMatch(/undefined|\bnull\b|\{\{|�/);
      }
      if (language !== 'en') {
        const original = localizeExercise(all.find(item => item.id === row.id), 'en');
        expect(row.description).not.toBe(original.description);
        expect(row.instructions).not.toBe(original.instructions);
      }
    }
    for (const alias of remote.filter(item => aliases.includes(item.title))) {
      const translated = localizeExercise(alias, language);
      const matches = rows.filter(row => row.aliasIds.includes(alias.id));
      expect(matches).toHaveLength(1);
      expect(matchesExerciseSearch(matches[0], translated.title)).toBe(true);
      for (const field of ['description', 'steps', 'tips', 'benefits', 'tags']) {
        expect(matches[0][field]).toEqual(translated[field]);
      }
    }
  });

  it('keeps different versions distinct and uses a stable ID independent of sorting and favorites', () => {
    const rows = [
      { id: 'b', title: '  thought   record  ', favorite: true },
      { id: 'a', title: 'Thought Record' },
      { id: 'c', title: 'Thought Record', translations: { en: { instructions: 'A separate variant.' } } },
      { id: 'd', title: 'New', instructions: 'One' },
      { id: 'e', title: 'New', instructions: 'Two' },
    ];
    for (const source of [rows, [...rows].reverse()]) {
      const result = localizeExerciseCollection(source, 'en');
      expect(result).toHaveLength(4);
      expect(result.find(item => item.id === 'a')).toMatchObject({ favorite: true, favoriteIds: ['b'] });
    }
  });

  it('counts each historical ID once, keeps every category, ignores foreign records and saves one increment', async () => {
    const current = LOCAL_EXERCISES[0].id;
    const catalog = { id: 'old', title: 'Five Senses Grounding', category: 'mindfulness', duration_options: [3, 5] };
    const rows = [
      { id: 'prev', exercise_id: current, completed_count: 50, updated_date: '2026-01-01' },
      { id: 'new', exercise_id: current, completed_count: 1, favorite: true, updated_date: '2026-02-01' },
      { id: 'earlier', exercise_id: 'old', completed_count: 3, total_time_practiced: 8, favorite: true },
      { id: 'foreign', exercise_id: 'old', completed_count: 90, created_by_id: 'someone-else', updated_date: '2026-03-01' },
    ];
    for (const row of rows) row.created_by_id ??= 'member';
    const entity = { filter: vi.fn().mockResolvedValue(rows), update: vi.fn(), create: vi.fn() };
    const entities = { Exercise: { list: vi.fn().mockResolvedValue([catalog, catalog, { id: 'b', category: 'breathing' }]) }, UserExerciseProgress: entity };
    const result = await loadExerciseLibrary(entities, 'member', mergeExercises);
    const cards = localizeExerciseCollection(result.rows, 'en');
    expect(cards).toHaveLength(40);
    const card = cards[0];
    expect(card).toMatchObject({ completed_count: 4, total_time_practiced: 8, favorite: true,
      categories: ['grounding', 'mindfulness'], duration_options: [3, 5, 10] });
    entity.filter.mockResolvedValueOnce([rows[1]]).mockResolvedValueOnce([rows[1]]).mockResolvedValueOnce([rows[2]]);
    await saveLibraryCompletion(entity, 'member', card.id, 5);
    expect(entity.update).toHaveBeenCalledWith('new', expect.objectContaining({ completed_count: 2, total_time_practiced: 5 }));
    await saveLibraryFavorite(entity, 'member', card);
    expect(entity.update).toHaveBeenCalledWith('new', { favorite: false });
    expect(entity.update).toHaveBeenCalledWith('earlier', { favorite: false });
    expect(entity.create).not.toHaveBeenCalled();
  });

  it('never substitutes empty personal progress if that request fails', async () => {
    const entities = { Exercise: { list: async () => remote }, UserExerciseProgress: { filter: async () => { throw Error('offline'); } } };
    await expect(loadExerciseLibrary(entities, 'member', mergeExercises)).rejects.toThrow('offline');
  });
});

it('keeps every distinct recording and fetches separately linked audio across original ids', async () => {
  const rows = localizeExerciseCollection(mergeExercises([
    { id: 'one', title: 'Body Scan Meditation', video_url: '/video1', audio_url: '/audio1' },
    { id: 'two', title: 'Sleep Body Scan', video_url: '/video1', audio_url: '/audio2' },
    { id: 'three', title: 'Full Body Scan Meditation', video_url: '/video2' },
  ]), 'he');
  const scan = rows.find(row => row.id === 'local-grounding-body-scan');
  expect(scan.videoUrls).toEqual(['/video1', '/video2']);
  expect(scan.audioUrls).toEqual(['/audio1', '/audio2']);
  const filter = vi.fn(async ({ linked_exercise_id: id }) => {
    if (id === 'three') throw Error('Unavailable');
    return [{ id: 'recording', linked_exercise_id: 'two' }, { id: 'other', linked_exercise_id: 'unrelated' }];
  });
  expect(await loadExerciseAudio({ filter }, scan.aliasIds)).toEqual([{ id: 'recording', linked_exercise_id: 'two' }]);
  expect(filter.mock.calls.map(([q]) => q.linked_exercise_id).sort()).toEqual(['local-grounding-body-scan', 'one', 'three', 'two']);
});

it('retains a projected recording without a link field once when the API already filtered it', async () => {
  const clip = { id: 'sample', title: 'Guided' };
  const filter = vi.fn(async () => [clip]);
  expect(await loadExerciseAudio({ filter }, ['a', 'b'])).toEqual([clip]);
  expect(filter.mock.calls).toEqual([[{ linked_exercise_id: 'a' }], [{ linked_exercise_id: 'b' }]]);
});
