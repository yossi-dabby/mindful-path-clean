// Only a response following the new user row can complete this turn.
// A hydrated opener or an older identical question does not count.
export function matchCoachTurn(rows, turn) {
  const user = rows.findIndex((row, index) => {
    if (index < turn.baseline || row?.role !== 'user') return false;
    return turn.messageId && row.id
      ? row.id === turn.messageId
      : row.content?.trim() === turn.text.trim();
  });
  if (user < 0) return {};
  const reply = rows[user + 1];
  return {
    echoed: true,
    answered: reply?.role === 'assistant' && !!reply.content?.trim?.() &&
      (!reply.status || ['done', 'complete', 'completed', 'final', 'success'].includes(reply.status)),
  };
}
