// Fictional review material only. No application credentials, reads or writes.
// Keep the date range relative to the day the reviewer actually starts.
export function demoWeek(endingOn) {
  if (typeof endingOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(endingOn)) {
    throw new Error('Supply a calendar date');
  }
  const end = new Date(endingOn + 'T12:00:00Z');
  if (!Number.isFinite(end.valueOf()) || end.toISOString().slice(0, 10) !== endingOn) {
    throw new Error('Invalid calendar date');
  }
  const moods = [
    ['okay', 'high', 'Planned a short walk.'],
    ['good', 'moderate', 'Finished a small puzzle.'],
    ['okay', 'low', 'Took a quiet break.'],
    ['low', 'moderate', 'Missed a bus and changed plans.'],
    ['good', 'very_high', 'Walked around the park.'],
    ['excellent', 'high', 'Cooked a new recipe.'],
    ['okay', 'high', 'Set a goal for next week.'],
  ].map(([mood, energy_level, note], index) => ({
    date: new Date(end.valueOf() - (6 - index) * 86400000).toISOString().slice(0, 10),
    mood, energy_level, notes: '[Fictional demo] ' + note,
  }));
  const all = 'All-or-Nothing Thinking', future = 'Fortune Telling';
  const journals = [
    [all, 'I walked for ten minutes.', 'A short walk does not count.', 'Ten minutes still moved me toward my goal.'],
    [future, 'I started a puzzle.', 'I will never finish it.', 'I can try one corner and see how it goes.'],
    [all, 'I missed a bus.', 'The whole afternoon is ruined.', 'I can still do one thing on my list.'],
    [future, 'I picked a new recipe.', 'Nobody will enjoy it.', 'I can ask for feedback after dinner.'],
    [all, 'I missed a day of practice.', 'I have to start all over.', 'I can pick up from the last exercise.'],
  ].map(([pattern, situation, automatic_thoughts, balanced_thought]) => ({
    entry_type: 'cbt_standard', situation: '[Fictional demo] ' + situation,
    automatic_thoughts, balanced_thought, cognitive_distortions: [pattern],
  }));
  // Analytics inputs only. These are not progress rows or invented catalog IDs.
  const exercises = [
    { category: 'breathing', completed_count: 4 },
    { category: 'mindfulness', completed_count: 2 },
  ];
  return { moods, journals, exercises };
}
