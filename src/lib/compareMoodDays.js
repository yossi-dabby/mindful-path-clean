export function compareMoodDays(days) {
  const sample = days.slice(-14);
  if (sample.length < 14 || sample.some(day => !Number.isFinite(day?.mood))) return null;
  const sum = rows => rows.reduce((total, day) => total + day.mood, 0);
  const change = sum(sample.slice(7)) - sum(sample.slice(0, 7));
  if (Math.abs(change) < 1e-9) return 'stable';
  return change > 0 ? 'improving' : 'declining';
}
