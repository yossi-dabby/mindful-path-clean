// Missing optional ratings must not appear as measured zero intensity.
export function journalNumberOrNull(value) {
  if (value == null || typeof value === 'boolean' || (typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function journalAnxiety(entry) {
  const rating = journalNumberOrNull(entry?.emotion_ratings?.anxiety);
  return rating !== null && rating >= 0 && rating <= 10 ? rating : null;
}
