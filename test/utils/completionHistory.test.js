import { afterEach, describe, expect, it, vi } from 'vitest';
import { summarizeActivity } from '../../src/lib/activityProgress';
import { completionPatch, knownCompletions } from '../../src/lib/exerciseProgress';
import { saveLibraryCompletion } from '../../src/lib/exerciseLibrary';

const today = new Date(2026, 11, 23, 12);
const yesterday = new Date(2026, 11, 22, 12);
const row = { id: 'r', created_by_id: 'owner', exercise_id: 'practice', completed_count: 1, last_completed: yesterday.toISOString() };
const activity = (...rows) => summarizeActivity({ UserExerciseProgress: rows }, today);
afterEach(() => vi.useRealTimers());

describe('private completion history', () => {
  it('keeps the last known date and records a second day without scoring the aggregate twice', () => {
    vi.useFakeTimers().setSystemTime(today);
    const changed = { ...row, ...completionPatch(row, 4), updated_date: today.toISOString() };
    const result = activity(changed, { ...row, updated_date: yesterday.toISOString() }, changed);
    expect(result.userPoints).toMatchObject({ total_points: 30, weekly_points: 30 });
    expect(result.streaks.filter(s => ['overall', 'exercise'].includes(s.streak_type))
      .map(s => s.current_streak)).toEqual([2, 2]);
    expect(result.week.filter(d => d.active)).toHaveLength(2);
    expect(result.exercises[0]).not.toHaveProperty('completion_history');
  });
  it('credits multiple completions on one day but advances the streak only once', async () => {
    vi.useFakeTimers().setSystemTime(today);
    const stored = { ...row, completed_count: 0, last_completed: null };
    const entity = { filter: async () => [{ ...stored }], update: async (id, patch) => Object.assign(stored, patch) };
    await Promise.all([1, 2].map(n => saveLibraryCompletion(entity, 'owner', row.exercise_id, n)));
    expect(stored.total_time_practiced).toBe(3);
    expect(knownCompletions(stored).map(event => event.sequence)).toEqual([1, 2]);
    expect(activity(stored).userPoints.weekly_points).toBe(30);
    expect(activity(stored).streaks[0].current_streak).toBe(1);
  });
  it('ignores invalid and duplicate sequences, future dates and unknown dates in legacy totals', () => {
    const old = { ...row, completed_count: 9 };
    const current = { ...old, completion_history: [
      null, { sequence: 4, completed_at: '2026-02-30T13:00:00Z' }, { sequence: 1, completed_at: 'unknown' }, { sequence: 2, completed_at: '2026-12-27' },
      { sequence: 9, completed_at: row.last_completed }, { sequence: 9, completed_at: today.toISOString() },
      { sequence: 0, completed_at: row.last_completed }, { sequence: 10, completed_at: row.last_completed },
    ] };
    expect(knownCompletions(current)).toHaveLength(2);
    expect(activity(old).userPoints).toMatchObject({ total_points: 135, weekly_points: 15 });
    expect(activity(current).userPoints).toEqual(activity(old).userPoints);
    expect(activity({ ...old, last_completed: undefined }).userPoints.weekly_points).toBe(0);
  });
  it('counts consecutive local days across a Monday without moving Sunday points into the new week', () => {
    const sun = new Date(2026, 11, 20, 23, 59);
    const mon = new Date(2026, 11, 21, 0, 1);
    vi.useFakeTimers().setSystemTime(mon);
    const summary = summarizeActivity({ UserExerciseProgress: [{ ...row,
      ...completionPatch({ ...row, last_completed: sun.toISOString() }) }] }, mon);
    expect(summary.userPoints).toMatchObject({ total_points: 30, weekly_points: 15 });
    expect(summary.streaks[0].current_streak).toBe(2);
  });
});
