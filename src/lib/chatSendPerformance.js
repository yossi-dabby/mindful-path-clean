// Local, opt-in diagnostics. Offsets share the original tap as time zero,
// including time spent waiting behind another turn. Never log the turn itself.
export function createSendTiming(enabled) {
  if (!enabled) return () => {};
  const start = performance.now();
  const offsets = {};
  const milestones = new Set([
    'accepted', 'preview_dom', 'dequeued', 'profile', 'preflight', 'conversation',
    'context', 'upload_start', 'upload_end', 'pdf_start', 'pdf_end', 'post', 'ack', 'first_read', 'first_snapshot', 'final_signal', 'final_snapshot', 'user_dom', 'reply_dom', 'failed',
  ]);
  return (stage) => {
    if (!milestones.has(stage) || stage in offsets) return;
    offsets[stage] = Math.round(performance.now() - start);
    console.debug('[S2Debug] chat-send-ms', { ...offsets });
  };
}

// A final socket update is a hint to read sooner, never a source of visible
// content. Advance at most one timer per send and preserve the recovery horizon
// if the authoritative endpoint has not yet caught up to the socket.
export function createReplyPollScheduler({ timerRef, wakeRef, conversationId, userRowId, isFinal, mark }) {
  let advanced = false;
  let carry = 0;
  return (read, delay, lastAttempt) => {
    const wait = delay + carry;
    carry = 0;
    const due = performance.now() + wait;
    const run = () => {
      if (timerRef.current !== timer) return;
      wakeRef.current = null;
      return read();
    };
    const timer = setTimeout(run, wait);
    timerRef.current = timer;
    wakeRef.current = null;
    if (!userRowId || advanced || lastAttempt) return;

    wakeRef.current = (snapshot) => {
      if (timerRef.current !== timer || snapshot?.id !== conversationId) return;
      const rows = snapshot.messages;
      if (!Array.isArray(rows) || rows.length < 2) return;
      const user = rows[rows.length - 2];
      const reply = rows[rows.length - 1];
      if (user?.role !== 'user' || user.id !== userRowId ||
          reply?.role !== 'assistant' || !isFinal(reply)) return;
      advanced = true;
      carry = Math.max(0, due - performance.now());
      clearTimeout(timer);
      mark('final_signal');
      run();
    };
  };
}
