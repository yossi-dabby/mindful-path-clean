import { isDailyPractice, isJournalPractice } from './goalReminderForm.js';
import { readMemberRows } from './memberActivity.js';
import { localCalendarDate } from './localCalendarDate.js';
import { validTime } from './memberOptions.js';

export const practiceKey = id => 'mp:practice-return:v1:' + id;
export const changed = 'mindfulpath:practice-changed';

export function readPractice(id) {
  try {
    const state = id && JSON.parse(localStorage.getItem(practiceKey(id)));
    if (!state || typeof state !== 'object' || Array.isArray(state)) return {};
    if (!Array.isArray(state.starterDays)) delete state.starterDays;
    return state;
  }
  catch { return {}; }
}

export function patchPractice(id, patch) {
  if (!id) throw new Error('Missing owner');
  const next = { ...readPractice(id), ...patch };
  localStorage.setItem(practiceKey(id), JSON.stringify(next));
  window.dispatchEvent(new Event(changed));
  return next;
}

export function activePractice(id) {
  return validTime(readPractice(id).time);
}

let tail = Promise.resolve();
export function exclusivePractice(work) {
  // Share one lock across tabs where supported, and serialize double taps on WebViews.
  const run = () => globalThis.navigator?.locks?.request
    ? navigator.locks.request('mp-practice-return', work) : work();
  const next = tail.then(run, run);
  tail = next.catch(() => {});
  return next;
}

// Preferences allow a channel to receive messages. They do not create alarms.
// Only an actual in-app schedule can conflict with a browser Home reminder.
export async function hasPracticeConflict(api, id, channel) {
  const user = await api.auth.me();
  if (!id || user?.id !== id) throw new Error('Account changed');
  if (channel === 'phone') return false;
  if (channel !== 'home') throw new Error('Unknown reminder channel');
  const [goals, journals] = await Promise.all([
    readMemberRows(api.entities.GoalReminder, id, ['active', 'frequency', 'reminder_type', 'custom_message', 'notification_method']),
    readMemberRows(api.entities.JournalReminder, id, ['active', 'frequency', 'title']),
  ]);
  return goals.some(row => row.active === true && isDailyPractice(row)) ||
    journals.some(row => row.active === true && isJournalPractice(row));
}

// Verify the persisted count across both entry points. Avoid loading responses or notes.
export async function isFirstPractice(entities, user, source) {
  if (!user?.id || !user.email) return false;
  const [exercises, paths, journeys] = await Promise.all([
    readMemberRows(entities.UserExerciseProgress, user.id, ['completed_count', 'last_completed']),
    entities.StarterPath.filter({ created_by: user.email }, '-created_date', 2, 0,
      ['id', 'created_by', 'current_day', 'last_completed_date', 'completed']),
    readMemberRows(entities.UserJourneyProgress, user.id, ['current_step', 'status']),
  ]);
  if (!Array.isArray(paths) || paths.length > 1 || paths.some(row => !row?.id || row.created_by !== user.email)) return false;
  if (journeys.some(row => row.status === 'completed' || Number(row.current_step) > 0)) return false;
  const count = exercises.reduce((n, row) => n + Number(row.completed_count ?? 0), 0);
  if (exercises.some(row => row.last_completed && !row.completed_count)) return false;
  const path = paths[0];
  if (path?.completed || path?.current_day > 2) return false;
  if (source === 'starter') return count === 0 && path?.current_day === 2 && !!path.last_completed_date;
  return source === 'exercise' && count === 1 && !path?.last_completed_date && !(path?.current_day > 1);
}

export function dayOffset(start, today = localCalendarDate()) {
  // Compare calendar labels, not elapsed hours across a DST boundary.
  return (Date.parse(today + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000;
}

export function recordReturn(id, emit, today = localCalendarDate()) {
  const state = readPractice(id);
  const day = dayOffset(state.first, today) + 1;
  const key = 'd' + day;
  if (!state.offered || (day !== 2 && day !== 7) || state[key]) return;
  patchPractice(id, { [key]: true });
  emit('return_' + key, state.decision || 'undecided');
}

// A cohort starts only at a verified first completion. Old reminder
// recipients must never inflate the numerator of the new completion rate.
// Call inside exclusivePractice; no dates, member IDs or content are emitted.
export function practiceMilestone(id, emit, today, { enroll = false, trial = false } = {}) {
  const state = readPractice(id);
  const day = dayOffset(state.first, today) + 1;
  if (![1, 2, 7].includes(day) || (day === 1 && !enroll)) return;
  if (!state.practicedD1 && day !== 1) return;
  const key = 'practicedD' + day;
  if (state[key]) return;
  const change = { [key]: true };
  if (day === 1 && trial) change.returnArm = Math.random() < 0.5 ? 'a' : 'b';
  const next = patchPractice(id, change);
  emit('completed_d' + day, returnGroup(next));
}

function returnGroup(state) {
  return state.returnArm === 'a' || state.returnArm === 'b' ? 'variant_' + state.returnArm : 'standard';
}

export function practiceOptOut(id, emit, today = localCalendarDate()) {
  const state = readPractice(id);
  const elapsed = dayOffset(state.first, today);
  if (!state.practicedD1 || state.stoppedWeekOne || !(elapsed >= 0 && elapsed < 7)) return;
  patchPractice(id, { stoppedWeekOne: true });
  emit('disabled_week_one', returnGroup(state));
}

export function showGentleCopy(state, today, enabled) {
  const elapsed = dayOffset(state.first, today);
  return enabled && state.returnArm === 'b' && elapsed > 0 && elapsed < 7;
}
