import { localCalendarDate } from './localCalendarDate.js';

export const DAY_QUERY_PREFIXES = ['todayMood','todayFlow','todayExercise','dailyRecords','dailyChallenges','proactiveReminders','personalAnalytics','moodEntries'];

export function watchLocalDay({ windowTarget, documentTarget, onChange, now = () => new Date() }) {
  let day = localCalendarDate(now());
  let timer;
  let stopped = false;
  function check() {
    if (stopped) return;
    const current = now();
    const next = localCalendarDate(current);
    if (next && next !== day) { day = next; onChange(day); }
    clearTimeout(timer);
    const midnight = new Date(current);
    midnight.setHours(24,0,0,0);
    // Periodically re-evaluate after changes to device clock/time zone.
    timer = setTimeout(check, Math.max(10, Math.min(60_000, midnight.getTime() - current.getTime() + 20)));
  }
  const native = event => { if (event.detail?.isActive === true) check(); };
  const visible = () => { if (!documentTarget.hidden) check(); };
  windowTarget.addEventListener('focus', check);
  windowTarget.addEventListener('online', check);
  windowTarget.addEventListener('mindfulpath:native-app-state', native);
  documentTarget.addEventListener('visibilitychange', visible);
  check();
  return () => {
    stopped = true;
    clearTimeout(timer);
    windowTarget.removeEventListener('focus', check);
    windowTarget.removeEventListener('online', check);
    windowTarget.removeEventListener('mindfulpath:native-app-state', native);
    documentTarget.removeEventListener('visibilitychange', visible);
  };
}
