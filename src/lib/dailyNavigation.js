// The optional coach is never a prerequisite for the daily exercise.
export function nextDailyAction(checkedIn, exercised, loading) {
  if (loading) return null;
  if (!checkedIn) return 'checkin';
  return exercised ? null : 'action';
}

function normalized(value) {
  return value.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().trim();
}

// Only search the localized labels of tools the member can already see.
export function toolMatches(query, title, description) {
  const haystack = normalized(title + ' ' + description);
  return normalized(query).split(/\s+/u).every(word => haystack.includes(word));
}
