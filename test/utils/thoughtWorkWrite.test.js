import { describe, expect, it, vi } from 'vitest';
import { thoughtReviewDraft } from '../../src/lib/thoughtReviewDraft.js';
import { buildThoughtRecordHtml } from '../../src/components/journal/journalExportHtml.js';
import { applyChatStage2UiTranslations } from '../../src/components/i18n/chatStage2UiTranslations.js';
import { thoughtWorkSave } from '../../src/lib/thoughtWorkWrite.js';

function fixture() {
  const data = { situation: 'A situation', emotions: ['sad'], emotion_ratings: { anxiety: 2 } };
  const extract = vi.fn(async () => ({ data: { success: true, data } }));
  const journal = { create: vi.fn(async row => ({ ...row, id: 'a' })), filter: vi.fn(), update: vi.fn() };
  const active = vi.fn(() => true);
  const offer = thoughtWorkSave({ ownerId: 'owner', conversationId: 'chat', extract, journal, active });
  return { offer, extract, journal, active, data, save: () => offer.run(() => {}) };
}

describe('A single thought work save offer', () => {
  it.each([503, 504])('reconciles a lost %s acknowledgement with the original owner and operation', async status => {
    const { save, journal, extract } = fixture();
    journal.create.mockRejectedValueOnce({ status });
    await expect(save()).rejects.toMatchObject({ status });
    const req = journal.create.mock.calls[0][0].client_request_id;
    expect(req).toBeTruthy();
    journal.filter.mockResolvedValueOnce([{ id: 'wrong', created_by_id: 'other', client_request_id: req }]);
    await expect(save()).rejects.toMatchObject({ code: 'JOURNAL_SAVE_UNCONFIRMED' });
    journal.filter.mockResolvedValueOnce([{ id: 'saved', created_by_id: 'owner', client_request_id: req }]);
    await save();
    expect(journal.filter).toHaveBeenCalledWith({ created_by_id: 'owner', client_request_id: req });
    expect(extract).toHaveBeenCalledTimes(1);
    expect(journal.create).toHaveBeenCalledTimes(1);
    expect(journal.update).not.toHaveBeenCalled();
  });
  it('stops on incomplete extraction and allows recovery without writing placeholders', async () => {
    const { save, journal, extract } = fixture();
    extract.mockResolvedValueOnce({ data: { success: false } }).mockResolvedValueOnce({ data: { success: true, data: { situation: ' ' } } });
    await expect(save()).rejects.toThrow();
    await expect(save()).rejects.toThrow();
    expect(journal.create).not.toHaveBeenCalled();
    await Promise.all([save(), save()]);
    expect(journal.create).toHaveBeenCalledTimes(1);
  });
  it.each([0, 2])('keeps anxiety %s separate from global intensity', async anxiety => {
    const { save, journal, data } = fixture();
    data.emotion_ratings.anxiety = anxiety;
    await save();
    const row = journal.create.mock.calls[0][0];
    expect(row.emotion_ratings.anxiety).toBe(anxiety);
    expect(row).not.toHaveProperty('emotion_intensity');
  });
  it('does not start a write if the user leaves during extraction', async () => {
    const { save, journal, active } = fixture();
    const result = save();
    active.mockReturnValue(false);
    await expect(result).rejects.toThrow();
    expect(journal.create).not.toHaveBeenCalled();
  });
});

it('prepares one editable draft without creating a journal entry and commits only approved text', async () => {
  const { offer, extract, journal } = fixture();
  const [draft] = await Promise.all([offer.preview(), offer.preview()]);
  expect(extract).toHaveBeenCalledTimes(1);
  expect(journal.create).not.toHaveBeenCalled();
  const save = () => offer.run(() => {}, { ...draft, situation: 'My revision' });
  await Promise.all([save(), save()]);
  expect(journal.create).toHaveBeenCalledTimes(1);
  expect(journal.create.mock.calls[0][0].situation).toBe('My revision');
  expect(extract).toHaveBeenCalledTimes(1);
});

it('supports manual entry after extraction fails without saving blank drafts', async () => {
  const { offer, extract, journal } = fixture();
  extract.mockRejectedValueOnce(new Error('offline'));
  await expect(offer.preview()).rejects.toThrow();
  await expect(offer.run(() => {}, { situation: '  ' })).rejects.toThrow();
  expect(journal.create).not.toHaveBeenCalled();
  await offer.run(() => {}, { situation: 'Entered manually' });
  expect(journal.create).toHaveBeenCalledTimes(1);
  expect(extract).toHaveBeenCalledTimes(1);
});

describe('reviewed overall intensity', () => {
  const user = content => ({ role: 'user', content });
  const model = { situation: 'Practice', emotion_intensity: 9 };
  it.each([
    ['he', 'עוצמת הרגש 3 מתוך 10', 3], ['he', 'עוצמה כללית: 1/10', 1],
    ['en', 'Overall emotion intensity: 10/10', 10], ['en', 'General intensity 4 out of 10.', 4]
  ])('prefills only the explicit member score in %s (%s)', (locale, content, expected) => {
    expect(thoughtReviewDraft(model, [user(content)], locale).emotion_intensity).toBe(expected);
    expect(model.emotion_intensity).toBe(9);
  });
  it.each([
    'הרגשתי חרדה 3 מתוך 10', 'עוצמת הרגש 0/10', 'עוצמת הרגש 11', 'עוצמה כללית: 3.5',
    'אולי עוצמת הרגש 3 מתוך 10', 'עוצמת הרגש 3/10?', 'עוצמת הרגש 3 מתוך 5',
    'עוצמה כללית 2. עוצמה כללית 7.', 'עוצמת הרגש 3/10. חזרתי בי.', 'תרגלתי 3 דקות'
  ])('does not suggest a general score from %s', content => {
    const reply = { role: 'assistant', content: 'עוצמת הרגש 8/10' };
    expect(thoughtReviewDraft(model, [user(content), reply], 'he')).not.toHaveProperty('emotion_intensity');
  });
  it('ignores files, multiple incidents and unreviewed extractor data', async () => {
    const turn = user('Intensity: 2/10');
    for (const messages of [[turn, user('Other event')], [{ ...turn, attachment: {} }], []]) {
      expect(thoughtReviewDraft(model, messages, 'en')).not.toHaveProperty('emotion_intensity');
    }
    const { data, save, journal } = fixture();
    data.emotion_intensity = 7;
    await save();
    expect(journal.create.mock.calls[0][0]).not.toHaveProperty('emotion_intensity');
  });
  it.each([undefined, null, '', '3', 0, -1, 3.5, 11, NaN, true])('omits missing or invalid input %s', async value => {
    const { offer, data, journal } = fixture();
    await offer.run(() => {}, { ...data, emotion_intensity: value });
    expect(journal.create.mock.calls[0][0]).not.toHaveProperty('emotion_intensity');
  });
  it.each([1, 3, 10])('saves approved %s once, alongside zero anxiety, and exports both after reload', async score => {
    const { offer, journal } = fixture();
    const draft = thoughtReviewDraft(model, [user('הרגשתי חרדה 0 מתוך 10. עוצמת הרגש הכללית 8 מתוך 10.')], 'he');
    expect(draft.emotion_intensity).toBe(8);
    const submit = () => offer.run(() => {}, { ...draft, emotion_intensity: score });
    await Promise.all([submit(), submit()]);
    expect(journal.create).toHaveBeenCalledOnce();
    const row = JSON.parse(JSON.stringify(journal.create.mock.calls[0][0]));
    expect(row).toMatchObject({ emotion_intensity: score, emotion_ratings: { anxiety: 0 } });
    const html = buildThoughtRecordHtml(row, { locale: 'he', dir: 'rtl', generatedAt: 0,
      t: (key, opts) => key + '=' + (opts?.value ?? '') });
    expect(html).toContain('journal_ui.pdf.initial_intensity=' + score);
    expect(html).toContain('journal_ui.cards.anxiety_rating=0');
    expect(html).not.toContain('journal_ui.pdf.after_intensity');
  });
  it('distinguishes the two optional ratings in every supported language', () => {
    const dictionaries = Object.fromEntries(['he','en','es','fr','de','it','pt'].map(lang => [lang, { translation: {} }]));
    applyChatStage2UiTranslations(dictionaries);
    for (const { translation: { chat_stage2: labels } } of Object.values(dictionaries)) {
      expect(labels.intensity).toContain('1–10');
      expect(labels.anxiety).toContain('0–10');
    }
  });
});
