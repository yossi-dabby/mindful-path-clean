import { activityFields, readMemberRows } from './memberActivity.js';
import { mergeExerciseProgress } from './exerciseProgress.js';

// The adapter normally decorates catalog rows with progress. The library
// joins the same private records to both built-in and remote rows itself.
export async function loadExerciseLibrary(entities, email, mergeExercises, signal) {
  const catalogEntity = entities.Exercise;
  const [catalog, progress] = await Promise.all([
    (catalogEntity.listCatalog?.() ?? catalogEntity.list()).catch(() => null),
    readMemberRows(entities.UserExerciseProgress, email, [...activityFields.UserExerciseProgress, 'favorite'], signal),
  ]);
  const partial = !Array.isArray(catalog);
  const rows = mergeExercises(partial ? [] : catalog).filter(row => row?.id && row.category !== 'breathing');
  return { partial, rows: mergeExerciseProgress(rows, progress) };
}

async function updateProgress(entity, email, id, patch) {
  if (!email || !id) throw new Error('Missing progress owner or exercise');
  const rows = await entity.filter({ created_by: email, exercise_id: id }, '-updated_date', 1);
  const latest = rows.find(row => row.exercise_id === id && (!row.created_by || row.created_by === email));
  const changes = patch(latest);
  return latest ? entity.update(latest.id, changes) : entity.create({ exercise_id: id, ...changes });
}

// Read only the target's own counter. Saving the displayed group total back
// into one row would count all the other sessions again on the next refresh.
export function saveLibraryCompletion(entity, email, id, minutes) {
  return updateProgress(entity, email, id, latest => ({
    completed_count: (Number(latest?.completed_count) || 0) + 1,
    total_time_practiced: (Number(latest?.total_time_practiced) || 0) + (Number(minutes) || 0),
    last_completed: new Date().toISOString(),
  }));
}

export async function saveLibraryFavorite(entity, email, exercise) {
  const ids = exercise.favorite ? exercise.favoriteIds : [exercise.id];
  for (const id of ids) {
    await updateProgress(entity, email, id, () => ({ favorite: !exercise.favorite }));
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
