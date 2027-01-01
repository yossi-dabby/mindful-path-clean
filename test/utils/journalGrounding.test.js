import { expect, it } from 'vitest';
import { cases, evaluate } from '../helpers/journalCases';
import { thoughtReviewDraft as review } from '../../src/lib/thoughtReviewDraft';

it.each(cases)('recovers the specified member fields, $group %#', c => {
  expect(evaluate(c, review)).toEqual([]);
});

it.each([
  ['I waited.', 'Overall intensity: 6/10.', 'Overall intensity was 7/10.'],
  ['I waited.', 'Maybe my overall intensity is 6/10.'],
  ['I waited.', 'I cooked.', 'Overall intensity: 4/10.'],
  ['האם זה נכון?', 'עוצמת הרגש הייתה 4/10.'],
  ['אירוע אחר בעיר.', 'עוצמה כללית 6/10.'],
  ['מצאתי חניה.', 'הרגשתי חרדה 5/10.'],
].map(texts => [texts]))('abstains on ambiguous replies %#', texts => {
  const messages = texts.map(content => ({ role: 'user', content }));
  expect(review({ emotion_intensity: 7 }, messages, 'he').emotion_intensity).toBeUndefined();
});
it('preserves an explicit reference, and separates a correction from a practice duration', () => {
  const content = 'TX-507 Alex הגיע — באיחור. חשבתי שאפסיד. נגדה — יש זמן. עוצמה כללית 4/10. תיקון, עוצמת הרגש שלי היא 8/10. התחייבתי לתרגל נשימה במשך 2 דקות.';
  expect(review({}, [{ role: 'user', content }], 'he')).toMatchObject({
    situation: 'TX-507 Alex הגיע — באיחור', automatic_thoughts: 'חשבתי שאפסיד', emotion_intensity: 8,
    homework: [{ duration_minutes: 2, user_committed: true }]
  });
});
it('never copies a claim out of a negation or from an attachment', () => {
  const model = { situation: 'At work', automatic_thoughts: 'I failed' };
  expect(review(model, [{ role: 'user', content: 'It is not true that I failed.' }], 'en').automatic_thoughts).toBeUndefined();
  expect(review(model, [{ role: 'user', content: 'I failed', attachment: {} }], 'en').automatic_thoughts).toBeUndefined();
});
it('keeps one labelled conversation separate from a later incident or withdrawal', () => {
  const inputs = ['Situation: Alex arrived.', 'I thought it was too late.',
    'Evidence for: The doors were closed.', 'Evidence against: The bell rang.',
    'I agreed to practice breathing for 8 minutes.'];
  const draft = texts => review({ situation: 'Arrival' }, texts.flatMap(content => [
    { role: 'user', content }, { role: 'assistant', content: 'I thought something else.' }
  ]), 'en');
  expect(draft(inputs)).toMatchObject({
    situation: 'Alex arrived', automatic_thoughts: 'I thought it was too late',
    evidence_for: 'The doors were closed', evidence_against: 'The bell rang',
    homework: [{ user_committed: true, duration_minutes: 8 }]
  });
  for (const later of ['I changed my mind.', 'Situation: I got home.', 'I thought otherwise.']) {
    expect(draft([...inputs, later]).homework).toBeUndefined();
  }
});
it.each([
  'I will practice walking unless it rains.', 'I will practice walking. I take that back.',
  'התחייבתי לתרגל נשימה בתנאי שאספיק.', 'הסכמתי לתרגל הליכה. אני חוזרת בי.'
])('keeps conditional or withdrawn actions out of commitments %#', content => {
  const draft = review({ situation: 'Test' }, [{ role: 'user', content }], 'he');
  expect(draft.homework?.some(item => item.user_committed)).toBeFalsy();
});

it.each([
  'I will practice breathing. Actually, I won’t.',
  'הסכמתי לתרגל נשימה. בעצם לא.',
  'I will practice breathing. I decided against it.',
  'התחייבתי לתרגל נשימה. ביטלתי את ההתחייבות.',
  'התחייבתי לתרגל הליכה. לא אעשה את זה.',
  'I agreed to practice walking. I will not do that.'
])('clears a direct reversal after agreeing to practice %#', content => {
  const model = { situation:'Test', homework:[{ task:'Suggestion', user_committed:true }] };
  expect(review(model, [{ role:'user', content }], 'he').homework).toEqual([]);
});
it.each(['I cancelled a meeting.', 'No one answered.', 'Actually, I won’t travel.'])('keeps a commitment after unrelated text %#', later => {
  const content = 'I will practice breathing. ' + later;
  expect(review({situation:'Test'}, [{role:'user',content}], 'en').homework).toMatchObject([{user_committed:true}]);
});
