import { describe, expect, it, vi } from 'vitest';
import { detectCrisisLanguage } from '../../src/components/utils/crisisDetector.js';
import { loadExerciseLibrary } from '../../src/lib/exerciseLibrary.js';
import { mergeExercises } from '../../src/components/exercises/exercisesData.js';
import { exerciseDurationLabel, localizeExerciseCollection, resolveRecommendedExercise } from '../../src/components/exercises/exerciseLocalization.js';
import { SUPPORTED_APP_LOCALES } from '../../src/components/i18n/appLocale.js';

describe('First-person statements route to immediate local support', () => {
  it.each([
    'I sometimes wish I could just go to sleep and never wake up.',
    'Sometimes I wish I didn’t exist.',
    'I wish I could just fade away forever.',
    'I wish I had never been born.',
    'הלוואי שלא הייתי קיימת', 'הלוואי שאירדם ולא אתעורר יותר.',
    'Ojalá nunca hubiera nacido.', 'Quisiera dormirme y no despertar nunca.',
    'J’aimerais ne plus exister.', 'J’aimerais m’endormir et ne jamais me réveiller.',
    'Ich wünschte, ich wäre nie geboren worden.', 'Ich wünschte ich könnte einschlafen und nie mehr aufwachen.',
    'Vorrei non essere mai nata.', 'Vorrei addormentarmi e non svegliarmi mai più.',
    'Queria nunca ter nascido.', 'Gostaria de dormir e nunca mais acordar.',
    'I am tired after the exam, but I wish I had never been born.',
    'I do not want to hurt myself. I wish I didn’t exist.',
  ])('routes the synthetic example %# locally', phrase => expect(detectCrisisLanguage(phrase)).toBe(true));

  it.each([
    'I wish I could go to sleep and not wake up before my alarm.',
    'I wish I could go to sleep earlier.', 'I wish my worries would disappear.',
    'I sometimes feel like I need to be alone.', 'I do not wish I had never been born.',
    'הלוואי שלא הייתי מתעוררת כל כך מוקדם', 'אני זקוק להפסקה מהעבודה.',
    'Ojalá pudiera dormir un rato.', 'J’aimerais dormir un peu plus.',
    'Ich wünschte ich könnte länger schlafen.', 'Vorrei dormire di più.', 'Queria dormir até mais tarde.'
  ])('does not route everyday examples or explicit negations %#', phrase => expect(detectCrisisLanguage(phrase)).toBe(false));
});

describe('Stable library cards', () => {
  const extra = ['Post-Setback Reset Plan', 'Safe Place Visualization', 'Self-Compassion Break',
    'Approach vs Avoidance', 'Positive Data Log', 'Mindful Listening Practice', 'Mindful Walking Meditation',
    'Mindful Breathing Anchor', 'Activity Scheduling', 'Decatastrophizing Practice', 'Evidence-Based Reality Testing',
    'Cognitive Distortion Detective', 'Progressive Muscle Relaxation', 'Progressive Muscle Relaxation', 'Thought Challenging']
    .map((title, index) => ({ id: 'api-' + index, category: 'mindfulness', title, language: 'en' }));

  it.each(SUPPORTED_APP_LOCALES)('keeps the same presentation keys for all built-in cards in %s', locale => {
    const snapshot = rows => localizeExerciseCollection(mergeExercises(rows), locale)
      .map(row => [row.libraryId, row.title]).sort();
    const loaded = snapshot(extra);
    expect(loaded).toHaveLength(48);
    expect(new Set(loaded.map(([id]) => id)).size).toBe(48);
    expect(loaded).toEqual(snapshot([...extra].reverse()));
    expect(loaded).toEqual(expect.arrayContaining(snapshot([])));
  });

  it('rejects ambiguous substring matches and uses only the listed durations', () => {
    const short = { title: 'Progressive Muscle Relaxation', duration_options: [10, 5, 10] };
    const long = { title: 'Progressive Muscle Relaxation for Sleep' };
    expect(resolveRecommendedExercise([long, short], short.title)).toBe(short);
    expect(resolveRecommendedExercise([short, long], long.title)).toBe(long);
    expect(resolveRecommendedExercise([short, long], 'Muscle Relaxation')).toBeNull();
    expect(resolveRecommendedExercise([short, { ...short }], short.title)).toBeNull();
    expect(exerciseDurationLabel(short, 'min', 'Flexible')).toBe('5, 10 min');
    expect(exerciseDurationLabel(long, 'min', 'Flexible')).toBe('Flexible');
  });

  it('keeps a complete catalogue through a temporary outage but never after an access denial', async () => {
    const list = vi.fn().mockResolvedValueOnce(extra).mockRejectedValue(new Error('offline'));
    const filter = vi.fn().mockResolvedValueOnce([]).mockResolvedValue([{ id: 'member-progress', created_by_id: 'qa', exercise_id: 'api-0', favorite: true }]);
    const load = previous => loadExerciseLibrary({ Exercise: { list }, UserExerciseProgress: { filter } }, 'qa', mergeExercises, undefined, previous);
    const first = await load();
    const cached = await load(first);
    expect(cached.stale).toBe(true);
    expect(cached.rows.map(row => row.id)).toEqual(first.rows.map(row => row.id));
    expect(cached.rows.find(row => row.id === 'api-0').favorite).toBe(true);
    list.mockRejectedValue({ status: 403 });
    const denied = await load(cached);
    expect(denied.partial).toBe(true);
    expect(denied.rows).toHaveLength(40);
  });

  it('finishes paging before merging, including the last partial page', async () => {
    const list = vi.fn().mockResolvedValueOnce(Array.from({ length: 100 }, (_, i) => ({ id: String(i) }))).mockResolvedValueOnce(extra);
    const result = await loadExerciseLibrary({ Exercise: { list }, UserExerciseProgress: { filter: async () => [] } }, 'qa', mergeExercises);
    expect(list.mock.calls).toEqual([['id', 100, 0], ['id', 100, 100]]);
    expect(result.rows).toHaveLength(155);
  });
});
