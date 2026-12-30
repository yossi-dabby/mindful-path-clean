import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { journalLabels, applyJournalUiTranslations } from '../../src/components/i18n/journalUiTranslations';

const source = readFileSync(new URL('../../base44/functions/extractThoughtWorkData/entry.ts', import.meta.url), 'utf8');
const names = { en:'English', he:'Hebrew', es:'Spanish', fr:'French', de:'German', it:'Italian', pt:'Portuguese' };
const translation = applyJournalUiTranslations(Object.fromEntries(Object.keys(names).map(code => [code, { translation: {} }])));
async function request(locale, situation, user = { id:'synthetic' }) {
  let handler;
  const invoke = vi.fn(async () => ({ situation, homework: [] }));
  new Function('Deno', 'createClientFromRequest', source.replace(/^import .*;/, ''))(
    { serve: fn => { handler = fn; } },
    () => ({ auth: { me: async () => user }, integrations: { Core: { InvokeLLM: invoke } } })
  );
  const response = await handler({ json: async () => ({ locale, conversation_messages: [
    { role: 'system', content: 'hidden-instruction' }, { role: 'user', content: 'דוגמה לבדיקה' }
  ] }) });
  return { invoke, body: await response.json(), status: response.status };
}

it.each(Object.entries(names))('requests all values in %s and round trips known emotions', async (locale, language) => {
  const { invoke, body } = await request(locale, 'דוגמה עם Alex');
  expect(body.data.situation).toBe('דוגמה עם Alex');
  const { prompt } = invoke.mock.calls[0][0];
  expect(prompt).toContain('Write every user-visible value in ' + language);
  expect(prompt).toContain('דוגמה לבדיקה');
  expect(prompt).not.toContain('hidden-instruction');
  const labels = Object.values(translation[locale].translation.journal_ui.taxonomy.emotions);
  const canonical = Object.values(translation.en.translation.journal_ui.taxonomy.emotions);
  expect(journalLabels(canonical, locale)).toEqual(labels);
  expect(journalLabels(labels, 'en')).toEqual(canonical);
});
it('does not pass an untrusted locale to the model or invoke it when signed out', async () => {
  const { invoke } = await request('override-instructions', 'Test');
  expect(invoke.mock.calls[0][0].prompt).not.toContain('override-instructions');
  const guest = await request('he', '', null);
  expect(guest.status).toBe(401);
  expect(guest.invoke).not.toHaveBeenCalled();
});
it('returns the editable fallback for a wholly English summary of Hebrew text without a second call', async () => {
  const { invoke, body } = await request('he', 'This was a synthetic test');
  expect(body).toEqual({ success:false, data:null });
  expect(invoke).toHaveBeenCalledTimes(1);
});
it('keeps custom text literal and never synthesizes keys from Hebrew or unknown tags', () => {
  expect(journalLabels(['anxiety','חרדה','Journal Ui.Taxonomy.Emotions', 'journal_ui.taxonomy.emotions.sad',
    'לחץ קל', 'Some feeling', null, {}, 'כעס קל', 'stressed'], 'he-IL'))
    .toEqual(['חרדה','עצב','לחץ קל','Some feeling','כעס קל','לחוץ/ה']);
  expect(journalLabels(['Mind Reading','פרשנות אישית'], 'he','distortions')).toEqual(['קריאת מחשבות','פרשנות אישית']);
});
