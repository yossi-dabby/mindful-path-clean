import { getCopingPlannerCopy } from '../i18n/gradualCoping.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_4A } from './exerciseContentTranslationsBatch4A.js';

const plannerId = 'local-exposure-fear-hierarchy';
// A saved catalog entry can have a server ID and still replace the built-in
// exercise in localizeExerciseCollection. Never change its title in the data.
const catalogTitles = new Set(
  Object.values(EXERCISE_CONTENT_TRANSLATIONS_BATCH_4A[plannerId]).map(({ title }) => title)
);

export function getExercisePlanner(exercise, language) {
  if (!exercise) return null;
  const identified = [exercise.id, exercise.slug, exercise.translation_key, exercise.source_id].includes(plannerId);
  const legacy = exercise.category === 'exposure' && catalogTitles.has(exercise.title);
  return identified || legacy ? getCopingPlannerCopy(language) : null;
}
