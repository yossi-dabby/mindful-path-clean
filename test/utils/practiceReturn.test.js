// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activePractice, dayOffset, exclusivePractice, hasPracticeConflict, isFirstPractice,
  patchPractice, readPractice, recordReturn, practiceMilestone, practiceOptOut, showGentleCopy,
} from '../../src/lib/practiceReturn.js';
import { PRACTICE_ID, PRACTICE_TEST_ID, sendPracticeTest, saveDevice, releasePractice } from '../../src/lib/practiceDevice.js';
import { practiceText } from '../../src/lib/practiceCopy.js';
import { getGoalReminderCopy } from '../../src/lib/goalReminderForm.js';

const user = { id: 'u', email: 'test@example.com' };
const owns = id => id === user.id;
const entity = rows => ({ filter: vi.fn().mockResolvedValue(rows) });
const row = { id: 'e', created_by_id: 'u', completed_count: 1 };
const entities = (progress = [row], paths = [], journeys = []) => ({
  UserExerciseProgress: entity(progress), StarterPath: entity(paths), UserJourneyProgress: entity(journeys),
});

function phone(permission = 'granted') {
  const pending = new Map([[100, { id: 100 }]]);
  return {
    pending, checkPermissions: vi.fn(async () => ({ display: 'prompt' })),
    requestPermissions: vi.fn(async () => ({ display: permission })),
    getPending: vi.fn(async () => ({ notifications: [...pending.values()] })),
    schedule: vi.fn(async ({ notifications }) => notifications.forEach(n => pending.set(n.id, n))),
    cancel: vi.fn(async ({ notifications }) => notifications.forEach(n => pending.delete(n.id))),
  };
}
beforeEach(() => localStorage.clear());

describe('eligibility', () => {
  it('checks persisted owner history, ignores favorites and respects older members', async () => {
    expect(await isFirstPractice(entities([row, { ...row, id: 'x', completed_count: 0 }]), user, 'exercise')).toBe(true);
    expect(await isFirstPractice(entities([]), user, 'exercise')).toBe(false);
    expect(await isFirstPractice(entities([{ ...row, completed_count: 2 }]), user, 'exercise')).toBe(false);
    expect(await isFirstPractice(entities([{ ...row, created_by_id: 'other' }]), user, 'exercise')).toBe(false);
    expect(await isFirstPractice(entities([row], [], [{ ...row, current_step: 1 }]), user, 'exercise')).toBe(false);
  });
  it('accepts a confirmed first starter day only once across entry points', async () => {
    const path = { id: 's', created_by: user.email, current_day: 2, last_completed_date: '2026-10-15' };
    expect(await isFirstPractice(entities([], [path]), user, 'starter')).toBe(true);
    expect(await isFirstPractice(entities([row], [path]), user, 'exercise')).toBe(false);
    expect(await isFirstPractice(entities([row], [path]), user, 'starter')).toBe(false);
    expect(await isFirstPractice(entities([], [{ ...path, created_by: 'other' }]), user, 'starter')).toBe(false);
  });
  it.each(Object.keys(practiceText))('recognizes the %s preset without touching inactive, unrelated or foreign data', async lang => {
    expect(Object.keys(practiceText[lang])).toEqual(Object.keys(practiceText.en));
    const reminder = { ...row, reminder_type: 'custom', frequency: 'daily', custom_message: getGoalReminderCopy(lang).dailyLabel, active: true };
    const check = (data, journal = [], channel = 'home') => hasPracticeConflict({
      auth: { me: async () => user }, entities: { GoalReminder: entity(data), JournalReminder: entity(journal) },
    }, user.id, channel);
    expect(await check([], [{ ...row, active: true, frequency: 'daily', title: reminder.custom_message }])).toBe(true);
    expect(await check([], [{ ...row, active: false, frequency: 'daily', title: reminder.custom_message }])).toBe(false);
    expect(await check([reminder])).toBe(true);
    expect(await check([{ ...reminder, notification_method: 'both' }])).toBe(true);
    expect(await check([{ ...reminder, notification_method: 'email' }])).toBe(false);
    expect(await check([reminder], [{ ...row, active: true, frequency: 'daily', title: reminder.custom_message }], 'phone')).toBe(false);
    expect(await check([{ ...reminder, active: false }, { ...reminder, created_by_id: 'b' }, { ...reminder, custom_message: 'other' }])).toBe(false);
    await expect(check(null)).rejects.toThrow();
  });
  it.each([[false, false], [true, false], [false, true], [true, true]])(
    'treats in-app %s and email %s as preferences, not local schedules', async (inApp, email) => {
      const preferences = {
        notifications: { dailyReminders: true, exerciseReminders: inApp },
        emailNotifications: { dailyReminders: true, exerciseReminders: email },
        reminderTime: '09:05',
      };
      const snapshot = structuredClone(preferences);
      const api = {
        auth: { me: async () => ({ ...user, preferences }) },
        entities: { GoalReminder: entity([]), JournalReminder: entity([]) },
      };
      expect(await hasPracticeConflict(api, user.id, 'phone')).toBe(false);
      expect(api.entities.GoalReminder.filter).not.toHaveBeenCalled();
      expect(api.entities.JournalReminder.filter).not.toHaveBeenCalled();
      expect(await hasPracticeConflict(api, user.id, 'home')).toBe(false);
      expect(api.entities.GoalReminder.filter).toHaveBeenCalledOnce();
      expect(preferences).toEqual(snapshot);
    });
  it.each(['phone', 'home'])('checks current identity again for %s', async channel => {
    await expect(hasPracticeConflict({ auth: { me: async () => user } }, 'b', channel)).rejects.toThrow();
  });
});

describe('device scheduling', () => {
  it('can test a phone before opting in, without creating a practice state', async () => {
    const p = phone();
    p.checkPermissions.mockResolvedValue({ display: 'granted' });
    p.schedule.mockResolvedValueOnce({ notifications: [{ id: PRACTICE_TEST_ID }] });
    expect(await sendPracticeTest('u', practiceText.he.testBody, owns, p)).toBe('tested');
    expect(p.requestPermissions).not.toHaveBeenCalled();
    expect(p.schedule).toHaveBeenCalledOnce();
    expect(localStorage.length).toBe(0);
    expect([...p.pending.keys()]).toEqual([100]);
  });
  it('posts one immediate preview without changing existing alarms, storage or ownership', async () => {
    const p = phone();
    await saveDevice('u', '16:09', 'Generic', owns, p);
    const before = JSON.stringify(localStorage);
    const alarms = [...p.pending];
    p.schedule.mockResolvedValueOnce({ notifications: [{ id: PRACTICE_TEST_ID }] });
    expect(await sendPracticeTest('u', 'Test', owns, p)).toBe('tested');
    expect(PRACTICE_TEST_ID).not.toBe(PRACTICE_ID);
    expect(p.schedule).toHaveBeenLastCalledWith({ notifications: [{
      id: PRACTICE_TEST_ID, title: 'Mindful Path', body: 'Test', foreground: true, isExactNotification: false,
    }] });
    expect(p.cancel).not.toHaveBeenCalled();
    expect([...p.pending]).toEqual(alarms);
    expect(JSON.stringify(localStorage)).toBe(before);
  });
  it('never schedules a preview after denial or an account switch and reports missing confirmation', async () => {
    const p = phone('denied');
    expect(await sendPracticeTest('u', 'Test', owns, p)).toBe('denied');
    expect(p.schedule).not.toHaveBeenCalled();
    const q = phone();
    await expect(sendPracticeTest('u', 'Test', vi.fn().mockReturnValueOnce(true), q)).rejects.toThrow();
    expect(q.schedule).not.toHaveBeenCalled();
    q.schedule.mockResolvedValueOnce({ notifications: [{ id: PRACTICE_ID }] });
    await expect(sendPracticeTest('u', 'Test', owns, q)).rejects.toThrow();
    expect(localStorage.length).toBe(0);
  });
  it('uses a single local calendar ID for create, edit, and targeted cancellation', async () => {
    const p = phone();
    await saveDevice('u', '09:00', 'Generic', owns, p);
    await saveDevice('u', '00:05', 'Generic', owns, p);
    expect(p.pending.size).toBe(2);
    expect(p.pending.get(PRACTICE_ID)).toEqual({
      id: PRACTICE_ID, body: 'Generic', title: 'Mindful Path', isExactNotification: false,
      schedule: { on: { hour: 0, minute: 5, second: 0 }, repeats: true },
    });
    await saveDevice('u', null, '', owns, p);
    expect([...p.pending.keys()]).toEqual([100]);
    expect(activePractice('u')).toBe(false);
    expect(p.requestPermissions).toHaveBeenCalledTimes(2);
  });
  it('does not enable on permission denial, invalid time or a switch during consent', async () => {
    const p = phone('denied');
    expect(await saveDevice('u', '09:00', '', owns, p)).toBe('denied');
    await expect(saveDevice('u', '24:00', '', owns, p)).rejects.toThrow();
    const other = phone();
    await expect(saveDevice('u', '09:00', '', vi.fn().mockReturnValueOnce(true), other)).rejects.toThrow();
    expect(other.schedule).not.toHaveBeenCalled();
    expect(p.schedule).not.toHaveBeenCalled();
    expect(activePractice('u')).toBe(false);
  });
  it('restores the previous schedule when rescheduling fails', async () => {
    const p = phone();
    await saveDevice('u', '09:00', 'Generic', owns, p);
    p.schedule.mockRejectedValueOnce(new Error('unavailable'));
    await expect(saveDevice('u', '19:10', 'Generic', owns, p)).rejects.toThrow();
    expect(p.pending.get(PRACTICE_ID).schedule.on.hour).toBe(9);
    expect(readPractice('u').time).toBe('09:00');
  });
  it('serializes simultaneous saves, preserves preferences and separates owners', async () => {
    patchPractice('u', { offered: true });
    patchPractice('b', { decision: 'declined' });
    const save = vi.fn(async () => saveDevice('u', '09:00', '', owns, null));
    await Promise.all([1, 2].map(() => exclusivePractice(() => !activePractice('u') && save())));
    expect(save).toHaveBeenCalledOnce();
    await releasePractice('b');
    expect(readPractice('u')).toMatchObject({ time: null, offered: true });
    expect(readPractice('b')).toEqual({ decision: 'declined' });
  });
});

it('counts D2/D7 once per exposed account, using calendar days across DST', () => {
  const emit = vi.fn();
  patchPractice('u', { first: '2026-10-24', offered: true, decision: 'accepted' });
  expect(dayOffset('2026-10-24', '2026-10-25')).toBe(1);
  for (const day of [24,25,25,26,29,30,30,31]) recordReturn('u', emit, '2026-10-' + day);
  recordReturn('b', emit, '2026-10-25');
  expect(emit.mock.calls).toEqual([['return_d2', 'accepted'], ['return_d7', 'accepted']]);
});

it.each([false, true])('separates real completion from foreground for offered=%s', offered => {
  const emit = vi.fn();
  patchPractice('u', { first: '2026-10-24', offered });
  for (const day of [24,24,25,25,26,29,30,30,31]) {
    practiceMilestone('u', emit, '2026-10-' + day, {enroll: day === 24});
  }
  expect(emit.mock.calls).toEqual([
    ['completed_d1','standard'],['completed_d2','standard'],['completed_d7','standard']
  ]);
  expect(readPractice('u').returnArm).toBeUndefined();
  expect(readPractice('u').offered).toBe(offered);
  expect(readPractice('u').d7).toBeUndefined();
});
it('excludes old cohorts and incomplete or future sessions', () => {
  const emit = vi.fn();
  patchPractice('u', { first:'2026-12-31', offered:true });
  for (const date of ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-06']) {
    practiceMilestone('u', emit, date);
    practiceMilestone('other', emit, date, {enroll: true});
  }
  practiceOptOut('u', emit, '2027-01-01');
  expect(emit).not.toHaveBeenCalled();
});
it.each([[0.15,'a'],[0.85,'b']])('assigns a stable optional arm and counts disabling once %#', (random,arm) => {
  const emit = vi.fn();
  patchPractice('u', { first:'2026-12-31' });
  const rng = vi.spyOn(Math,'random').mockReturnValue(random);
  try {
    practiceMilestone('u', emit, '2026-12-31', {enroll: true, trial:true});
    rng.mockReturnValue(1-random);
    practiceMilestone('u', emit, '2026-12-31', {enroll: true, trial:true});
  } finally { rng.mockRestore(); }
  const state = readPractice('u');
  expect(state.returnArm).toBe(arm);
  expect(showGentleCopy(state,'2027-01-01',true)).toBe(arm === 'b');
  expect(showGentleCopy(state,'2027-01-01',false)).toBe(false);
  expect(showGentleCopy(state,'2027-01-07',true)).toBe(false);
  practiceOptOut('u', emit, '2027-01-01');
  practiceOptOut('u', emit, '2027-01-02');
  expect(emit.mock.calls).toEqual([['completed_d1','variant_'+arm],['disabled_week_one','variant_'+arm]]);
});
