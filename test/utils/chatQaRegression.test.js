import { findTurnRows } from "../../src/hooks/useChatSendFeedback.js";
import { describe, expect, it, vi } from 'vitest';
import { hideChatSessions } from '../../src/lib/chatDeletion.js';

describe('chat deletion outcomes', () => {
  it('commits only successful ids, preserving failed sessions for retry', async () => {
    const save = vi.fn(id => {
      if (id === 'a') throw new Error('offline');
      if (id === 'b') return Promise.reject(new Error('failed'));
      return Promise.resolve();
    });
    await expect(hideChatSessions(['a', 'b', 'c', 'c'], save)).resolves.toEqual({
      hidden: ['c'], failed: ['a', 'b'],
    });
    expect(save).toHaveBeenCalledTimes(3);
  });
});

describe('reply before send acknowledgement', () => {
  const user = { id: 'u1', role: 'user', content: 'repeat' };
  const reply = { role: 'assistant', metadata: { feedback_finality_verified: true } };
  const turn = { baseline: 2, messageId: 'u2', text: 'repeat' };
  it('keeps waiting through a replay, user echo and partial response', () => {
    const messages = [user, reply, { ...user, id: 'u2' }];
    expect(findTurnRows([user, reply, user, reply], turn).answered).toBeFalsy();
    expect(findTurnRows(messages, turn).answered).toBeFalsy();
    expect(findTurnRows([...messages, { role: 'assistant' }], turn).answered).toBeFalsy();
    expect(findTurnRows([...messages, reply], turn).answered).toBe(true);
    expect(findTurnRows([...messages, reply], { ...turn, messageId: null }).answered).toBe(true);
  });
});
