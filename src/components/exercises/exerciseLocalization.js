import { SUPPORTED_APP_LOCALES, normalizeAppLocale } from '../i18n/appLocale.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_1 } from './exerciseContentTranslationsBatch1.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_2 } from './exerciseContentTranslationsBatch2.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_3A } from './exerciseContentTranslationsBatch3A.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_3B } from './exerciseContentTranslationsBatch3B.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_4A } from './exerciseContentTranslationsBatch4A.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_4B } from './exerciseContentTranslationsBatch4B.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_5A } from './exerciseContentTranslationsBatch5A.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_5B } from './exerciseContentTranslationsBatch5B.js';
import { EXERCISE_CONTENT_TRANSLATIONS_BATCH_6 } from './exerciseContentTranslationsBatch6.js';
import { EXERCISE_LEGACY_TITLE_TRANSLATIONS } from './exerciseLegacyTitleTranslations.js';

const TRANSLATABLE_FIELDS = [
  'title',
  'description',
  'detailed_description',
  'instructions',
  'detailed_steps',
  'steps',
  'tips',
  'benefits',
  'tags',
  'visualization_script',
  'summary',
  'when_to_use',
  'contraindications',
  'evidence_base'
];

const EXERCISE_CONTENT_CATALOGS = [
  EXERCISE_LEGACY_TITLE_TRANSLATIONS,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_6,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_5B,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_5A,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_4B,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_4A,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_3B,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_3A,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_2,
  EXERCISE_CONTENT_TRANSLATIONS_BATCH_1
];

// Only titles explicitly reusing the same seven translations in Batch 6
// and the legacy catalog are aliases. Similar exercises can have different steps.
const families = [
  ['5-4-3-2-1 Sensory Grounding', '5-4-3-2-1 Grounding', '5-4-3-2-1 Grounding Technique', 'Five Senses Grounding'],
  ['Body Scan Awareness', 'Sleep Body Scan', 'Body Scan Meditation', 'Full Body Scan Meditation'],
  ['Thought Record', 'Thought Record Challenge', 'Cognitive Reframing Worksheet'],
  ['Activity Scheduling', 'Behavioral Activation Scheduling', 'Behavioral Activation'],
  ['Pleasure & Mastery Tracking', 'Pleasure-Mastery Balance'],
  ['Urge Surfing', 'Urge Surfing Basics'],
  ['Worry Postponement', 'Scheduled Worry Time'],
];

function normalizeTitle(value) {
  return String(value || '').normalize('NFKC').replace(/[‐‑‒–—−־]/g, '-')
    .trim().replace(/\s+/g, ' ').toLowerCase();
}

const canonical = new Map(families.flatMap(group => group.map(title => [title, group[0]])));
const byKey = new Map();
const byTitle = new Map();
for (const catalog of EXERCISE_CONTENT_CATALOGS) {
  for (const [key, entry] of Object.entries(catalog)) {
    byKey.set(key, entry);
    for (const language of SUPPORTED_APP_LOCALES) {
      const title = normalizeTitle(entry[language]?.title);
      if (title) byTitle.set(language + ':' + title, entry);
    }
  }
}

// Earlier API versions used this title before the catalog was revised.
byTitle.set('en:approach vs avoidance', byTitle.get('en:approach instead of avoidance'));

function catalogEntry(exercise) {
  const language = normalizeAppLocale(exercise?.language, 'en');
  const title = normalizeTitle(exercise?.title);
  return byKey.get(getExerciseIdentity(exercise)) || byKey.get(exercise?.id)
    || byTitle.get(language + ':' + title) || byTitle.get('en:' + title);
}

function findCatalogLocale(exercise, locale) {
  return catalogEntry(exercise)?.[locale] || {};
}

function getLocaleObject(exercise, locale) {
  const catalogLocalized = findCatalogLocale(exercise, locale);
  const containers = [
    exercise?.translations,
    exercise?.localized_content,
    exercise?.localizations
  ];

  for (const container of containers) {
    if (container && typeof container === 'object' && container[locale] && typeof container[locale] === 'object') {
      return { ...catalogLocalized, ...container[locale] };
    }
  }

  const fieldVariant = {};
  for (const field of TRANSLATABLE_FIELDS) {
    const localizedValue = exercise?.[`${field}_${locale}`];
    if (localizedValue !== undefined && localizedValue !== null && localizedValue !== '') {
      fieldVariant[field] = localizedValue;
    }
  }
  return { ...catalogLocalized, ...fieldVariant };
}

export function getExerciseIdentity(exercise) {
  return exercise?.slug || exercise?.translation_key || exercise?.source_id || exercise?.id || exercise?.title;
}

function formatInstructions(steps) {
  return steps?.map((step, i) => `${i + 1}. ${step.title}: ${step.description}`).join('\n\n');
}

export function localizeExercise(exercise, requestedLocale) {
  if (!exercise || typeof exercise !== 'object') return exercise;

  const locale = normalizeAppLocale(requestedLocale);
  const localized = getLocaleObject(exercise, locale);
  const localizedFields = { ...localized };

  if (Array.isArray(localizedFields.steps) && localizedFields.steps.length > 0) {
    localizedFields.detailed_steps = localizedFields.detailed_steps || localizedFields.steps.map(
      (step, index) => ({ step_number: index + 1, ...step })
    );
    localizedFields.instructions = localizedFields.instructions || formatInstructions(localizedFields.steps);
  }

  const hasLocalizedFields = Object.keys(localizedFields).length > 0;
  const contentLanguage = normalizeAppLocale(exercise.language || 'en');

  // Never let optional source-language prose leak into a translated exercise.
  // Catalog translations intentionally replace the concise content; any absent
  // long-form field is hidden instead of being shown in another language.
  if (hasLocalizedFields && locale !== contentLanguage) {
    [
      'detailed_description',
      'visualization_script',
      'summary',
      'when_to_use',
      'contraindications',
      'evidence_base'
    ].forEach((field) => {
      if (!Object.prototype.hasOwnProperty.call(localizedFields, field)) {
        localizedFields[field] = '';
      }
    });
  }

  return {
    ...exercise,
    ...(hasLocalizedFields ? localizedFields : {}),
    content_language: hasLocalizedFields ? locale : contentLanguage,
    localization_available: hasLocalizedFields || contentLanguage === locale || locale === 'en'
  };
}

function exerciseDurations(rows) {
  const choices = rows.flatMap(row => row.duration_options?.length ? row.duration_options : [row.duration_minutes]);
  return [...new Set(choices.map(Number).filter(n => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
}

export function exerciseDurationLabel(exercise, minutes, flexible) {
  const durations = exerciseDurations([exercise]);
  return durations.length ? durations.join(', ') + ' ' + minutes : flexible;
}

// Never pick the first substring hit. The recommendation must resolve
// unambiguously, even if several versions happen to share the same title.
export function resolveRecommendedExercise(exercises, title) {
  const name = normalizeTitle(title);
  if (!name) return null;
  const exact = exercises.filter(row => normalizeTitle(row.title) === name);
  return exact.length === 1 ? exact[0] : null;
}

function combineRows(group) {
  const { preferred, rows } = group;
  const unique = [...new Map(rows.map(row => [row.id || getExerciseIdentity(row), row])).values()];
  const latest = unique.map(row => row.last_completed).filter(date => Number.isFinite(Date.parse(date)))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const distinct = values => [...new Set(values.filter(Boolean))];
  // Media is attached independently of the translated text. Keep every
  // distinct recording, with the preferred row's recording first.
  const videos = distinct([preferred.video_url, ...rows.map(row => row.video_url)]);
  const recordings = distinct([preferred.audio_url, ...rows.map(row => row.audio_url)]);
  return {
    ...preferred,
    // Keep UI identity independent of the record used to write progress.
    // A local card survives an outage and all historical aliases stay linked.
    libraryId: unique.find(row => String(row.id).startsWith('local-'))?.id || preferred.id,
    video_url: videos[0],
    audio_url: recordings[0],
    videoUrls: videos,
    audioUrls: recordings,
    aliasIds: distinct(unique.map(row => row.id)),
    searchTitles: distinct(rows.map(row => row.title)),
    categories: distinct(rows.map(row => row.category)),
    duration_options: exerciseDurations(rows),
    favoriteIds: unique.filter(row => row.favorite).map(row => row.id),
    favorite: unique.some(row => row.favorite),
    completed_count: unique.reduce((n, row) => n + (Number(row.completed_count) || 0), 0),
    total_time_practiced: unique.reduce((n, row) => n + (Number(row.total_time_practiced) || 0), 0),
    last_completed: latest || null,
  };
}

export function localizeExerciseCollection(exercises, requestedLocale) {
  const locale = normalizeAppLocale(requestedLocale, 'en');
  const groups = new Map();
  for (const row of Array.isArray(exercises) ? exercises : []) {
    if (!row || !getExerciseIdentity(row)) continue;
    const direct = catalogEntry(row);
    let localized = localizeExercise(row, locale);
    const entry = direct || byTitle.get(locale + ':' + normalizeTitle(localized.title));
    if (!direct && entry && !localized.steps && !localized.detailed_steps?.length && !localized.instructions) {
      // A title-only localized alias should open the full translated instructions.
      localized = localizeExercise({ ...row, title: entry.en.title }, locale);
    }
    const source = entry?.en.title;
    const primary = canonical.get(source) || source;
    // A custom exercise with its own translated steps is a separate version.
    const custom = entry && (localized.steps !== entry[locale]?.steps ||
      localized.detailed_steps?.some((step, i) => step.description !== localized.steps?.[i]?.description
        || step.title !== localized.steps?.[i]?.title) ||
      localized.detailed_steps?.length !== localized.steps?.length ||
      localized.instructions !== formatInstructions(entry[locale]?.steps));
    const key = entry && !custom ? 'catalog:' + primary : 'id:' + getExerciseIdentity(row);
    const language = normalizeAppLocale(row.language, 'en');
    const rank = (source === primary ? 100 : 0) + (language === locale ? 20 : language === 'en' ? 10 : 0)
      + (String(row.id).startsWith('local-') ? 0 : 1);
    const group = groups.get(key) || { rows: [] };
    group.rows.push(localized);
    if (!group.preferred || rank > group.rank ||
      (rank === group.rank && String(row.id) < String(group.preferred.id))) {
      group.preferred = localized;
      group.rank = rank;
    }
    groups.set(key, group);
  }
  return Array.from(groups.values(), combineRows);
}

// Search punctuation has no effect on identity or on the selected translation.
const searchText = value => normalizeTitle(value).replace(/[-\s]+/g, ' ').trim();

export function matchesExerciseSearch(exercise, query, plannerTitle) {
  const needle = searchText(query);
  if (!needle) return true;
  const aliases = catalogEntry(exercise) === byKey.get('local-sleep-hygiene')
    ? ['Sleep Wind-Down', 'Sleep Hygiene Routine'] : [];
  return [plannerTitle, exercise.title, exercise.description, ...(exercise.searchTitles || []),
    ...(exercise.tags || []), ...aliases].some(text => typeof text === 'string' && searchText(text).includes(needle));
}

export function hasExerciseLocale(exercise, requestedLocale) {
  const locale = normalizeAppLocale(requestedLocale);
  if (!SUPPORTED_APP_LOCALES.includes(locale)) return false;
  return localizeExercise(exercise, locale)?.localization_available === true;
}

export { TRANSLATABLE_FIELDS };
