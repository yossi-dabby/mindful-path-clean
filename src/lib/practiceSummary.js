import { knownCompletions, latestProgressByExercise } from './exerciseProgress.js';
import { localCalendarDate } from './localCalendarDate.js';
import { dayOffset } from './practiceReturn.js';
import { buildJourneyProgressMap, getJourneyProgressPercentage } from '../components/journeys/journeyUtils.js';
import { serverInstant } from './serverTime.js';

export function resumeJourney(progress, journeys, id) {
  const owned = progress.filter(row => id && row.created_by_id === id && row.id && row.journey_id);
  const latest = Object.values(buildJourneyProgressMap(owned));
  const stamp = row => serverInstant(row.updated_date || row.created_date || row.started_date).getTime() || 0;
  for (const row of latest.sort((a, b) => stamp(b) - stamp(a) || String(a.id).localeCompare(String(b.id)))) {
    const journey = journeys.find(item => item.id === row.journey_id && item.is_active !== false);
    if (row.status !== 'in_progress' || !journey?.steps?.length || !journey.title) continue;
    const percent = getJourneyProgressPercentage(row, journey.steps.length);
    if (percent < 100) return { id: journey.id, title: journey.title, progressId: row.id, percent };
  }
  return null;
}

export function firstWeekSummary(rows, first, today, starterDays = []) {
  const age = dayOffset(first, today);
  if (!(age >= 7 && age < 14)) return null;
  const inWeek = day => dayOffset(first, day) >= 0 && dayOffset(first, day) < 7;
  const days = new Set(starterDays.filter(inWeek));
  let minutes = 0;
  for (const row of latestProgressByExercise(rows).values()) {
    const dates = knownCompletions(row).map(event => localCalendarDate(new Date(event.completed_at)));
    const included = dates.filter(inWeek);
    included.forEach(day => days.add(day));
    // Older records store only lifetime minutes. Attribute them only if *every*
    // counted occurrence is dated and falls inside this specific seven-day window.
    const measured = Number(row.total_time_practiced);
    if (included.length && included.length === Number(row.completed_count) &&
        Number.isFinite(measured) && measured > 0) minutes += measured;
  }
  return days.size ? { days: days.size, minutes: Math.floor(minutes) } : null;
}
