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

const completedMessage = 'NOTE-87125: ליד Alex הרגשתי חרדה 6 מתוך 10. המחשבה המאוזנת היא שאפשר להתמודד בהדרגה, וביצעתי נשימה מאוזנת במשך 3 דקות.';
const wrongTask = { task: 'נשימה מאוזנת', duration_minutes: 3, user_committed: true };
const wrongRecord = { situation: 'להיות ליד Alex.', homework: [wrongTask] };

it('keeps the reference and completed action even if the model inferred a new commitment', () => {
  const draft = review(completedMessage, wrongRecord);
  expect(draft.situation).toBe('NOTE-87125: להיות ליד Alex.');
  expect(draft.automatic_thoughts).toBeUndefined();
  expect(draft.homework).toEqual([{ ...wrongTask, user_committed: false, completed: true }]);
  expect(review(completedMessage, draft)).toEqual(draft);
  expect(wrongTask.user_committed).toBe(true);
  expect(review(completedMessage, { situation: 'אירוע שונה לגמרי' }).situation).toBe('אירוע שונה לגמרי');
});

it.each([
  'הוצע לי לתרגל נשימה מאוזנת במשך 3 דקות.',
  'אני מתכוון לתרגל נשימה מאוזנת במשך 3 דקות.',
  'לא ביצעתי נשימה מאוזנת במשך 3 דקות.',
  'האם התחייבתי לתרגל נשימה במשך 3 דקות?',
  'אם התחייבתי לתרגל נשימה במשך 3 דקות, מה לעשות?',
  'I was offered breathing for 3 minutes.', 'I did not practice breathing for 3 minutes.',
  'I will practice breathing if I can for 3 minutes.', 'I practiced breathing for 3 minutes?',
])('does not assume a decision or completion for %s', source => {
  expect(review(source, { ...wrongRecord, homework: [{ ...wrongTask, completed: true }] }).homework)
    .toEqual([{ ...wrongTask, user_committed: false }]);
});

it('keeps suggestions editable but unconfirmed for assistant text, attachments, other locales and ambiguous turns', () => {
  const turn = member('התחייבתי לתרגל נשימה במשך 3 דקות.');
  for (const turns of [[reply], [{ ...turn, attachment: {} }], [turn, member('התחרטתי.')], [member('הצעה'), { ...turn, role: 'assistant' }]]) {
    expect(thoughtReviewDraft(wrongRecord, turns, 'he').homework).toEqual([{ ...wrongTask, user_committed: false }]);
  }
  expect(thoughtReviewDraft(wrongRecord, [member('Proposition')], 'fr').homework[0].user_committed).toBe(false);
});

it('distinguishes an explicit decision from a completed action without mixing the two', () => {
  expect(review('התחייבתי לתרגל נשימה במשך 4 דקות.', wrongRecord).homework)
    .toEqual([{ task: 'לתרגל נשימה', duration_minutes: 4, user_committed: true, success_criteria: null }]);
  expect(thoughtReviewDraft(wrongRecord, [member('I practiced breathing for 5 minutes.')], 'en').homework)
    .toEqual([{ task: 'breathing', duration_minutes: 5, user_committed: false, completed: true }]);
  expect(review('תרגלתי נשימה במשך 4 דקות. הסכמתי לתרגל הליכה במשך 5 דקות.', wrongRecord).homework[0].user_committed).toBe(false);
  expect(review('התחייבתי לתרגל הליכה במשך 3 דקות. התחרטתי.', wrongRecord).homework).toEqual([]);
});

it('does not invent minutes, override multiple tasks or require a provider for a short labelled scene', () => {
  const source = 'NOTE-8300: בחדר עם Alex הרגשתי שמחה. כבר ביצעתי תרגול נשימה.';
  const result = review(source, {});
  expect(result.situation).toBe('NOTE-8300: בחדר עם Alex');
  expect(result.homework).toEqual([{ task: 'תרגול נשימה', completed: true, user_committed: false }]);
  const multiple = review(source, { situation: 'בחדר עם Alex', homework: [wrongTask, { task: 'הליכה' }] });
  expect(multiple.homework.map(item => item.task)).toEqual(['נשימה מאוזנת', 'הליכה']);
  expect(multiple.homework.every(item => !item.user_committed)).toBe(true);
  expect(review('הסכמתי לתרגל נשימה.', wrongRecord).homework[0]).not.toHaveProperty('duration_minutes');
});

it('keeps a mixed-script reference across a translated short scene only with a matching name', () => {
  const source = 'NOTE-4102: ליד Rowan הרגשתי עצב. ביצעתי תרגול נשימה במשך 3 דקות.';
  const draft = situation => review(source, { situation }).situation;
  expect(draft('Being with Rowan')).toBe('NOTE-4102: Being with Rowan');
  expect(draft('With Rowan.')).toBe('NOTE-4102: With Rowan.');
  expect(draft('Talking to Rowana')).toBe('Talking to Rowana');
  expect(draft('With Max')).toBe('With Max');
  expect(draft('NOTE-4102: Being with Rowan')).toBe('NOTE-4102: Being with Rowan');
});

it.each([
  ['en', 'I did no breathing exercise.'],
  ['en', 'I practiced no breathing for 3 minutes.'],
  ['en', 'I did none of the breathing exercises.'],
  ['en', 'I will practice no breathing exercises.'],
  ['he', 'לא ביצעתי שום תרגיל נשימה.'],
])('does not preselect a decision for negative descriptions in %s: %s', (locale, sentence) => {
  const draft = thoughtReviewDraft(wrongRecord, [member(sentence)], locale);
  expect(draft.homework.every(task => !task.user_committed && !task.completed)).toBe(true);
});

it.each([
  ['en', 'I practiced breathing for 3 minutes. I will not practice tomorrow.', 'breathing'],
  ['en', 'I practiced breathing for 3 minutes. I agreed to practice walking for 5 minutes. I changed my mind.', 'breathing'],
  ['he', 'תרגלתי נשימה במשך 3 דקות. לא אתרגל מחר.', 'נשימה'],
  ['he', 'ביצעתי נשימה במשך 3 דקות. התחייבתי לתרגל הליכה במשך 5 דקות. התחרטתי.', 'נשימה'],
])('keeps a completed action when future practice is declined in %s: %s', (locale, sentence, task) => {
  const draft = thoughtReviewDraft(wrongRecord, [member(sentence)], locale);
  expect(draft.homework).toEqual([{ task, duration_minutes: 3, completed: true, user_committed: false }]);
});

it.each([
  ['ליד Alex', 'ליד אלכס.'],
  ['בפגישה עם Daniel', 'בפגישה עם דניאל'],
  ['מול Dana', 'מול דנה.'],
])('keeps the member spelling and reference for a matching Hebrew rendering of %s', (original, situation) => {
  const input = 'REF-853112: ' + original + ' הרגשתי חרדה 6 מתוך 10. הוצע לי לתרגל נשימה במשך 3 דקות. עדיין לא החלטתי.';
  const homework = [{ task: 'נשימה', user_committed: false, duration_minutes: 3 }];
  const draft = review(input, { situation, homework });
  expect(draft.situation).toBe('REF-853112: ' + original);
  expect(draft.homework).toEqual(homework);
  expect(review(input, draft)).toEqual(draft);
});

it.each([
  'ליד דני.', 'ליד אלכסה', 'ליד אלכס ודנה', 'ליד אלכס במשרד', 'מול אלכס',
  'ליד אלי', 'ליד אלכסון', 'REF-3281: ליד אלכס', 'ליד אלכס. זה אירוע אחר.',
])('does not transfer a reference to a different or ambiguous description: %s', situation => {
  expect(review(completedMessage, { situation }).situation).toBe(situation);
});

it('preserves the original name without adding or duplicating a label', () => {
  const source = 'ליד Alex הרגשתי חרדה 6 מתוך 10.';
  expect(review(source, { situation: 'ליד אלכס.' }).situation).toBe('ליד Alex');
  expect(review(completedMessage, { situation: 'NOTE-87125: ליד אלכס.' }).situation).toBe('NOTE-87125: ליד Alex');
  expect(review('בפגישה עם Alex הרגשתי עצב.', { situation: 'בפגישה עם דנה' }).situation).toBe('בפגישה עם דנה');
  expect(review('NOTE-720: בפגישה עם Alex הרגשתי עצב.', { situation: 'בפגישה עם דנה' }).situation).toBe('בפגישה עם דנה');
  const sourceWithFile = { ...member(completedMessage), file_urls: ['file'] };
  const record = { situation: 'ליד אלכס.' };
  expect(thoughtReviewDraft(record, [sourceWithFile], 'he')).toEqual(record);
  expect(thoughtReviewDraft(record, [member(completedMessage), member('תיקון')], 'he')).toEqual(record);
});
