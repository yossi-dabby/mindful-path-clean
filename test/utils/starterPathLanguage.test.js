import { describe, expect, it } from 'vitest';
import { localizedExercise, localizedTakeaway, savedTakeaways, starterLanguageInstruction } from '../../src/lib/starterPathLanguage.js';

const original = {
  introduction: 'היום נבחר רגע קטן.',
  main_prompt: 'מה הרגשתם?',
  guidance: 'אפשר לכתוב בקצרה.',
  example: 'הרגשתי הקלה.',
};

describe('starter path exercise language', () => {
  it('uses the actual display language and keeps correct, personalized content', () => {
    expect(starterLanguageInstruction('he-IL')).toContain('Hebrew (עברית)');
    expect(localizedExercise(original, 'he', 1)).toBe(original);
    expect(localizedTakeaway('נסו זאת שוב מחר.', 'he', 1)).toBe('נסו זאת שוב מחר.');
    const en = { introduction: 'Think.', main_prompt: 'What came up?', guidance: 'Take your time.' };
    expect(localizedExercise(en, 'en', 1)).toBe(en);
    expect(localizedTakeaway('Keep going.', 'en', 1)).toBe('Keep going.');
  });
  it.each(Object.keys(original))('blocks English even when only %s switches language', field => {
    const mixed = { ...original, [field]: 'היום ננסה. Notice what comes up.' };
    expect(localizedExercise(mixed, 'he-IL', 2).introduction).toContain('מחשבה חולפת');
  });
  it('has a complete Hebrew fallback and takeaway for every day, with no extra model call', () => {
    const questions = new Set();
    for (let day = 1; day <= 7; day++) {
      const task = localizedExercise({ introduction: 'Today', main_prompt: 'Task', guidance: 'Tip' }, 'he', day);
      for (const key of ['introduction', 'main_prompt', 'guidance', 'example']) {
        expect(task[key]).toMatch(/[א-ת]/);
        expect(task[key]).not.toMatch(/[A-Za-z]/);
      }
      expect(localizedTakeaway('Think about this.', 'he', day)).toMatch(/^[^a-z]+$/i);
      questions.add(task.main_prompt);
    }
    expect(questions.size).toBe(7);
    expect(() => localizedExercise({}, 'he', 1)).toThrow('STARTER_EXERCISE_UNAVAILABLE');
  });
});

describe('plain-language starter takeaways', () => {
  const tool = JSON.stringify({ type: 'function', arguments: { text: 'hidden sample' } });
  it.each(['en', 'he', 'es', 'fr', 'de', 'it', 'pt'])('keeps technical output out of all seven days in %s', locale => {
    const days = new Set();
    for (let day = 1; day <= 7; day++) {
      const fallback = localizedTakeaway(null, locale, day);
      expect(fallback).toMatch(locale === 'he' ? /[א-ת]/ : /[a-z]/i);
      expect(fallback).not.toMatch(/hidden sample|function|[{}]/);
      days.add(fallback);
      for (const value of [tool, JSON.parse(tool), [tool], 'Result ' + tool, JSON.stringify(tool),
        '~~~json\n' + tool + '\n~~~', '{"type":"function"', '[{"text":"sample"}]', 'null', '   ', 'x'.repeat(501)]) {
        expect(localizedTakeaway(value, locale, day)).toBe(fallback);
      }
    }
    expect(days.size).toBe(7);
  });
  it('keeps real prose and rejects Hebrew-only JSON as well', () => {
    expect(localizedTakeaway('  Notice the thought you had.  ', 'en-US', 1)).toBe('Notice the thought you had.');
    expect(localizedTakeaway('{"טקסט":"דוגמה"}', 'he-IL', 1)).toBe(localizedTakeaway(null, 'he', 1));
  });
});

describe('previous starter path takeaways', () => {
  it('preserves one original sentence per completed day, across languages and a JSON round trip', () => {
    const exercises = { takeaways: {} };
    const expected = {};
    for (const [index, locale] of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'].entries()) {
      const day = index + 1;
      exercises[day] = 'Exercise response';
      const text = localizedTakeaway(null, locale, day);
      exercises.takeaways[day] = { text, locale, ignored: 'extra metadata' };
      expect(savedTakeaways(exercises, day - 1)).toEqual(expected);
      expected[day] = { text, locale };
      expect(savedTakeaways(JSON.parse(JSON.stringify(exercises)), day)).toEqual(expected);
    }
  });

  it('ignores invalid, unpaired and out-of-range entries without inventing history for older paths', () => {
    const valid = { text: 'Pause and notice the feeling.', locale: 'en' };
    expect(savedTakeaways(undefined, 7)).toEqual({});
    expect(savedTakeaways({ 1: 'old response' }, 1)).toEqual({});
    expect(savedTakeaways({ 1: 'response', takeaways: [null, valid] }, 1)).toEqual({});
    const data = {
      1: 'a', 2: 'b', 3: 'c', 4: 'd', 5: 'e', 6: '  ', 8: 'future',
      takeaways: {
        1: valid, 2: { ...valid, text: '{"type":"function"}' }, 3: { ...valid, locale: 'he' },
        4: { ...valid, text: 'x'.repeat(501) }, 5: { ...valid, locale: 'invalid' },
        6: valid, 7: valid, 8: valid
      }
    };
    expect(savedTakeaways(data, 8)).toEqual({ 1: valid });
  });
});
