// Request only the fields needed by the counters. Do not copy journal text,
// game choices, mood notes or profile data into the shared summary cache.
export const activityFields = {
  Goal: ['title', 'updated_date', 'target_date', 'status', 'progress', 'milestones', 'category'],
  MoodEntry: ['date'],
  ThoughtJournal: ['template_id'],
  UserExerciseProgress: ['exercise_id', 'completed_count', 'total_time_practiced', 'last_completed', 'completion_history', 'updated_date'],
  MindGameActivity: ['game_id', 'completed', 'attempts', 'success_rate'],
  UserStreak: ['streak_type', 'longest_streak'],
  UserPoints: ['total_points'],
  Badge: ['name', 'icon', 'earned_date', 'progress', 'requirement'],
};

export function readAllGoals(entity, email, signal) {
  // Only the Goals editor needs the complete record for updates.
  return readMemberRows(entity, email, null, signal);
}

export async function readMemberRows(entity, email, fields, signal) {
  if (!email) throw new Error('Missing activity owner');
  const size = 200;
  const rows = new Map();
  const columns = fields ? ['id', 'created_by', 'created_date', ...fields] : undefined;
  for (let skip = 0; ; skip += size) {
    signal?.throwIfAborted?.();
    const page = await entity.filter({ created_by: email }, '-created_date', size, skip, columns);
    if (!Array.isArray(page)) throw new Error('Invalid activity response');
    const previousSize = rows.size;
    for (const row of page) {
      if (!row?.id) continue;
      const value = row.data ? { ...row.data, ...row } : row;
      if (value.created_by && value.created_by !== email) continue;
      rows.set(row.id, columns ? Object.fromEntries(columns.map(key => [key, value[key]])) : row);
    }
    if (page.length < size) return [...rows.values()];
    if (rows.size === previousSize) throw new Error('Incomplete activity history');
  }
}
