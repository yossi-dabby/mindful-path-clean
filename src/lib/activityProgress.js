import { isSelfPractice } from './practiceIdentification.js';
import { serverInstant } from './serverTime.js';
import { localCalendarDate } from './localCalendarDate';
import { normalizeGoals } from './goalProgress';
import { knownCompletions, latestProgressByExercise, mergeExerciseProgress } from './exerciseProgress';

export const POINT_VALUES = { mood_check: 10, journal_entry: 20, exercise_complete: 15, goal_complete: 50, game: 15 };
export const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000, 2000, 3500, 5500, 8000, 12000];
const rules = [
  ['first_checkin', 'First Check-in', 'star', 'mood', 1],
  ['week_warrior', 'Week Warrior', 'flame', 'streak', 7],
  ['journal_starter', 'Journal Starter', 'journal', 'journal', 1],
  ['thoughtful_writer', 'Thoughtful Writer', 'writing', 'journal', 10],
  ['exercise_explorer', 'Exercise Explorer', 'movement', 'exercise', 1],
  ['goal_getter', 'Goal Getter', 'target', 'goal', 1],
  ['mood_master', 'Mood Master', 'sun', 'mood', 30],
  ['consistency_king', 'Consistency King', 'crown', 'streak', 30],
];

function badgesFor(saved, counts) {
  const existing = new Map();
  for (const badge of saved) {
    const name = badge.name?.trim().toLowerCase();
    if (name && (!existing.has(name) || badge.earned_date)) existing.set(name, badge);
  }
  const badges = rules.map(([key, name, icon, type, threshold]) => {
    const id = name.toLowerCase();
    const row = existing.get(id);
    existing.delete(id);
    const target = Number(row?.requirement?.value) > 0 ? Number(row.requirement.value) : threshold;
    const progress = Math.max(Number(row?.progress) || 0, Math.floor(100 * counts[type] / target));
    return { id: key, name, icon, ...row, key, progress: Math.min(100, progress), earned: Boolean(row?.earned_date) || progress >= 100 };
  });
  return badges.concat([...existing.values()].map(row => ({ ...row, earned: Boolean(row.earned_date) })));
}

// Convert timestamps into local calendar dates. Date-only check-ins must never
// be interpreted as UTC midnight. UTC ordinals here only measure day gaps.
function dayOf(value) {
  if (!value) return '';
  if (/^\d{4}-\d\d-\d\d$/.test(value)) {
    return localCalendarDate(new Date(value + 'T12:00:00')) === value ? value : '';
  }
  return localCalendarDate(serverInstant(value));
}

const ordinal = day => Date.parse(day + 'T00:00:00Z') / 86400000;

function streakFor(type, dates, today, saved) {
  let last;
  let run = 0;
  let longest = saved.reduce((best, row) => row.streak_type === type
    ? Math.max(best, Number(row.longest_streak) || 0) : best, 0);
  for (const date of [...dates].sort()) {
    const day = ordinal(date);
    run = day - last === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  return {
    streak_type: type,
    current_streak: ordinal(today) - last <= 1 ? run : 0,
    longest_streak: longest,
  };
}

export function summarizeActivity({
  Goal = [], MoodEntry = [], ThoughtJournal = [], UserExerciseProgress = [],
  MindGameActivity = [], UserStreak = [], UserPoints = [], Badge = [],
}, now = new Date()) {
  const today = localCalendarDate(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 + i, 12);
    return localCalendarDate(date);
  });
  const dates = { overall: new Set(), mood_check: new Set(), journal: new Set(), exercise: new Set() };
  const totals = { mood: 0, journal: ThoughtJournal.length, goal: 0, exercise: 0, games: 0, practices: 0 };
  let weekly_points = 0;
  function record(value, points, category) {
    const day = dayOf(value);
    if (!day || day > today) return;
    dates.overall.add(day);
    if (category) dates[category].add(day);
    if (week.includes(day)) weekly_points += points;
  }

  const goals = normalizeGoals(Goal);
  for (const goal of goals) {
    if (goal.status !== 'completed') continue;
    totals.goal++;
    // Goals have no dedicated completion timestamp. An unrelated edit must
    // not move a previous achievement into this week's activity.
    if (goal.milestones.length && goal.milestones.every(step => step.completed)) {
      record(goal.milestones.map(step => step.completed_date).filter(Boolean).sort().at(-1), POINT_VALUES.goal_complete);
    }
  }
  for (const entry of MoodEntry) {
    const day = dayOf(entry.date || entry.created_date);
    if (!day || day > today) continue;
    totals.mood++;
    record(day, POINT_VALUES.mood_check, 'mood_check');
  }
  for (const entry of ThoughtJournal) {
    if (isSelfPractice(entry)) totals.practices++;
    record(entry.created_date, POINT_VALUES.journal_entry, 'journal');
  }
  for (const game of MindGameActivity) {
    if (game.completed !== true) continue;
    if (game.game_id === 'thought_quiz' && (Number(game.attempts) !== 5 || game.success_rate == null)) continue;
    totals.games++;
    record(game.created_date, POINT_VALUES.game);
  }
  const latest = latestProgressByExercise(UserExerciseProgress);
  const exercises = mergeExerciseProgress([...latest.keys()].map(id => ({ id })), latest);
  for (const exercise of exercises) {
    if (exercise.completed_count < 1) continue;
    totals.exercise += Math.floor(exercise.completed_count);
    for (const { completed_at } of knownCompletions(latest.get(exercise.id))) {
      record(completed_at, POINT_VALUES.exercise_complete, 'exercise');
    }
  }
  const streaks = Object.entries(dates).map(([type, days]) => streakFor(type, days, today, UserStreak));
  const badges = badgesFor(Badge, { ...totals, streak: streaks[0].longest_streak });
  // Practices are a subset of journals. Never add them a second time.
  const calculated = totals.mood * POINT_VALUES.mood_check + totals.journal * POINT_VALUES.journal_entry
    + totals.exercise * POINT_VALUES.exercise_complete + totals.goal * POINT_VALUES.goal_complete + totals.games * POINT_VALUES.game;
  const total_points = UserPoints.reduce((max, row) => Math.max(max, Number(row.total_points) || 0), calculated);
  const level = LEVEL_THRESHOLDS.filter(start => total_points >= start).length;
  return {
    totals, goals, exercises, streaks, badges, userPoints: { total_points, weekly_points, level },
    week: week.map(day => ({ day, active: dates.overall.has(day) })),
  };
}
