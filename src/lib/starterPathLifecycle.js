import { localCalendarDate } from './localCalendarDate.js';
import { withTimeout } from './promiseTimeout.js';

const concerns = new Set(['anxiety', 'stress', 'mood', 'self_esteem', 'sleep', 'relationships']);
const pending = new Map();
const uncertain = new Set();

export function normalizeStarterPreferences(value) {
  const selectedConcerns = Array.isArray(value?.concerns)
    ? [...new Set(value.concerns.filter(item => concerns.has(item)))].slice(0, 3)
    : [];
  const selectedGoals = Array.isArray(value?.goals)
    ? [...new Set(value.goals.filter(item => typeof item === 'string' && item.trim() && item.length <= 200).map(item => item.trim()))].slice(0, 8)
    : [];
  return { concerns: selectedConcerns, goals: selectedGoals };
}

export async function readStarterPath(entity, email) {
  if (!email) throw new Error('AUTH_REQUIRED');
  const rows = await withTimeout(entity.filter({ created_by: email }, '-created_date', 2), 12_000);
  if (!Array.isArray(rows) || rows.some(row => !row?.id || (row.created_by && row.created_by !== email))) throw new Error('STARTER_PATH_UNAVAILABLE');
  return rows[0] || null;
}

export function starterPathNeedsSetup(path) {
  return !path || path.current_day === 0;
}

export function starterPathDay(path) {
  const day = path?.current_day;
  if (!Number.isInteger(day) || day < 1 || day > 7) return null;
  // A newly initialized path with an empty answer map has no completed days.
  // Preserve older records that predate the map or carry a saved completion.
  if (!path.completed && !path.last_completed_date && path.day_exercises &&
      !Object.keys(path.day_exercises).some(key => /^[1-7]$/.test(key) && String(path.day_exercises[key] ?? '').trim())) return 1;
  return day;
}

export function starterPathProgress(path, today = localCalendarDate()) {
  const next = starterPathDay(path);
  if (!next) return { day: null, completedDays: 0, finishedToday: false };
  // The saved counter points to the next activity as soon as a response is
  // saved. Until the next local day, keep the completed activity on screen.
  const finishedToday = !path.completed && next > 1 && path.last_completed_date === today;
  return {
    day: finishedToday ? next - 1 : next,
    completedDays: path.completed ? 7 : next - 1,
    finishedToday,
  };
}

export function startStarterPath(entity, { id: ownerId, email }, value, isCurrent = () => true) {
  if (!ownerId || !email) return Promise.reject(new Error('AUTH_REQUIRED'));
  if (pending.has(ownerId)) return pending.get(ownerId);
  const skip = value?.skipPersonalization === true;
  const personalization = normalizeStarterPreferences(skip ? null : value);
  if (!skip && (!personalization.concerns.length || !personalization.goals.length)) {
    return Promise.reject(new Error('STARTER_PREFERENCES_REQUIRED'));
  }
  const job = (async () => {
    if (!isCurrent()) throw new Error('AUTH_REQUIRED');
    const current = await readStarterPath(entity, email);
    if (!isCurrent()) throw new Error('AUTH_REQUIRED');
    // An earlier submission may have committed before its response was lost.
    // Reuse an existing path rather than creating another or resetting it.
    if (current && !starterPathNeedsSetup(current)) {
      uncertain.delete(ownerId);
      return current;
    }
    if (!current && uncertain.has(ownerId)) throw new Error('STARTER_PATH_SAVE_UNCONFIRMED');
    const payload = { current_day: 1, started_date: localCalendarDate(), completed: false, day_exercises: {}, personalization };
    if (!current) uncertain.add(ownerId);
    try {
      const result = await withTimeout(current ? entity.update(current.id, payload) : entity.create(payload), 15_000);
      if (!result?.id || result.current_day !== 1) throw new Error('STARTER_PATH_SAVE_UNCONFIRMED');
      uncertain.delete(ownerId);
      return result;
    } catch (error) {
      const status = Number(error?.response?.status ?? error?.status);
      if ([400, 401, 403, 404, 422].includes(status)) uncertain.delete(ownerId);
      throw error;
    }
  })();
  pending.set(ownerId, job);
  job.finally(() => { if (pending.get(ownerId) === job) pending.delete(ownerId); }).catch(() => {});
  return job;
}

export function validateStarterExercise(value) {
  if (!value || typeof value !== 'object' ||
      ['introduction', 'main_prompt', 'guidance'].some(key => typeof value[key] !== 'string' || !value[key].trim())) {
    throw new Error('STARTER_EXERCISE_UNAVAILABLE');
  }
  return value;
}
