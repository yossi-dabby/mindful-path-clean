import { expect, it } from 'vitest';
import { firstWeekSummary, resumeJourney } from '../../src/lib/practiceSummary.js';

const progress = {
  id: 'record', created_by_id: 'a', journey_id: 'j', journey_title: 'Old language',
  total_steps: 6, completed_steps: [{ step_index: 0 }, { step_index: 0 }], status: 'in_progress',
};
const catalog = [{ id: 'j', title: 'Localized', steps: [{}] }];

it('derives the title and unique-step percentage from the same journey as the detail page', () => {
  expect(resumeJourney([progress], catalog, 'a')).toEqual({ id: 'j', title: 'Localized', progressId: 'record', percent: 17 });
  expect(resumeJourney([progress], [], 'a')).toBeNull();
  expect(resumeJourney([progress], catalog, 'b')).toBeNull();
  expect(resumeJourney([progress], [{ ...catalog[0], is_active: false }], 'a')).toBeNull();
  expect(resumeJourney([{ ...progress, status: 'paused' }], catalog, 'a')).toBeNull();
  expect(resumeJourney([progress, { ...progress, id: 'new', updated_date: '2026-01-02', status: 'completed' }], catalog, 'a')).toBeNull();
});

const first = '2026-10-24';
const today = '2026-10-31';
const row = { exercise_id: 'e', completed_count: 1, total_time_practiced: 8.6, last_completed: '2026-10-26T12:00:00Z' };

it('uses a closed first week and real, unique local dates, never lifetime totals across weeks', () => {
  expect(firstWeekSummary([row], first, '2026-10-30')).toBeNull();
  expect(firstWeekSummary([row], first, '2026-11-07')).toBeNull();
  expect(firstWeekSummary([], first, today)).toBeNull();
  expect(firstWeekSummary([row, row], first, today, [first, first, '2026-10-26'])).toEqual({ days: 2, minutes: 8 });
  expect(firstWeekSummary([{ ...row, completed_count: 2 }], first, today)).toEqual({ days: 1, minutes: 0 });
  expect(firstWeekSummary([{ ...row, completed_count: 2, completion_history: [
    { sequence: 1, completed_at: '2026-10-20T12:00:00Z' },
  ] }], first, today)).toEqual({ days: 1, minutes: 0 });
  expect(firstWeekSummary([{ ...row, last_completed: '2026-10-31T12:00:00Z' }], first, today)).toBeNull();
});
