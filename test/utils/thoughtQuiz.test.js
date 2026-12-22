import { describe, expect, it, vi } from 'vitest';
import { translations } from '../../src/components/i18n/translations';
import { applyMindGamesTranslations } from '../../src/components/i18n/translationsBuilder';
import { thoughtQuizItems, thoughtQuizItemsAdvanced } from '../../src/components/experiential_games/mindGamesContent';
import { completionFor, createRound, scoreRound } from '../../src/components/experiential_games/thoughtQuizRound';

const languages = ['en', 'he', 'es', 'fr', 'de', 'it', 'pt'];
const resources = applyMindGamesTranslations(translations);

describe('Thought Quiz', () => {
  it.each(languages)('resolves the 17 keyed items without fallback in %s', (lang) => {
    const translated = resources[lang].translation;
    const strings = translated.mind_games.thought_quiz;
    for (const key of ['question','score','next_question','ask','correct','answer','results','finished','summary','takeaway','again','saving','saved','error','difficulty']) {
      expect(strings[key]?.trim(), key).toBeTruthy();
    }
    for (const question of [...thoughtQuizItems, ...thoughtQuizItemsAdvanced]) {
      const resolve = key => key.split('.').reduce((obj, property) => obj?.[property], translated);
      const options = question.optionKeys.map(resolve);
      expect(resolve(question.promptKey)?.trim(), question.id).toBeTruthy();
      expect(resolve(question.explanationKey)?.trim(), question.id).toBeTruthy();
      expect(options.every(text => text?.trim()), question.id).toBe(true);
      expect(new Set(options).size).toBe(4);
      expect(options[question.correctIndex]).toBeTruthy();
      if (lang !== 'en') {
        const en = question.promptKey.split('.').reduce((obj, key) => obj[key], resources.en.translation);
        expect(resolve(question.promptKey)).not.toBe(en);
      }
    }
  });

  it('keeps the answer key separate from translated strings and display order', () => {
    expect(thoughtQuizItems.map(q => q.correctIndex)).toEqual([0,1,0,0,0,0,0,2,0,0,0,2]);
    expect(thoughtQuizItemsAdvanced.map(q => q.correctIndex)).toEqual([0,1,0,0,0]);
    const he = resources.he.translation.mind_games.content.thought_quiz;
    expect(he.items[1].options[thoughtQuizItems[1].correctIndex]).toBe('קריאת מחשבות');
    expect(he.advanced[1].options[thoughtQuizItemsAdvanced[1].correctIndex]).toMatch(/קריאת מחשבות/);
  });

  it.each(['beginner','intermediate','advanced'])('finishes %s in five unique questions and scores the final answer', level => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
    try {
      const round = createRound(level);
      expect(round.questions).toHaveLength(5);
      expect(new Set(round.questions.map(q => q.id)).size).toBe(5);
      for (const [i, q] of round.questions.entries()) {
        expect(completionFor(round, 'Quiz')).toBeNull();
        expect([...q.order].sort()).toEqual([0,1,2,3]);
        round.answers.push(i === 0 ? (q.correctIndex + 1) % 4 : q.correctIndex);
      }
      clock.mockReturnValue(19000);
      expect(scoreRound(round)).toBe(4);
      expect(completionFor(round, 'Quiz')).toEqual({
        game: { id: 'thought_quiz', slug: 'thought-quiz', title: 'Quiz' },
        completed: true, attempts: 5, success_rate: 80, difficulty_level: level, durationSeconds: 18,
      });
    } finally {
      clock.mockRestore();
    }
  });
});
