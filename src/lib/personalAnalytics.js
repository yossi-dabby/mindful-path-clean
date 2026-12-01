const MOOD = Object.freeze({ excellent: 5, good: 4, okay: 3, low: 2, very_low: 1 });
const ENERGY = Object.freeze({ very_high: 5, high: 4, moderate: 3, low: 2, very_low: 1 });
const mean = values => values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;
const rating = n => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 10;

export function analyticsWindow(now = new Date()) {
  const end = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 29);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Inputs must already be scoped to the signed-in user. Missing ratings stay null.
export function calculatePersonalAnalytics({ moods = [], journals = [], exercises = [], window = analyticsWindow() } = {}) {
  const days = new Map();
  for (const record of moods) {
    if (!validDay(record.date) || record.date < window.start || record.date > window.end) continue;
    if (!Object.hasOwn(MOOD, record.mood)) continue;
    const day = days.get(record.date) || { date: record.date, moods: [], energies: [] };
    day.moods.push(MOOD[record.mood]);
    if (Object.hasOwn(ENERGY, record.energy_level)) day.energies.push(ENERGY[record.energy_level]);
    days.set(record.date, day);
  }
  const moodTrends = [...days.values()].sort((a, b) => a.date.localeCompare(b.date))
    .map(day => ({ date: day.date, mood: mean(day.moods), energy: mean(day.energies) }));
  const weekdays = new Map();
  for (const day of moodTrends) {
    const key = new Date(`${day.date}T12:00:00Z`).getUTCDay();
    weekdays.set(key, [...(weekdays.get(key) || []), day.mood]);
  }
  // At least two different dates for a weekday; a single observation is not a pattern.
  const bestWeekdays = [...weekdays].filter(([, values]) => values.length >= 2)
    .map(([day, values]) => ({ day, average: mean(values) }));
  const highest = Math.max(...bestWeekdays.map(item => item.average));
  const bestDays = bestWeekdays.filter(item => item.average === highest).map(item => item.day);
  const pairs = journals.filter(j => rating(j.emotion_intensity) && rating(j.outcome_emotion_intensity));
  const before = mean(pairs.map(j => j.emotion_intensity));
  const after = mean(pairs.map(j => j.outcome_emotion_intensity));
  const patternCounts = new Map();
  for (const entry of journals) {
    const patterns = Array.isArray(entry.cognitive_distortions) ? entry.cognitive_distortions : [];
    for (const pattern of new Set(patterns.filter(d => typeof d === 'string' && d.trim()).map(d => d.trim()))) {
      patternCounts.set(pattern, (patternCounts.get(pattern) || 0) + 1);
    }
  }
  const categories = new Map();
  for (const exercise of exercises) {
    const n = exercise.completed_count;
    if (!Number.isInteger(n) || n <= 0) continue;
    const key = exercise.category || 'other';
    categories.set(key, (categories.get(key) || 0) + n);
  }
  return {
    window, moodTrends, averageMood: mean(moodTrends.map(d => d.mood)), bestDays,
    recordedDays: moodTrends.length, recordingRate: Math.round(moodTrends.length / 30 * 100),
    shift: { count: pairs.length, before, after, change: pairs.length ? after - before : null },
    distortionData: [...patternCounts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value })),
    exerciseChartData: [...categories].map(([name, value]) => ({ name, value })),
  };
}

// Export only the numeric summaries shown here, never journal free text or account identifiers.
export function personalAnalyticsCsv(analytics) {
  const rows = [['section', 'date', 'metric', 'value', 'unit']];
  for (const day of analytics.moodTrends) {
    rows.push(['mood', day.date, 'daily_average_mood', day.mood, '1-5']);
    if (day.energy !== null) rows.push(['mood', day.date, 'daily_average_energy', day.energy, '1-5']);
  }
  for (const item of analytics.distortionData) rows.push(['journal_latest_50', '', item.name, item.value, 'entries']);
  if (analytics.shift.count) {
    rows.push(['journal_latest_50', '', 'paired_entries', analytics.shift.count, 'entries']);
    rows.push(['journal_latest_50', '', 'before_average', analytics.shift.before, '1-10']);
    rows.push(['journal_latest_50', '', 'after_average', analytics.shift.after, '1-10']);
  }
  for (const item of analytics.exerciseChartData) rows.push(['saved_exercise_progress', '', item.name, item.value, 'completions']);
  return '\uFEFF' + rows.map(row => row.map(value => {
    let text = String(value ?? '');
    if (/^[\s]*[=+\-@\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
}
