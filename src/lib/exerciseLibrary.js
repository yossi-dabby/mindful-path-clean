import { activityFields, readMemberRows } from './memberActivity.js';
import { completionPatch, mergeExerciseProgress, queueProgressWrite } from './exerciseProgress.js';

// The adapter normally decorates catalog rows with progress. The library
// joins the same private records to both built-in and remote rows itself.
async function readCatalog(entity, signal) {
  const list = entity.listCatalog?.bind(entity) ?? entity.list.bind(entity);
  // Never merge a half-loaded page. Retry a temporary failure once,
  // but do not retry access denials or resurrect a denied catalogue.
  for (let attempt = 0; ; attempt++) {
    try {
      const rows = [];
      const ids = new Set();
      const limit = 100;
      for (;;) {
        signal?.throwIfAborted?.();
        const batch = await list('id', limit, rows.length);
        if (!Array.isArray(batch)) throw new Error('Invalid exercise catalogue');
        const previousSize = ids.size;
        for (const row of batch) if (row?.id) ids.add(row.id);
        rows.push(...batch);
        if (batch.length < limit) return { rows };
        if (ids.size === previousSize) throw new Error('Repeated exercise page');
      }
    } catch (error) {
      signal?.throwIfAborted?.();
      const status = error?.status ?? error?.response?.status;
      if (status >= 400 && status < 500) return { rows: null, denied: true };
      if (attempt) return { rows: null };
    }
  }
}

export async function loadExerciseLibrary(entities, ownerId, mergeExercises, signal, previous) {
  const catalogEntity = entities.Exercise;
  const [catalog, progress] = await Promise.all([
    readCatalog(catalogEntity, signal),
    readMemberRows(entities.UserExerciseProgress, ownerId, [...activityFields.UserExerciseProgress.filter(field => field !== 'completion_history'), 'favorite'], signal),
  ]);
  if (!catalog.rows && !catalog.denied && previous?.rows && !previous.partial) {
    return { partial: false, stale: true, rows: mergeExerciseProgress(previous.rows, progress) };
  }
  const rows = mergeExercises(catalog.rows || []).filter(row => row?.id && row.category !== 'breathing');
  return { partial: !catalog.rows, rows: mergeExerciseProgress(rows, progress) };
}

async function updateProgress(entity, ownerId, id, patch) {
  if (!ownerId || !id) throw new Error('Missing progress owner or exercise');
  const rows = await entity.filter({ created_by_id: ownerId, exercise_id: id }, '-updated_date', 1);
  if (!Array.isArray(rows) || rows.length > 1 || rows.some(row => !row?.id || row.exercise_id !== id || row.created_by_id !== ownerId)) throw new Error('Progress ownership mismatch');
  const latest = rows[0];
  const changes = patch(latest);
  return latest ? entity.update(latest.id, changes) : entity.create({ exercise_id: id, ...changes });
}

// Read only the target's own counter. Saving the displayed group total back
// into one row would count all the other sessions again on the next refresh.
export function saveLibraryCompletion(entity, ownerId, id, minutes) {
  return queueProgressWrite(id, () => updateProgress(entity, ownerId, id, latest => completionPatch(latest, minutes)));
}

export async function saveLibraryFavorite(entity, ownerId, exercise) {
  const ids = exercise.favorite ? exercise.favoriteIds : [exercise.id];
  for (const id of ids) {
    await queueProgressWrite(id, () => updateProgress(entity, ownerId, id, () => ({ favorite: !exercise.favorite })));
  }
}

// A recording may be linked to a historical ID even when the preferred card
// is built in. A missing alias must not hide the other available recordings.
export async function loadExerciseAudio(entity, ids) {
  const keys = [...new Set(ids.filter(Boolean))];
  const results = await Promise.allSettled(keys.map(id => entity.filter({ linked_exercise_id: id })));
  // The scoped filter also returns legacy projections without the link field.
  // Keep these, while rejecting any explicitly mismatched link.
  const rows = results.flatMap((result, index) => result.status === 'fulfilled'
    ? result.value.filter(row => row?.id && (row.linked_exercise_id == null || row.linked_exercise_id === keys[index])) : []);
  if (results.length && results.every(result => result.status === 'rejected')) throw results[0].reason;
  return [...new Map(rows.map(row => [row.id, row])).values()];
}
