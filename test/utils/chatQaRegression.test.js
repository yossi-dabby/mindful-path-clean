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
