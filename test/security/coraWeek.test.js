import { describe, expect, it } from 'vitest';
import { coraDay, coraLesson } from '../../src/components/starterpath/coraWeek.js';
import { availableCaptions, openLibrary } from '../../src/components/video/pilot.js';

describe('Week one with Cora', () => {
  it('stays on the saved day after a same-day refresh and resumes after a gap', () => {
    const path = { current_day: 4, last_completed_date: '2026-12-27' };
    expect(coraDay(path, '2026-12-27')).toBe(3);
    expect(coraDay(path, '2026-12-30')).toBe(4);
    expect(coraDay({ current_day: 7, completed: true })).toBe(8);
    for (const day of [null, 0, '1', 4.25, 8, -1]) expect(coraDay({ current_day: day })).toBeNull();
  });
  it('pairs one localized activity with each day and keeps both bookends optional', () => {
    const languages = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];
    const pages = [undefined, 'Home', 'MoodTracker', 'Journal', 'ThoughtCoach', 'Coach', 'Goals', 'MoodTracker', undefined];
    for (const lang of languages) {
      const titles = new Set();
      pages.forEach((page, i) => {
        const lesson = coraLesson(i, lang);
        expect(lesson).toMatchObject({ locale: lang, id: 'W0' + i, page });
        expect(lesson.title).toBeTruthy();
        titles.add(lesson.title);
        if (page) expect(lesson.tool).toBeTruthy();
        expect(Object.keys(availableCaptions(lesson.id))).toEqual(languages);
      });
      expect(titles.size).toBe(9);
    }
    for (const index of [9, -1, '0', null]) expect(coraLesson(index, 'en')).toBeNull();
    for (const id of ['W0', 'W09', 'W08?auth', 'W00.mp4', ['W00']]) {
      expect(() => openLibrary(new AbortController().signal, id)).toThrow('UNKNOWN_VIDEO');
    }
  });
});
