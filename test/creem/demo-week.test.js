import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { demoWeek } from '../../scripts/creem-test/demo-week.mjs';
import { calculatePersonalAnalytics } from '../../src/lib/personalAnalytics.js';
import { exampleWeek, premiumExample } from '../../server/introduction/premium-example.mjs';

it('reproduces the public fictional report using the private analytics calculation', () => {
  const sample = demoWeek('2027-01-02');
  const report = calculatePersonalAnalytics({ ...sample, window: { start: '2026-12-04', end: '2027-01-02' } });
  expect(report.recordedDays).toBe(7);
  expect(report.moodTrends[0].date).toBe('2026-12-27');
  expect(report.moodTrends.at(-1).date).toBe('2027-01-02');
  expect(report.moodTrends.map(day => day.mood)).toEqual(exampleWeek);
  expect(report.moodTrends.map(day => day.energy)).toEqual([4, 3, 2, 3, 5, 4, 4]);
  const tour = premiumExample('en', 'Day', 'Pricing', text => text);
  for (const [i, day] of report.moodTrends.entries()) {
    expect(tour).toContain('Day ' + (i+1) + '</th><td><bdi>' + day.mood + '/5</bdi></td><td><bdi>' + day.energy + '/5</bdi>');
  }
  expect(report.distortionData).toEqual([
    { name: 'All-or-Nothing Thinking', value: 3 }, { name: 'Fortune Telling', value: 2 },
  ]);
  expect(report.exerciseChartData).toEqual([
    { name: 'breathing', value: 4 }, { name: 'mindfulness', value: 2 },
  ]);
});

it('uses only fictional, account-independent mood and journal fields', () => {
  const { moods, journals } = demoWeek('2028-03-01');
  expect(moods[5].date).toBe('2028-02-29');
  for (const [entity, records] of [['MoodEntry', moods], ['ThoughtJournal', journals]]) {
    const schema = JSON.parse(readFileSync('base44/entities/' + entity + '.jsonc', 'utf8'));
    for (const record of records) {
      expect(record.notes ?? record.situation).toMatch(/^\[Fictional demo\]/);
      for (const required of schema.required) expect(record).toHaveProperty(required);
      for (const [name, value] of Object.entries(record)) {
        expect(Object.hasOwn(schema.properties, name)).toBe(true);
        if (schema.properties[name].enum) expect(schema.properties[name].enum).toContain(value);
      }
    }
  }
});

it.each(['2026-02-29', '', '2026-12-28T00:00:00Z', undefined])('rejects invalid dates %#', day => {
  expect(() => demoWeek(day)).toThrow();
});
