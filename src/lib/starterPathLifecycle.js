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

export async function readStarterPath(entity) {
  const rows = await withTimeout(entity.list('-created_date', 2), 12_000);
  if (!Array.isArray(rows) || rows.some(row => !row?.id)) throw new Error('STARTER_PATH_UNAVAILABLE');
  return rows[0] || null;
}

export function starterPathNeedsSetup(path) {
  return !path || path.current_day === 0;
}

export function starterPathDay(path) {
  const day = path?.current_day;
  return Number.isInteger(day) && day >= 1 && day <= 7 ? day : null;
}

export function startStarterPath(entity, ownerId, value, isCurrent = () => true) {
  if (!ownerId) return Promise.reject(new Error('AUTH_REQUIRED'));
  if (pending.has(ownerId)) return pending.get(ownerId);
  const personalization = normalizeStarterPreferences(value);
  if (!personalization.concerns.length || !personalization.goals.length) {
    return Promise.reject(new Error('STARTER_PREFERENCES_REQUIRED'));
  }
  const job = (async () => {
    if (!isCurrent()) throw new Error('AUTH_REQUIRED');
    const current = await readStarterPath(entity);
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
