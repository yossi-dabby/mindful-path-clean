import { expect, it } from 'vitest';
import { inConversation, requireConversation } from '../../src/lib/conversationScope.js';
import { readCrossSessionContinuity } from '../../src/lib/crossSessionContinuity.js';
import { workdayLimits, reviewWorkday } from '../../src/lib/workdayReview.js';

const plan = '09:00–10:00 עבודה עמוקה\n10:00–10:30 משימות קטנות\n10:30–11:00 פגישות\n11:00–11:30 משימות קטנות\n11:30–17:00 פגישות';
const copy = 'העתק את לוח יום העבודה';
const request = copy + ' בשעות 09:00–17:00';
const focus = 'לקבוע חלון ריכוז אחד ביום של 25–45 דקות';
const batch = 'לרכז את כל המשימות הקטנות בפרק זמן יחיד.';
const limits = content => workdayLimits({ role: 'assistant', content }, copy);
it('separates copied tasks from explicit day bounds', () => {
  for (const prefix of ['', '- ', '1. ', '• ']) {
    expect(reviewWorkday(plan, null, copy + '\n' + prefix + plan)).toEqual([]);
  }
  expect(reviewWorkday(plan, null, 'היום יש פגישה בשעות 09:00–10:00')).toEqual([]);
  expect(reviewWorkday(plan.replace('17:00','17:10'), null, request)).toEqual(['bounds']);
  expect(reviewWorkday(plan.replace('10:00–','10:05–'), null, copy + '\n' + plan)).toEqual(['gap']);
});
it.each([[focus,['focus']], [batch,['batch']], [focus+' '+batch,['focus','batch']]])('recognizes %s', (phrase, expected) => {
  expect(reviewWorkday(plan, limits(phrase), request)).toEqual(expected);
});
it.each([25,40,45])('allows a valid %i minute focus block', n => {
  const fixed = plan.replaceAll('10:00', '09:' + n).replace('11:30 משימות קטנות','11:30 פגישה');
  expect(reviewWorkday(fixed,limits(focus+' '+batch), request)).toEqual([]);
});
it('rejects old or mixed replies, including mismatched agents', () => {
  const old = { id:'A', agent_name:'cbt_therapist', messages:[{conversation_id:'A'}] };
  expect(inConversation(old,'A')).toBe(true);
  expect(inConversation(old,'B')).toBe(false);
  expect(inConversation({...old,id:'B'},'B')).toBe(false);
  expect(inConversation(old,'A','coach')).toBe(false);
  expect(inConversation({id:'A',agent_name:'ai_coach'},'A','coach')).toBe(true);
  expect(inConversation({agent_name:'ai_coach'},'A','chat',true)).toBe(false);
  expect(inConversation({},'A','chat',true)).toBe(true);
  expect(() => requireConversation({},'A')).toThrow();
});
it('ignores unrelated and malformed prior memory instead of quoting it', async () => {
  const list = async () => [{memory_type:'coach',content:'canary'}, {memory_type:'therapist_session',content:'invalid'}];
  expect(await readCrossSessionContinuity({CompanionMemory:{list}})).toBeNull();
});
