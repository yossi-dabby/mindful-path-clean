import { describe, it, expect, vi } from 'vitest';
import { summarizeActivity } from '../../src/lib/activityProgress';
import { readMemberRows, activityFields } from '../../src/lib/memberActivity';
import { goalPatch, normalizeGoal, activeOnly, goalTimeline } from '../../src/lib/goalProgress';
import { saveBreathingSession } from '../../src/lib/exerciseProgress';

const now = new Date(2026, 11, 22, 12);
const today = '2026-12-22';
const yesterday = '2026-12-21';

describe('shared member progress', () => {
  it('reads legacy goals without writing, persists coherent status and reopens', () => {
    const stored = { id: 'one', data: { status: 'active', progress: '100' } };
    expect(activeOnly([stored, { status: 'paused' }, { id: 'two', progress: 46 }])).toEqual([
      { id: 'two', progress: 46, status: 'active', milestones: [] },
    ]);
    expect(stored.data.status).toBe('active');
    expect(normalizeGoal({ status: 'completed', progress: 0 }).progress).toBe(100);
    const steps = [{ completed: 'true' }, { completed: 'false' }];
    expect(normalizeGoal({ milestones: steps }).progress).toBe(50);
    expect(goalPatch({ status: 'completed' }, { milestones: steps })).toMatchObject({ progress: 50, status: 'active' });
    expect(goalPatch(null, { progress: 150 })).toEqual({ progress: 100, status: 'completed' });
    expect(goalPatch({ status: 'paused' }, { progress: 28 })).toMatchObject({ status: 'paused' });
    expect(goalPatch({ status: 'active' }, { milestones: [{ completed: true }] })).toMatchObject({ progress: 100, status: 'completed' });
  });

  it('counts practices inside journal points and scores a completed zero-result round, never a partial quiz', () => {
    const data = {
      Goal: [{ progress: 100, status: 'active' }, { status: 'paused' }],
      ThoughtJournal: [{ created_date: today, template_id: 'mindful-path-self-practice' }, { created_date: today }],
      MindGameActivity: [
        { completed: true, game_id: 'thought_quiz', attempts: 5, success_rate: 0, created_date: today },
        { completed: true, game_id: 'thought_quiz', attempts: 4, success_rate: 100 },
        { completed: false, game_id: 'quick_win', duration_seconds: 80 },
        { completed: true, game_id: 'quick_win', created_date: today },
      ],
      MoodEntry: [{ date: yesterday }],
      UserExerciseProgress: [
        { exercise_id: 'breathing-box', completed_count: 1, updated_date: yesterday },
        { exercise_id: 'breathing-box', completed_count: 3, updated_date: today, last_completed: today },
      ],
    };
    const summary = summarizeActivity(data, now);
    expect(summary.totals).toEqual({ goal: 1, games: 2, practices: 1, journal: 2, mood: 1, exercise: 3 });
    expect(summary.userPoints).toEqual({ total_points: 175, weekly_points: 95, level: 2 });
    expect(summary.week.filter(day => day.active).map(day => day.day)).toEqual([yesterday, today]);
    expect(summary.badges.filter(b => b.earned).map(b => b.key)).toEqual(['first_checkin', 'journal_starter', 'exercise_explorer', 'goal_getter']);
  });

  it('counts distinct consecutive local days across categories and excludes future or malformed dates', () => {
    const dates = [today, yesterday, yesterday, '2026-12-16', '2026-12-23', '2026-02-30', 'n/a'];
    const result = summarizeActivity({
      MoodEntry: dates.map(date => ({ date })),
      ThoughtJournal: [{ created_date: new Date(2026, 11, 20, 23, 55).toISOString() }],
      UserStreak: [{ streak_type: 'overall', current_streak: 0, longest_streak: 9 }],
    }, now);
    expect(result.streaks[0]).toMatchObject({ current_streak: 3, longest_streak: 9 });
    expect(result.streaks[1].current_streak).toBe(2);
    expect(result.streaks[2].current_streak).toBe(0);
    expect(result.week.filter(day => day.active)).toHaveLength(2);
    expect(summarizeActivity({ MoodEntry: [{ date: yesterday }] }, now).streaks[0].current_streak).toBe(1);
    expect(summarizeActivity({}, now).streaks[0].current_streak).toBe(0);
  });

  it('keeps stored awards without adding the same totals or badges again', () => {
    const result = summarizeActivity({
      UserPoints: [{ total_points: 250 }], MoodEntry: [{ date: today }],
      Badge: [{ earned_date: yesterday, name: 'First Check-in' }, { name: 'Goal Getter', earned_date: yesterday }],
    }, now);
    expect(result.userPoints).toMatchObject({ total_points: 250, level: 3 });
    expect(result.badges.filter(b => b.earned)).toHaveLength(2);
    expect(result.badges).toHaveLength(8);
  });

  it('reads every metadata page for one owner, deduplicates IDs and drops private text', async () => {
    const ownerId = 'member-id';
    const rows = Array.from({ length: 200 }, (_, index) => ({ id: String(index), created_by_id: ownerId, situation: 'private' }));
    const filter = vi.fn().mockResolvedValueOnce(rows).mockResolvedValueOnce([
      rows[0], { id: 'next', created_by_id: ownerId }, { id: 'other', created_by_id: 'other-id' },
    ]);
    const data = await readMemberRows({ filter }, ownerId, activityFields.ThoughtJournal);
    expect(data).toHaveLength(201);
    expect(data.at(-1).id).toBe('next');
    expect(data[0]).not.toHaveProperty('situation');
    expect(filter).toHaveBeenLastCalledWith({ created_by_id: ownerId }, '-created_date', 200, 200,
      ['id', 'created_by_id', 'created_date', 'template_id']);
    await expect(readMemberRows({ filter }, '', [])).rejects.toThrow();
    expect(filter).toHaveBeenCalledTimes(2);
    await expect(readMemberRows({ filter: vi.fn().mockResolvedValue(rows) }, ownerId, [])).rejects.toThrow('Incomplete');
    await expect(readMemberRows({ filter: vi.fn().mockRejectedValue(new Error('offline')) }, ownerId, [])).rejects.toThrow('offline');
  });

  it('adds minutes to the existing private breathing progress and does not retry an uncertain write', async () => {
    const entity = { filter: vi.fn().mockResolvedValue([{ id: 'row', completed_count: 1, total_time_practiced: 3 }]),
      update: vi.fn().mockRejectedValue(new Error('offline')), create: vi.fn() };
    await expect(saveBreathingSession(entity, { exerciseId: 'breathing-box', minutes: 4 })).rejects.toThrow('offline');
    expect(entity.update).toHaveBeenCalledWith('row', { completed_count: 2, total_time_practiced: 7, last_completed: expect.any(String),
      completion_history: [{ sequence: 2, completed_at: expect.any(String) }] });
    expect(entity.update).toHaveBeenCalledTimes(1);
    expect(entity.create).not.toHaveBeenCalled();
  });
});

it('never invents a trend from a manual percentage or a step without a date', () => {
  expect(goalTimeline(normalizeGoal({ progress: 45 }), now)).toEqual([]);
  expect(goalTimeline(normalizeGoal({ milestones: [{ completed: true }] }), now)).toEqual([]);
  const goal = normalizeGoal({ milestones: [
    { completed: true, completed_date: today + 'T10:00:00' },
    { completed: true, completed_date: yesterday + 'T12:00:00' },
  ] });
  expect(goalTimeline(goal, now).map(point => point.progress)).toEqual([50, 100]);
  expect(goalTimeline({ ...goal, progress: 12 }, now)).toEqual([]);
});

it('pages the full 30-day mood window without loading notes or crossing accounts', async () => {
  const { readMoodWindow } = await import('../../src/lib/memberActivity.js');
  const rows = Array.from({length:201}, (_,i) => ({
    id:String(i), created_by_id:'owner', date:'2026-12-30', mood:'good', notes:'private',
  }));
  rows.push({id:'other',created_by_id:'other',date:'2026-12-30',mood:'low'});
  const filter = vi.fn(async (q, sort, limit, skip) => rows.slice(skip, skip + limit));
  const result = await readMoodWindow({filter}, 'owner','2027-01-05');
  expect(result).toHaveLength(201);
  expect(filter.mock.calls[1].slice(0,4)).toEqual([
    {created_by_id:'owner', date:{$gte:'2026-12-07',$lte:'2027-01-05'}},'-created_date',200,200,
  ]);
  expect(filter.mock.calls[0][4]).not.toContain('notes');
  expect(result[0]).not.toHaveProperty('notes');
});
