import { expect, it, vi } from 'vitest';
import { nextDailyAction, toolMatches } from '../../src/lib/dailyNavigation';
import { ux } from '../../src/lib/uxCopy';

vi.mock('@/components/i18n/appLocale', () => import('../../src/components/i18n/appLocale.js'));
it.each([
  [false, false, false, 'checkin'],
  [true, false, false, 'action'],
  [true, true, false, null],
  [false, true, false, 'checkin'],
  [true, false, true, null],
])('selects one available daily step %#', (checked, done, loading, expected) => {
  expect(nextDailyAction(checked, done, loading)).toBe(expected);
});

it.each(['he', 'en', 'fr', 'es', 'pt', 'it', 'de'])('uses distinct localized choices in %s', locale => {
  const copy = ['week','exercise','journey','nextAction','findTool','noTools'].map(key => ux(locale,key));
  expect(new Set(copy).size).toBe(6);
  expect(copy.every(Boolean)).toBe(true);
  if (locale !== 'en') expect(copy[4]).not.toBe(ux('en','findTool'));
});

it('matches multiple literal words and ignores accents and niqqud', () => {
  expect(toolMatches('  séAnce   matin ','Séance','Le matin')).toBe(true);
  expect(toolMatches('מַסָּע היום','מסע','להתחיל היום')).toBe(true);
  expect(toolMatches('.*','מסע','להתחיל היום')).toBe(false);
});
