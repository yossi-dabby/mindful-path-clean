import { expect, it } from 'vitest';
import { thoughtReviewDraft } from '../../src/lib/thoughtReviewDraft';

const member = content => ({ role: 'user', content });
const reply = { role: 'assistant', content: 'בעד המחשבה — זוהי הצעה של קורה.' };
const suggestion = Object.freeze({ situation: 'ביום ראשון נפגשנו', evidence_for: '', evidence_against: null });
const message = 'NOTE-305 ביום ראשון נפגשנו. בעד המחשבה — הפגישה התחילה באיחור. נגדה — נקבעה שעה אחרת.\nמחשבה מאוזנת — נבדוק יחד.';
const review = (source, draft = suggestion) => thoughtReviewDraft(draft, [member(source), reply], 'he');

it('restores the member’s labelled text and matching reference only in the editable Hebrew preview', () => {
  const draft = review(message);
  expect(draft).toEqual({ situation: 'NOTE-305 ביום ראשון נפגשנו', evidence_for: 'הפגישה התחילה באיחור', evidence_against: 'נקבעה שעה אחרת', balanced_thought: 'נבדוק יחד' });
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

const structured = 'NOTE-753829 ביום ראשון Alex לא ענה להודעה שלי. חשבתי שהוא כועס עליי. הרגשתי חרדה 6 מתוך 10 וגם עצב. בעד המחשבה — הוא בדרך כלל עונה מהר. נגדה — הוא אמר שיהיה בפגישה.\nמחשבה מאוזנת — ייתכן שהוא עסוק. הסכמתי לתרגל נשימה במשך 3 דקות. אדע שסיימתי כשאפעיל טיימר ואשלים את שלוש הדקות.';
const invented = { situation: 'לא ענו לי', automatic_thoughts: 'אני לא מסוגל להתמודד עם זה', homework: [] };
it('rebuilds an explicit first-person record even with a contradictory or empty response', () => {
  for (const input of [invented, {}, { ...invented, evidence_for: 'wrong', emotion_ratings: { anxiety: 10 } }]) {
    const original = structured;
    const result = review(original, input);
    expect(result).toEqual({
      situation: 'NOTE-753829 ביום ראשון Alex לא ענה להודעה שלי', automatic_thoughts: 'חשבתי שהוא כועס עליי',
      evidence_for: 'הוא בדרך כלל עונה מהר', evidence_against: 'הוא אמר שיהיה בפגישה',
      balanced_thought: 'ייתכן שהוא עסוק', emotions: ['חרדה', 'עצב'], emotion_ratings: { anxiety: 6 },
      homework: [{ task: 'לתרגל נשימה', duration_minutes: 3, user_committed: true, success_criteria: 'אפעיל טיימר ואשלים את שלוש הדקות' }]
    });
    expect(review(original, result)).toEqual(result);
  }
});
it('recovers English fields from one user message and keeps a genuine zero', () => {
  const source = "ID-84 On Sunday Alex did not reply. I thought he was angry. I felt anxiety 0 out of 10 and sadness. Evidence for: He normally answers quickly. Evidence against: He had a meeting. Balanced thought: He may be busy. I agreed to practice breathing for 3 minutes. I'll know I'm done when the timer rings.";
  expect(thoughtReviewDraft(invented, [reply, member(source)], 'en')).toEqual({
    situation: 'ID-84 On Sunday Alex did not reply', automatic_thoughts: 'I thought he was angry',
    emotions: ['anxiety', 'sadness'], emotion_ratings: { anxiety: 0 }, evidence_for: 'He normally answers quickly',
    evidence_against: 'He had a meeting', balanced_thought: 'He may be busy',
    homework: [{ task: 'Practice breathing', duration_minutes: 3, user_committed: true, success_criteria: 'the timer rings' }]
  });
});
it('does not invent commitments or conflate two different thoughts', () => {
  expect(review(structured + ' התחרטתי.', invented).homework).toEqual([]);
  expect(review(structured + ' חשבתי אחרת.', invented).automatic_thoughts).toBe('');
  expect(review(structured.replace('הסכמתי', 'לא הסכמתי'), invented).homework).toEqual([]);
  expect(review(structured.replace('6 מתוך', '13 מתוך'), invented)).not.toHaveProperty('emotion_ratings');
  expect(review('מקרה. חשבתי שלא אצליח.', invented)).toEqual({ ...invented, automatic_thoughts: 'חשבתי שלא אצליח' });
});

it('preserves all sentences in labelled answers up to the next field', () => {
  const source = 'Situation: My friend cancelled lunch. We had made plans. Automatic thought: Nobody cares about me. I will always be alone. Evidence for: I waited. She did not call. Evidence against: She was ill. She texted later. Balanced thought: This is disappointing. We can reschedule.';
  const result = thoughtReviewDraft({ ...invented, automatic_thoughts: 'Nobody cares about me. I will always be alone' }, [member(source)], 'en');
  expect(result).toMatchObject({
    situation: 'My friend cancelled lunch. We had made plans',
    automatic_thoughts: 'Nobody cares about me. I will always be alone',
    evidence_for: 'I waited. She did not call', evidence_against: 'She was ill. She texted later',
    balanced_thought: 'This is disappointing. We can reschedule'
  });
  const multi = review(structured.replace('עליי.', 'עליי. אולי טעיתי?').replace('בפגישה.', 'בפגישה.\nהוא יחזור בערב.'));
  expect(multi.automatic_thoughts).toBe('חשבתי שהוא כועס עליי. אולי טעיתי?');
  expect(multi.evidence_against).toBe('הוא אמר שיהיה בפגישה.\nהוא יחזור בערב');
});

it('separates unrelated cancellations from an explicit withdrawal of practice', () => {
  const task = 'I agreed to practice breathing for 3 minutes.';
  const en = text => thoughtReviewDraft({ ...invented, homework: [{ task: 'from provider' }] }, [member(text)], 'en').homework;
  expect(en('Situation: My friend cancelled lunch. ' + task)).toMatchObject([{ task: 'Practice breathing', duration_minutes: 3 }]);
  expect(en(task + ' I cancelled lunch.')).toMatchObject([{ task: 'Practice breathing' }]);
  expect(en(task + ' I changed my mind.')).toEqual([]);
  expect(en(task + ' I decided not to practice.')).toEqual([]);
  expect(en('I did not agree to practice breathing.')).toEqual([]);
  expect(review(structured.replace('הוא אמר שיהיה בפגישה', 'ביטלתי את הפגישה')).homework).toMatchObject([{ duration_minutes: 3 }]);
  expect(review(structured + ' ביטלתי את התרגול.').homework).toEqual([]);
  expect(review(structured.replace('הסכמתי', 'לא הסכמתי'), { ...invented, homework: [{ task: 'לתרגל נשימה' }] }).homework).toEqual([]);
});
