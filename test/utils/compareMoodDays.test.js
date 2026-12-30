import { describe, expect, it } from 'vitest';
import { compareMoodDays } from '../../src/lib/compareMoodDays.js';
const days = (n, mood) => Array.from({ length: n }, () => ({ mood }));
describe('comparison across two complete sets of recorded days', () => {
  it.each([0, 1, 7, 8, 13])('has no trend after %i days', n => {
    expect(compareMoodDays(days(n, 3))).toBeNull();
  });
  it.each([[2, 'declining'], [3, 'stable'], [4, 'improving'], [NaN, null]])('compares recent %s', (mood, expected) => {
    expect(compareMoodDays([...days(10, 3), ...days(7, mood)])).toBe(expected);
  });
});
