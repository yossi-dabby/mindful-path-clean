import { serverInstant } from './serverTime.js';

const PROGRESS_FIELDS = new Set([
  'favorite',
  'completed_count',
  'last_completed',
  'total_time_practiced',
]);

function boundedNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

export function latestProgressByExercise(progressRecords) {
  const byExerciseId = new Map();

  for (const record of Array.isArray(progressRecords) ? progressRecords : []) {
    if (!record?.exercise_id) continue;
    const previous = byExerciseId.get(record.exercise_id);
    const previousTime = new Date(previous?.updated_date || previous?.created_date || 0).getTime();
    const nextTime = new Date(record.updated_date || record.created_date || 0).getTime();
    if (!previous || nextTime > previousTime ||
      (nextTime === previousTime && String(record.id || '') > String(previous.id || ''))) {
      byExerciseId.set(record.exercise_id, record);
    }
  }

  return byExerciseId;
}

export function mergeExerciseProgress(exercises, progressRecords) {
  if (!Array.isArray(exercises)) return [];
  const byExerciseId = progressRecords instanceof Map ? progressRecords : latestProgressByExercise(progressRecords);
  return exercises.map((exercise) => {
    const progress = byExerciseId.get(exercise.id);
    return {
      ...exercise,
      favorite: progress?.favorite === true,
      completed_count: boundedNumber(progress?.completed_count),
      last_completed: progress?.last_completed || null,
      total_time_practiced: boundedNumber(progress?.total_time_practiced),
    };
  });
}

export function isExerciseProgressUpdate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const keys = Object.keys(data);
  return keys.length > 0 && keys.every((key) => PROGRESS_FIELDS.has(key));
}

function sanitizeProgressUpdate(data) {
  const sanitized = {};
  if ('favorite' in data) sanitized.favorite = data.favorite === true;
  if ('completed_count' in data) sanitized.completed_count = boundedNumber(data.completed_count);
  if ('last_completed' in data) {
    sanitized.last_completed = typeof data.last_completed === 'string' ? data.last_completed : null;
  }
  if ('total_time_practiced' in data) {
    sanitized.total_time_practiced = boundedNumber(data.total_time_practiced);
  }
  return sanitized;
}

export function installExerciseProgressAdapter(base44) {
  const originalEntities = base44?.entities;
  const exerciseEntity = originalEntities?.Exercise;
  const progressEntity = base44?.entities?.UserExerciseProgress;
  if (!exerciseEntity || !progressEntity || exerciseEntity.__userProgressAdapterInstalled) return;

  const originalList = exerciseEntity.list?.bind(exerciseEntity);
  const originalFilter = exerciseEntity.filter?.bind(exerciseEntity);
  const originalUpdate = exerciseEntity.update?.bind(exerciseEntity);

  const mergeWithCurrentUserProgress = async (exercises) => {
    try {
      const progress = await progressEntity.list('-updated_date', 500);
      return mergeExerciseProgress(exercises, progress);
    } catch (_error) {
      return mergeExerciseProgress(exercises, []);
    }
  };

  if (originalList) {
    Object.defineProperty(exerciseEntity, 'listCatalog', { value: originalList });
    exerciseEntity.list = (...args) => originalList(...args).then(mergeWithCurrentUserProgress);
  }
  if (originalFilter) {
    exerciseEntity.filter = (...args) => originalFilter(...args).then(mergeWithCurrentUserProgress);
  }
  if (originalUpdate) {
    exerciseEntity.update = async (exerciseId, data) => {
      if (!isExerciseProgressUpdate(data)) return originalUpdate(exerciseId, data);

      const existing = await progressEntity.filter({ exercise_id: exerciseId }, '-updated_date', 1);
      const payload = sanitizeProgressUpdate(data);
      if (existing?.[0]) return progressEntity.update(existing[0].id, payload);
      return progressEntity.create({ exercise_id: exerciseId, ...payload });
    };
  }

  // The SDK creates a new handler for every property read. Keep the wrapped
  // Exercise handler stable while delegating every other entity to the SDK.
  base44.entities = new Proxy(originalEntities, {
    get(target, name, receiver) {
      return name === 'Exercise' ? exerciseEntity : Reflect.get(target, name, receiver);
    },
  });

  Object.defineProperty(exerciseEntity, '__userProgressAdapterInstalled', {
    value: true,
    enumerable: false,
  });
}

// A sequence identifies a completion within one private aggregate. Re-reading
// the same snapshot or seeing last_completed again never creates a second event.
export function knownCompletions(row) {
  const count = Math.floor(boundedNumber(row?.completed_count));
  const dates = new Map();
  function add(sequence, value) {
    if (!Number.isSafeInteger(sequence) || sequence < 1 || sequence > count || dates.has(sequence)) return;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:[T ]|$)/.test(value)) return;
    const day = value.slice(0, 10);
    const date = new Date(day + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return;
    const instant = serverInstant(value);
    if (!Number.isFinite(instant.getTime())) return;
    dates.set(sequence, instant.toISOString());
  }
  if (Array.isArray(row?.completion_history)) {
    for (const entry of row.completion_history) add(entry?.sequence, entry?.completed_at);
  }
  // Old clients wrote only the last date. Do not infer any earlier dates.
  add(count, row?.last_completed);
  return Array.from(dates, ([sequence, completed_at]) => ({ sequence, completed_at }));
}

// Serialize writes to a specific exercise from this page. Re-read the private
// row inside the queue, and never retry a write with an unknown outcome.
const pending = new Map();
export function queueProgressWrite(id, action) {
  const next = (pending.get(id) || Promise.resolve()).then(action, action);
  pending.set(id, next);
  function release() {
    if (pending.get(id) === next) pending.delete(id);
  }
  next.then(release, release);
  return next;
}

// A selected duration is only a target. Only a finished timer or the
// played ranges of a recording can supply elapsed minutes.
export function completionPatch(latest, minutes) {
  const measured = typeof minutes === 'number' && Number.isFinite(minutes) && minutes > 0;
  const sequence = Math.floor(boundedNumber(latest?.completed_count)) + 1;
  const completed_at = new Date().toISOString();
  return {
    completed_count: sequence,
    completion_history: [...knownCompletions(latest), { sequence, completed_at }],
    ...(measured ? { total_time_practiced: boundedNumber(latest?.total_time_practiced) + minutes } : {}),
    last_completed: completed_at,
  };
}

export function playedMinutes(played) {
  let seconds = 0;
  for (let i = 0; i < played?.length; i++) {
    const span = played.end(i) - played.start(i);
    if (Number.isFinite(span) && span > 0) seconds += span;
  }
  return seconds > 0 ? seconds / 60 : undefined;
}

// The breathing timer has no shared Exercise row. Keep the same private
// aggregate as catalog exercises and never modify the catalog itself.
export async function saveBreathingSession(entity, { exerciseId, minutes }) {
  return queueProgressWrite(exerciseId, async () => {
    const [latest] = await entity.filter({ exercise_id: exerciseId }, '-updated_date', 1);
    const patch = completionPatch(latest, minutes);
    return latest ? entity.update(latest.id, patch) : entity.create({ exercise_id: exerciseId, ...patch });
  });
}
