import { describe, expect, it } from 'vitest';
import { dailyReminderConflict, getGoalReminderCopy, hasActiveDailyDuplicate } from '../../src/lib/goalReminderForm.js';

const daily = {
  goal_id: 'goal-a', active: true, reminder_type: 'custom', frequency: 'daily',
  custom_message: 'Daily practice', notification_method: 'in_app',
  time_zone: 'Asia/Jerusalem', next_send_date: '2030-01-15T09:15:00.000Z',
};
const saved = { ...daily, id: 'saved' };

describe('daily reminder reactivation', () => {
  const off = { ...saved, active: false };
  it('offers the exact paused row across dates and DST, without modifying it', () => {
    const draft = { ...daily, custom_message: ' Daily practice ', next_send_date: '2030-07-15T08:15:00Z' };
    expect(dailyReminderConflict([Object.freeze(off)], draft)).toEqual({ kind: 'paused', id: off.id });
    expect(dailyReminderConflict([off], { ...draft, goal_id: 'different' })).toBeNull();
    expect(dailyReminderConflict([off], { ...draft, notification_method: 'both' })).toBeNull();
    expect(dailyReminderConflict([off], { ...draft, time_zone: 'UTC' })).toBeNull();
    expect(dailyReminderConflict([off], { ...draft, custom_message: 'Different' })).toBeNull();
    expect(dailyReminderConflict([off], { ...draft, frequency: 'once' })).toBeNull();
    expect(dailyReminderConflict([off], { ...draft, next_send_date: '2030-07-15T08:16:00Z' })).toBeNull();
  });
  it('prioritizes an active match and never picks between two paused rows', () => {
    const second = { ...off, id: 'second' };
    expect(dailyReminderConflict([off, second], daily)).toEqual({ kind: 'multiple' });
    expect(dailyReminderConflict([off, second], second)).toBeNull();
    expect(dailyReminderConflict([off, second, { ...daily, id: 'third' }], daily)).toEqual({ kind: 'active' });
  });
  it('includes localized prompts and actions in all supported languages', () => {
    const copies = ['en', 'he-IL', 'es', 'fr', 'it', 'pt', 'de'].map(getGoalReminderCopy);
    expect(new Set(copies.map(c => c.reactivatePrompt)).size).toBe(7);
    for (const copy of copies) {
      expect(copy.reactivate).toBeTruthy();
      expect(copy.multiplePaused).toBeTruthy();
    }
  });
});

describe('duplicate active daily goal reminders', () => {
  it('recognizes the same daily time across dates and UTC offsets', () => {
    const summer = { ...daily, next_send_date: '2030-07-15T08:15:00Z', custom_message: ' Daily practice ' };
    expect(hasActiveDailyDuplicate([saved], summer)).toBe(true);
    expect(hasActiveDailyDuplicate([saved], { ...summer, next_send_date: '2030-07-15T09:15:00Z' })).toBe(false);
  });
  it('treats a missing legacy zone as UTC', () => {
    expect(hasActiveDailyDuplicate([{ ...saved, time_zone: undefined }], { ...daily, time_zone: 'UTC' })).toBe(true);
  });
  it('does not match the same row, but checks another row on reactivation', () => {
    expect(hasActiveDailyDuplicate([saved], saved)).toBe(false);
    expect(hasActiveDailyDuplicate([saved], { ...saved, id: 'paused', active: false })).toBe(true);
  });
  it.each([
    { active: false }, { goal_id: 'goal-b' }, { frequency: 'once' }, { reminder_type: 'goal_deadline' },
    { notification_method: 'email' }, { custom_message: 'Read' }, { time_zone: 'UTC' },
    { next_send_date: '2030-01-15T09:16:00Z' }, { next_send_date: 'invalid' },
  ])('allows a separate schedule or ignores an inactive or invalid row %j', change => {
    expect(hasActiveDailyDuplicate([{ ...saved, ...change }], daily)).toBe(false);
  });
  it('ignores other reminder types and frequencies', () => {
    expect(hasActiveDailyDuplicate([saved], { ...daily, frequency: 'weekly' })).toBe(false);
    expect(hasActiveDailyDuplicate([saved], { ...daily, reminder_type: 'goal_deadline' })).toBe(false);
  });
});
