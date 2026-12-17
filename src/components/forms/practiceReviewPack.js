// Only the data block in the separately distributed review file is read.
// Never render its surrounding HTML, fetch a URL from it or persist the file.
const PACK_SHA256 = '74ff722716946c0557a115525b3f67cb2088d2a48ca2ad03a69024c78482d48d';
const MARKER = '<script id="mp-practice" type="application/json">';
const MAX_BYTES = 96 * 1024;

export const practiceLocales = ['he', 'en', 'es', 'fr', 'de', 'it', 'pt'];
const topics = new Map([
  ['solve', { exercise: 'local-stress-problem-solving', agent: 'Chat' }],
  ['start', { page: 'GoalCoach', agent: 'Coach' }],
  ['time', { page: 'Goals', agent: 'Coach' }],
  ['enjoy', { exercise: 'local-behavioral-activity-scheduling', agent: 'Coach' }],
  ['listen', { exercise: 'local-relationship-active-listening', agent: 'Chat' }],
  ['values', { exercise: 'local-behavioral-values-action', agent: 'Coach' }],
]);

export function practiceExerciseId(topic) {
  return topics.get(topic)?.exercise || null;
}

export function practiceLinks(topic) {
  const entry = topics.get(topic);
  if (!entry) return null;
  return {
    agent: entry.agent,
    page: entry.page || 'Exercises',
    state: entry.exercise ? { practiceTopic: topic } : undefined,
  };
}

export function practiceLocale(locale) {
  const language = typeof locale === 'string' ? locale.toLowerCase().split(/[-_]/)[0] : '';
  return practiceLocales.includes(language) ? language : null;
}

export async function readPracticeReview(file) {
  const reject = () => { throw new Error('INVALID_PRACTICE_REVIEW'); };
  if (!Number.isSafeInteger(file?.size) || file.size <= 0 || file.size > MAX_BYTES) reject();
  const text = await file.text();
  const start = text.indexOf(MARKER);
  const end = text.indexOf('</script>', start + MARKER.length);
  if (start < 0 || end < 0 || text.lastIndexOf(MARKER) !== start) reject();
  const source = text.slice(start + MARKER.length, end);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== PACK_SHA256) reject();
  const payload = JSON.parse(source);
  if (payload.version !== 'MP-SP-01') reject();
  for (const locale of practiceLocales) {
    const group = payload.languages?.[locale];
    if (!group?.labels || !Array.isArray(group.sheets) || group.sheets.length !== topics.size) reject();
    const ids = new Set(group.sheets.map(sheet => sheet.id));
    if (ids.size !== topics.size || group.sheets.some(sheet =>
      !topics.has(sheet.id) || sheet.questions?.length !== 4)) reject();
  }
  return payload.languages;
}
