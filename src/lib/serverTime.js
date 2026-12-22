// Base44 serializes UTC date-times both with and without a suffix. Calendar
// dates and values carrying an explicit offset must not be shifted twice.
export function serverInstant(input) {
  if (input == null || input === '') return new Date(NaN);
  if (typeof input !== 'string') return new Date(input);
  const iso = input.trim().replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
    .replace(/(\.\d{3})\d+(?=$|Z|[+-])/i, '$1');
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(iso + 'T12:00:00');
  return new Date(/^\d{4}-\d{2}-\d{2}T\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(iso) ? iso + 'Z' : iso);
}

export function formatServerTime(input, locale, options = { dateStyle: 'medium', timeStyle: 'short' }) {
  const instant = serverInstant(input);
  return Number.isFinite(instant.getTime()) ? new Intl.DateTimeFormat(locale, options).format(instant) : '';
}
