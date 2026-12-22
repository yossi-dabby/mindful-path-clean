// Existing records can contain a manual percentage, a legacy completed status,
// or milestones only. Normalize reads without rewriting a member's history.
export function milestonePercent(steps) {
  if (!steps?.length) return 0;
  const done = steps.filter(step => step.completed === true || step.completed === 'true').length;
  return done === steps.length ? 100 : Math.min(99, Math.round(100 * done / steps.length));
}

function percent(value) {
  return Math.min(100, Math.max(0, Number(value) || 0));
}

export function normalizeGoal({ data, ...row }) {
  const goal = { ...data, ...row };
  const milestones = (Array.isArray(goal.milestones) ? goal.milestones : []).filter(Boolean)
    .map(step => typeof step === 'string' ? { title: step, completed: false }
      : { ...step, completed: step.completed === true || step.completed === 'true' });
  const progress = goal.status === 'completed' ? 100
    : percent(goal.progress ?? milestonePercent(milestones));
  return { ...goal, milestones, progress, status: progress === 100 ? 'completed' : goal.status || 'active' };
}

export const normalizeGoals = rows => rows.map(normalizeGoal);
export const activeOnly = rows => normalizeGoals(rows).filter(goal => goal.status === 'active');

// Explicit edits can reopen a goal. Step changes replace the previous percentage.
export function goalPatch(goal, changes) {
  if (changes.progress == null && !Array.isArray(changes.milestones)) return changes;
  const progress = percent(changes.progress ?? milestonePercent(changes.milestones));
  const prior = changes.status || goal?.status;
  const status = progress === 100 ? 'completed' : prior === 'paused' ? 'paused' : 'active';
  return { ...changes, progress, status };
}

export const goalKeys = ['allGoals', 'activeGoals', 'goals', 'recentGoals', 'memberActivity'];
export function refreshGoals(client) {
  for (const key of goalKeys) client.invalidateQueries({ queryKey: [key] });
}

// A percentage alone is not a history. Show only dated, completed steps
// whose ratio matches the saved percentage. Never interpolate past edits.
export function goalTimeline(goal, now = new Date()) {
  const completed = goal.milestones.filter(step => step.completed);
  if (goal.progress !== milestonePercent(goal.milestones)) return [];
  const dates = completed.map(step => new Date(step.completed_date || ''));
  if (dates.some(date => !Number.isFinite(date.getTime()) || date > now)) return [];
  return dates.sort((a, b) => a - b).map((date, index) => ({
    date, progress: Math.round(100 * (index + 1) / goal.milestones.length),
  }));
}
