import { thoughtQuizItems, thoughtQuizItemsAdvanced } from './mindGamesContent';

export const ROUND_SIZE = 5;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Keep the original answer indices. The translated text and display order
// must never decide which answer earns a point.
export function createRound(difficulty) {
  const bank = difficulty === 'advanced' ? thoughtQuizItemsAdvanced : thoughtQuizItems;
  return {
    difficulty,
    startedAt: Date.now(),
    questions: shuffle(bank).slice(0, ROUND_SIZE).map(item => ({
      ...item,
      order: shuffle(item.optionKeys.map((_, i) => i)),
    })),
    answers: [],
  };
}

export function scoreRound(round) {
  return round.answers.filter((choice, i) => choice === round.questions[i].correctIndex).length;
}

export function completionFor(round, title) {
  const count = round.answers.length;
  if (count !== round.questions.length) return null;
  return {
    game: { id: 'thought_quiz', slug: 'thought-quiz', title },
    completed: true,
    durationSeconds: Math.max(0, Math.round((Date.now() - round.startedAt) / 1000)),
    difficulty_level: round.difficulty,
    success_rate: Math.round(100 * scoreRound(round) / count),
    attempts: count,
  };
}
