import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  practiceLocale, practiceLocales, practiceExerciseId, practiceLinks, readPracticeReview,
} from '../../src/components/forms/practiceReviewPack.js';

const exerciseSource = readFileSync('src/components/exercises/exercisesData.js', 'utf8');
const translations = readFileSync('src/components/i18n/translations.jsx', 'utf8');

describe('private self-guided practice pack', () => {
  it('uses the selected locale without an implicit English fallback', () => {
    expect(practiceLocales).toEqual(['he', 'en', 'es', 'fr', 'de', 'it', 'pt']);
    for (const tag of practiceLocales) {
      expect(practiceLocale(tag.toUpperCase() + '-XX')).toBe(tag);
      expect(translations.split('  ' + tag + ': {\n    translation: {')[1].slice(0, 140))
        .toContain('practice_review: {');
    }
    for (const value of ['ar', 'xx', '', null, {}, '__proto__']) expect(practiceLocale(value)).toBeNull();
  });

  it.each([
    ['solve', 'local-stress-problem-solving', 'Chat'],
    ['listen', 'local-relationship-active-listening', 'Chat'],
    ['enjoy', 'local-behavioral-activity-scheduling', 'Coach'],
    ['values', 'local-behavioral-values-action', 'Coach'],
  ])('opens the built-in exercise for %s without any answer data', (topic, id, agent) => {
    const links = practiceLinks(topic);
    expect(links).toEqual({ agent, page: 'Exercises', state: { practiceTopic: topic } });
    expect(practiceExerciseId(links.state.practiceTopic)).toBe(id);
    expect(exerciseSource).toContain("id: '" + id + "'");
  });

  it('limits goal topics to existing pages and never routes unknown input', () => {
    expect(practiceLinks('start')).toEqual({ page: 'GoalCoach', agent: 'Coach', state: undefined });
    expect(practiceLinks('time')).toEqual({ page: 'Goals', agent: 'Coach', state: undefined });
    for (const value of ['constructor', 'toString', 'local-stress-problem-solving', 'video', null, {}]) {
      expect(practiceExerciseId(value)).toBeNull();
      expect(practiceLinks(value)).toBeNull();
    }
  });

  it('rejects oversized files before reading them', async () => {
    const file = { size: 1024 * 1024, text: vi.fn() };
    await expect(readPracticeReview(file)).rejects.toThrow('INVALID_PRACTICE_REVIEW');
    expect(file.text).not.toHaveBeenCalled();
  });

  it('rejects foreign, modified and ambiguous content without rendering HTML', async () => {
    const part = '<script id="mp-practice" type="application/json">{"version":"MP-SP-01"}</script>';
    for (const text of ['<html></html>', part, part + part, part.slice(0, -11)]) {
      await expect(readPracticeReview({ size: text.length, text: async () => text }))
        .rejects.toThrow('INVALID_PRACTICE_REVIEW');
    }
  });
});
