import { tutorialCatalog } from './tutorials.js';
import { libraryMetadata } from './libraryMetadata.js';
import { videoLibraryCopy } from '../i18n/videoLibraryCopy.js';
import { normalizeAppLocale } from '../i18n/appLocale.js';

export const two = n => String(n).padStart(2, '0');
export const stamp = seconds => two(Math.floor(seconds / 60)) + ':' + two(Math.floor(seconds % 60));
export const fold = text => String(text || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const identity = text => fold(text).replace(/[^a-z0-9]/g, '').replace(/mp4$/, '');

// Index by permanent CB / MP number, never by the localized title.
const slowerFilms = new Set(['CB01', 'CB02', 'CB03', 'CB04', 'CB08', 'CB10', 'CB14', 'CB17']);
const topics = [1,1,3,2,2,2,2,2,2,1,3,1,3,3,3,1,3];
const deeper = [1,7,5,2,8,16,10,4,6,14,13,5,9,15,3,17,11,16,11,12,16,
  12,12,16,7,16,17,16, 10,8,6,8,5,4,16, 3,13,17,14,11,3,13, 17,4,11,5,12,16,7, 2,16,12,8,1,16,4];
const related = [1,4,15,8,12,9,2,5,13,7,17,20,11,10,14,21,16];

export function playhead(item, record) {
  const saved = record?.resume_fraction;
  const percent = record && !record.completed && Number.isFinite(record.progress)
    ? Math.max(0, Math.min(100, record.progress)) : 0;
  // A backward seek changes the resume point, including zero, but not the watched bar.
  if (Number.isFinite(saved) && saved >= 0 && saved < 1) {
    return { percent, fraction: saved, elapsed: stamp(item.duration * saved) };
  }
  return { percent, fraction: percent / 100, elapsed: stamp(item.duration * percent / 100) };
}

export function libraryCatalog(language) {
  const locale = normalizeAppLocale(language, 'en');
  const ui = videoLibraryCopy[locale];
  const episodes = libraryMetadata.targets.map((action, i) => ({
    id: 'MP' + two(i + 1), number: i + 1, series: 1 + Math.floor(i / 7), duration: i >= 35 && i <= 37 ? 144 : 180,
    title: ui.titles[i], english: videoLibraryCopy.en.titles[i], action, step: ui.steps[i],
    story: ui.descriptions[i], related: 'CB' + two(deeper[i]),
  }));
  const originals = libraryMetadata.originals.map(({ file, duration }, i) => {
    const id = 'CB' + two(i + 1);
    return {
      id, file, duration, topic: topics[i], related: 'MP' + two(related[i]),
      title: ui.older[i], english: videoLibraryCopy.en.older[i],
      playbackRate: slowerFilms.has(id) ? 0.95 : 1,
    };
  });
  const guide = tutorialCatalog(locale);
  const items = [...episodes, ...originals, ...guide.tutorials];
  return { ui, locale, guide, episodes, originals, items, byId: new Map(items.map(item => [item.id, item])) };
}

// Old playlists reference a Base44 row, which can differ between deployments.
// Resolve the Firebase object name or a known title, never its token or query.
export function originalFor(row, originals) {
  let filename;
  try {
    filename = decodeURIComponent(new URL(row.videoUrl, 'https://local.invalid').pathname).split('/').pop();
  } catch { /* Some old rows only have a title. */ }
  const key = identity(filename);
  const name = identity(row.title);
  return originals.find(item => identity(item.file) === key) ||
    originals.find(item => [item.file, item.english].some(t => identity(t) === name));
}

export function numberLabel(item, ui) {
  return (item.tutorial ? ui.tutorial : ui.episode) + ' ' + two(item.number);
}

export function matches(item, term, ui) {
  const text = [item.collection, item.tool, item.title, item.english, item.file, item.id, item.number ? numberLabel(item, ui) : 'CBT',
    ui.covers[item.series - 1], ui.topics[item.topic - 1], item.step, item.story].filter(Boolean).join(' ');
  return fold(text).includes(fold(term));
}

export function progressMap(rows, email, aliases = new Map()) {
  const state = new Map();
  for (const row of rows) {
    if (!email || !row?.id || row.created_by !== email) continue;
    const id = aliases.get(row.video_id) || row.video_id;
    const previous = state.get(id);
    const progress = Number.isFinite(row.progress) ? Math.min(100, Math.max(0, row.progress)) : 0;
    const completed = row.completed === true;
    const time = Date.parse(row.last_watched_at) || 0;
    if (!previous || (completed && !previous.completed) ||
        (completed === previous.completed && (progress > previous.progress || (progress === previous.progress && time > previous.time)))) {
      state.set(id, { progress, completed, time, resume_fraction: row.resume_fraction });
    }
  }
  return state;
}

export function suggested(items, state) {
  const unfinished = items.filter(item => !state.get(item.id)?.completed);
  const started = unfinished.filter(item => state.get(item.id)?.progress > 0);
  return started.sort((a, b) => state.get(b.id).time - state.get(a.id).time)[0] || unfinished[0] || items[0];
}
