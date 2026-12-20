import de from './de.js';
import en from './en.js';
import es from './es.js';
import fr from './fr.js';
import he from './he.js';
import it from './it.js';
import pt from './pt.js';

const guides = { he, en, es, fr, de, it, pt };
export const guideIds = ['time', 'enjoy', 'listen', 'values', 'cue', 'adjust', 'routine', 'direction', 'strengths', 'screen', 'alternatives', 'balance', 'enough', 'kindness', 'control', 'repair', 'request', 'decline', 'pause', 'feedback', 'feelings', 'overload', 'disappointment', 'winddown'];

export function guideCards(language) {
  return guideIds.map(id => ({ id, ...guides[language][id] }));
}

// Reuse the short task's manual Coach handoff and validation labels.
// The questions and examples belong to the selected topic alone.
export function guideCopy(card, { required, chat, openChat, paste }) {
  return {
    required, chat, openChat, paste,
    heading: card.title, one: card.title, two: '', sub: [card.goal, card.tip].filter(Boolean).join(' '),
    exampleNote: card.exampleNote,
    guideId: card.id, prompts: card.steps,
    ...(card.summary ? { summary: card.summary, success: card.success } : {}),
  };
}
