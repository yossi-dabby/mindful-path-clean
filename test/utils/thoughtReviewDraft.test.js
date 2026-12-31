import { expect, it } from 'vitest';
import { thoughtReviewDraft } from '../../src/lib/thoughtReviewDraft';

const member = content => ({ role: 'user', content });
const reply = { role: 'assistant', content: 'בעד המחשבה — זוהי הצעה של קורה.' };
const suggestion = Object.freeze({ situation: 'ביום ראשון נפגשנו', evidence_for: '', evidence_against: null });
const message = 'NOTE-305 ביום ראשון נפגשנו. בעד המחשבה — הפגישה התחילה באיחור. נגדה — נקבעה שעה אחרת.\nמחשבה מאוזנת — נבדוק יחד.';
const review = (source, draft = suggestion) => thoughtReviewDraft(draft, [member(source), reply], 'he');

it('restores the member’s labelled text and matching reference only in the editable Hebrew preview', () => {
  const draft = review(message);
  expect(draft).toEqual({ situation: 'NOTE-305 ביום ראשון נפגשנו', evidence_for: 'הפגישה התחילה באיחור', evidence_against: 'נקבעה שעה אחרת' });
  expect(review(message, draft)).toEqual(draft);
  expect(suggestion.evidence_for).toBe('');
});

it('never replaces an existing field, and respects Hebrew labels with colons and separate lines', () => {
  const draft = review('ראיות תומכות: הגיעה תשובה\nראיות נגד המחשבה: הטלפון היה כבוי',
    { ...suggestion, evidence_for: 'תיאור קיים' });
  expect(draft).toEqual({ ...suggestion, evidence_for: 'תיאור קיים', evidence_against: 'הטלפון היה כבוי' });
});

it.each([
  'בעד המחשבה — הראשונה. בעד המחשבה — האחרת.',
  'האם יש ראיות בעד המחשבה — לא ברור.',
  'בעד המחשבה — טקסט, נגדה — טקסט הפוך.',
  'בעד המחשבה — <b>דוגמה</b>',
  'בעד המחשבה — ',
  'בעד המחשבה — ' + 'א'.repeat(301),
  'בדרך כלל עונים לי מהר.',
])('skips ambiguous or unlabeled evidence %#', text => {
  expect(review(text)).toEqual(suggestion);
});

it.each([
  [reply],
  [member(message), member('תיקון מאוחר יותר')],
  [{ ...member(message), file_urls: ['file'] }],
  [{ ...member(message), metadata: { attachment: {} } }],
  [{ ...member(message), attachment: {} }],
].map(turns => [turns]))('does not import suggestions, other turns or attachments %#', turns => {
  expect(thoughtReviewDraft(suggestion, turns, 'he')).toEqual(suggestion);
});

it('does not copy unrelated identifiers or change an empty or non-Hebrew preview', () => {
  expect(review('REF-74 ביום אחר הלכנו').situation).toBe(suggestion.situation);
  expect(review('USER@example.invalid ביום ראשון נפגשנו').situation).toBe(suggestion.situation);
  expect(review(message, {})).toEqual({});
  expect(thoughtReviewDraft(suggestion, [member(message)], 'en')).toEqual(suggestion);
});
