import { expect, it } from 'vitest';
import { matchCoachTurn } from '../../src/lib/coachTurn.js';

it('matches only the current question and a completed reply after its baseline', () => {
  const user = { role: 'user', id: 'new', content: 'Repeated' };
  const answer = { role: 'assistant', content: 'Full answer' };
  const old = [{ ...user, id: 'old' }, answer];
  const turn = { baseline: 2, text: user.content, messageId: user.id };
  expect(matchCoachTurn(old, turn)).toEqual({});
  expect(matchCoachTurn([...old, ...old], turn)).toEqual({});
  expect(matchCoachTurn([...old, user], turn)).toEqual({ echoed: true, answered: false });
  expect(matchCoachTurn([...old, user, { ...answer, status: 'streaming' }], turn).answered).toBe(false);
  expect(matchCoachTurn([...old, user, answer], turn).answered).toBe(true);
  expect(matchCoachTurn([...old, user, answer], { ...turn, messageId: null }).answered).toBe(true);
});
