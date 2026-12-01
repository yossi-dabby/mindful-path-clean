import { describe, it, expect } from 'vitest';
import { analyticsWindow, calculatePersonalAnalytics, personalAnalyticsCsv } from '../../src/lib/personalAnalytics.js';
import { mergeExerciseProgress } from '../../src/lib/exerciseProgress.js';
import { isPremiumSubscription } from '../../src/components/subscription/subscriptionReadiness.js';
import { getAnalyticsCopy } from '../../src/components/analytics/analyticsCopy.js';

const window = { start: '2026-11-02', end: '2026-12-01' };
const calculate = input => calculatePersonalAnalytics({ window, ...input });
describe('personal analytics from saved records', () => {
  it('keeps empty averages unknown rather than inventing neutral ratings', () => {
    const result = calculate({});
    expect(result.averageMood).toBeNull(); expect(result.bestDays).toEqual([]);
    expect(result.moodTrends).toEqual([]); expect(result.shift.before).toBeNull(); expect(result.shift.count).toBe(0);
  });
  it('uses exactly 30 calendar days across year and leap boundaries', () => {
    expect(analyticsWindow(new Date(2026, 0, 1))).toEqual({ start: '2025-12-03', end: '2026-01-01' });
    expect(analyticsWindow(new Date(2024, 2, 1))).toEqual({ start: '2024-02-01', end: '2024-03-01' });
  });
  it('excludes stale, future, invalid dates and invalid mood values', () => {
    const dates = ['2026-11-01', '2026-12-02', '2026-11-31', 'invalid', null];
    const result = calculate({ moods: [...dates.map(date => ({ date, mood: 'good' })), { date: '2026-12-01', mood: 'unknown' }, { date: '2026-11-02', mood: 'low' }] });
    expect(result.moodTrends).toEqual([{ date: '2026-11-02', mood: 2, energy: null }]);
  });
  it('averages duplicate daily observations without counting extra days', () => {
    const result = calculate({ moods: [
      { date: '2026-11-02', mood: 'excellent', energy_level: 'high' },
      { date: '2026-11-02', mood: 'very_low' },
      { date: '2026-11-03', mood: 'good', energy_level: 'unknown' },
    ] });
    expect(result.averageMood).toBe(3.5); expect(result.recordedDays).toBe(2);
    expect(result.moodTrends[0]).toEqual({ date: '2026-11-02', mood: 3, energy: 4 });
    expect(result.moodTrends[1].energy).toBeNull(); expect(result.bestDays).toEqual([]);
  });
  it('reports tied best weekdays only after repeated dates', () => {
    const result = calculate({ moods: ['2026-11-02', '2026-11-09', '2026-11-03', '2026-11-10'].map(date => ({ date, mood: 'good' })) });
    expect(result.bestDays).toEqual([1, 2]);
  });
  it('pairs ratings within one journal and includes worsening without calling it improvement', () => {
    const result = calculate({ journals: [
      { emotion_intensity: 3, outcome_emotion_intensity: 7 },
      { emotion_intensity: 9 }, { outcome_emotion_intensity: 1 },
      { emotion_intensity: '7', outcome_emotion_intensity: 3 },
      { emotion_intensity: 11, outcome_emotion_intensity: 3 },
    ] });
    expect(result.shift).toEqual({ count: 1, before: 3, after: 7, change: 4 });
  });
  it('counts a thought pattern once per journal and handles malformed arrays', () => {
    const result = calculate({ journals: [{ cognitive_distortions: ['All or nothing', 'All or nothing', '', null] }, { cognitive_distortions: 'bad shape' }, { cognitive_distortions: ['All or nothing'] }] });
    expect(result.distortionData).toEqual([{ name: 'All or nothing', value: 2 }]);
  });
  it('ignores catalog completion totals and uses only saved personal progress', () => {
    const exercises = mergeExerciseProgress([{ id: '1', category: 'breathing', completed_count: 1000 }, { id: '2', category: 'mindfulness', completed_count: 999 }], [{ exercise_id: '1', completed_count: 3 }]);
    expect(calculate({ exercises }).exerciseChartData).toEqual([{ name: 'breathing', value: 3 }]);
  });
  it('does not invent completions from negative or invalid values', () => {
    expect(calculate({ exercises: [-2, 0, NaN, '4', 2.5].map(completed_count => ({ completed_count })) }).exerciseChartData).toEqual([]);
  });
  it('exports actual summaries, neutralizes spreadsheet formulas and excludes journal text', () => {
    const result = calculate({ journals: [{ situation: 'private journal text', cognitive_distortions: ['=HYPERLINK("evil")', 'רגש, מחשבה'] }] });
    const csv = personalAnalyticsCsv(result);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=HYPERLINK"); expect(csv).toContain('רגש, מחשבה');
    expect(csv).not.toContain('private journal text'); expect(csv).toContain('journal_latest_50');
  });
  it.each(['en', 'he', 'es', 'fr', 'de', 'it', 'pt'])('has complete honest analytics copy in %s', locale => {
    const copy = getAnalyticsCopy(locale);
    expect(Object.keys(copy).sort()).toEqual(Object.keys(getAnalyticsCopy('en')).sort());
    expect(Object.values(copy).every(value => typeof value === 'string' && value.length)).toBe(true);
  });
});

describe('subscription clock boundary', () => {
  const now = Date.parse('2026-12-01T12:00:00Z');
  const subscription = { status: 'active', plan_type: 'premium', entitlement_active: true, current_period_end: '2026-12-01T12:00:00Z' };
  it('closes access exactly at expiry even if the last server status is active', () => {
    expect(isPremiumSubscription(subscription, now - 1)).toBe(true);
    expect(isPremiumSubscription(subscription, now)).toBe(false);
    expect(isPremiumSubscription(subscription, now + 1)).toBe(false);
  });
  it('rejects malformed expiry and expired trial/grace periods', () => {
    expect(isPremiumSubscription({ ...subscription, current_period_end: 'invalid' }, now)).toBe(false);
    expect(isPremiumSubscription({ ...subscription, status: 'trial', trial_end: '2026-11-30T12:00:00Z' }, now)).toBe(false);
    expect(isPremiumSubscription({ ...subscription, status: 'grace_period' }, now)).toBe(false);
  });
  it.each(['cancelled', 'expired', 'past_due', 'paused'])('blocks %s even before the stored end', status => {
    expect(isPremiumSubscription({ ...subscription, status }, now - 1)).toBe(false);
  });
});
