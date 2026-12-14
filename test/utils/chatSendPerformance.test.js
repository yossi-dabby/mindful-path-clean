import { afterEach, describe, expect, it, vi } from 'vitest';
import { createReplyPollScheduler, createSendTiming } from '../../src/lib/chatSendPerformance.js';
import { findTurnRows } from '../../src/hooks/useChatSendFeedback.js';
import { translations } from '../../src/components/i18n/translations.jsx';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('local send feedback', () => {
  it('distinguishes queued and repeated text, and waits for a verified final reply', () => {
    const user = { role: 'user', content: 'same' };
    const turn = { text: 'same' };
    expect(findTurnRows([user], turn)).toEqual({});
    turn.baseline = 1;
    expect(findTurnRows([user], turn)).toEqual({});
    expect(findTurnRows([user, { ...user, content: 'unrelated' }], turn)).toEqual({});
    const reply = { role: 'assistant', metadata: { feedback_finality_verified: false } };
    expect(findTurnRows([user, user, reply], turn)).toEqual({ echoed: true, answered: false });
    reply.metadata.feedback_finality_verified = true;
    expect(findTurnRows([user, user, reply], turn).answered).toBe(true);
    expect(findTurnRows([user, { ...user, content: 'normalized', id: 'u2' }], {
      ...turn, messageId: 'u2',
    }).echoed).toBe(true);
  });

  it('provides a distinct pending label in all supported languages', () => {
    for (const language of ['en', 'he', 'es', 'fr', 'de', 'it', 'pt']) {
      const delivery = translations[language].translation.chat.delivery;
      expect(delivery.pending).toBeTruthy();
      expect(delivery.pending).not.toEqual(delivery.sent);
    }
  });

  it('only emits allowlisted elapsed numbers once per milestone when opted in', () => {
    vi.useFakeTimers();
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    createSendTiming(false)('profile');
    expect(debug).not.toHaveBeenCalled();
    const mark = createSendTiming(true);
    mark('private text');
    vi.advanceTimersByTime(11);
    mark('preview_dom');
    vi.advanceTimersByTime(600);
    mark('preview_dom');
    mark('ack');
    expect(debug.mock.calls).toEqual([
      ['[S2Debug] chat-send-ms', { preview_dom: 11 }],
      ['[S2Debug] chat-send-ms', { preview_dom: 11, ack: 611 }],
    ]);
  });
});

function setup(userRowId = 'sent') {
  vi.useFakeTimers();
  const timerRef = { current: null };
  const wakeRef = { current: null };
  const read = vi.fn();
  const schedule = createReplyPollScheduler({
    timerRef, wakeRef, conversationId: 'thread', userRowId,
    isFinal: row => row.status === 'final', mark: vi.fn(),
  });
  return { timerRef, wakeRef, read, schedule };
}

const user = { role: 'user', id: 'sent' };
const reply = { role: 'assistant', status: 'final' };
const signal = { id: 'thread', messages: [user, reply] };

describe('socket hints for authoritative polling', () => {
  it('advances one read without adding a request or shortening subsequent recovery', () => {
    const { wakeRef, schedule, read } = setup();
    schedule(read, 500, false);
    vi.advanceTimersByTime(100);
    wakeRef.current(signal);
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith();
    expect(wakeRef.current).toBeNull();
    schedule(read, 1000, false);
    expect(wakeRef.current).toBeNull();
    vi.advanceTimersByTime(1399);
    expect(read).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('ignores partial, unrelated, cancelled and no-receipt signals', () => {
    const { timerRef, wakeRef, read, schedule } = setup();
    schedule(read, 500, false);
    wakeRef.current({ ...signal, id: 'another' });
    wakeRef.current({ ...signal, messages: [user, { ...reply, status: 'streaming' }] });
    wakeRef.current({ ...signal, messages: [{ ...user, id: 'older' }, reply] });
    expect(read).not.toHaveBeenCalled();
    clearTimeout(timerRef.current);
    timerRef.current = null;
    wakeRef.current(signal);
    vi.advanceTimersByTime(500);
    expect(read).not.toHaveBeenCalled();
    const uncorrelated = setup(null);
    uncorrelated.schedule(read, 500, false);
    expect(uncorrelated.wakeRef.current).toBeNull();
    vi.advanceTimersByTime(500);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
