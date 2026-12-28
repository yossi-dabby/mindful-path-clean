import { describe, it, expect, vi } from 'vitest';
import { completionPatch, playedMinutes } from '../../src/lib/exerciseProgress';
import { saveLibraryCompletion } from '../../src/lib/exerciseLibrary';
import { practiceTime } from '../../src/components/i18n/practiceLabels';
import { summarizeActivity } from '../../src/lib/activityProgress';
import { practiceMarkState, changePracticeMark } from '../../src/lib/practiceIdentification';

const owner = 'member-id';
const entry = { id: 'legacy', created_by_id: owner, entry_type: 'custom' };

describe('elapsed practice time', () => {
  it.each(['en','he','es','fr','de','it','pt'])('separates unmeasured completions from zero and short recordings in %s', locale => {
    const format = (completed_count, total_time_practiced) =>
      practiceTime({ completed_count, total_time_practiced }, locale, 'min');
    expect(format(0, 0)).toBe('0 min');
    expect(format(1, 0)).toBe(format(1, undefined));
    expect(format(1, 0)).not.toMatch(/min$|\d/);
    expect(format(1, .4)).toBe('<1 min');
    expect(format(3, 4)).toBe('4 min');
  });
  it('uses played ranges and excludes gaps, never the track length', () => {
    expect(playedMinutes({ length: 2, start: i => [0, 113][i], end: i => [23, 150][i] })).toBe(1);
    expect(playedMinutes({ length: 0 })).toBeUndefined();
  });
  it('does not overwrite previously recorded time for a manual completion', async () => {
    const existing = { id: 'a', created_by_id: owner, exercise_id: 'b', total_time_practiced: 6, completed_count: 2 };
    const entity = { filter: vi.fn(async () => [existing]), update: vi.fn() };
    await saveLibraryCompletion(entity, owner, 'b');
    expect(entity.update).toHaveBeenCalledWith('a', { completed_count: 3, last_completed: expect.any(String),
      completion_history: [{ sequence: 3, completed_at: expect.any(String) }] });
    for (const invalid of [0, -1, undefined, NaN, Infinity, {}, true]) {
      expect(completionPatch(existing, invalid)).not.toHaveProperty('total_time_practiced');
    }
    expect(completionPatch(existing, .5)).toMatchObject({ completed_count: 3, total_time_practiced: 6.5 });
  });
});

describe('journal practice history', () => {
  it('only updates identification metadata on explicit mark and undo, preserving points and idempotency', async () => {
    const row = { ...entry, situation: 'sample', created_date: new Date().toISOString() };
    const entity = { filter: vi.fn(async () => [row]), update: vi.fn(async (_, data) => Object.assign(row, data)) };
    const summary = () => summarizeActivity({ ThoughtJournal: [row] });
    const before = summary();
    expect(before.totals.practices).toBe(0);
    await changePracticeMark(entity, row.id, owner, true);
    await changePracticeMark(entity, row.id, owner, true);
    expect(entity.update).toHaveBeenCalledTimes(1);
    expect(entity.update).toHaveBeenCalledWith(row.id, { template_id: expect.any(String) });
    expect(entity.filter.mock.calls[0][4]).not.toContain('situation');
    expect(summary().totals).toMatchObject({ journal: 1, practices: 1 });
    expect(summary().userPoints).toEqual(before.userPoints);
    await changePracticeMark(entity, row.id, owner, false);
    expect(entity.update).toHaveBeenLastCalledWith(row.id, { template_id: null });
    expect(summary()).toEqual(before);
  });
  it.each([{ created_by_id: 'other' }, { entry_type: 'gratitude' }, { template_id: 'template' },
    { template_name: 'custom template' }, { template_id: 'mindful-path-self-practice' }])('protects other records and changed templates %o', async changes => {
    const row = { ...entry, ...changes };
    const entity = { filter: vi.fn(async () => [row]), update: vi.fn() };
    expect(practiceMarkState(row, owner)).toBeNull();
    await expect(changePracticeMark(entity, row.id, owner, true)).rejects.toThrow();
    expect(entity.update).not.toHaveBeenCalled();
  });
});
