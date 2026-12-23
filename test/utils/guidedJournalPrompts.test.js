import { describe, it, expect } from 'vitest';
import { journalQuestions } from '../../src/components/journal/journalQuestions';
import { SUPPORTED_APP_LOCALES } from '../../src/components/i18n/appLocale';

const guided = type => ({ entry_type: type, custom_fields: { prompt_version: 1 } });
describe('built-in journal questions', () => {
  it.each(SUPPORTED_APP_LOCALES)('provides five distinct questions for each guided journal in %s', lang => {
    const prompts = ['gratitude', 'anxiety_log', 'mood_journal'].map(type => journalQuestions(guided(type), lang));
    const values = prompts.flatMap(p => Object.values(p));
    expect(new Set(values).size).toBe(15);
    expect(values.every(q => q.trim().length > 7 && q.endsWith('?'))).toBe(true);
  });
  it('keeps the original labels for older answers, standard CBT and custom templates', () => {
    expect(journalQuestions({ entry_type: 'gratitude' }, 'he')).toBeNull();
    expect(journalQuestions(guided('cbt_standard'), 'he')).toBeNull();
    expect(journalQuestions({ ...guided('gratitude'), template_id: 'personal' }, 'he')).toBeNull();
    expect(journalQuestions(guided('unknown'), 'he')).toBeNull();
  });
});
