import { createContext, useLayoutEffect, useRef, useState } from 'react';

export const ChatAttachmentPreview = createContext(null);

// Only newly committed user rows can replace a preview. The same question
// may already occur in history or be waiting in the FIFO a second time.
export function findTurnRows(messages, turn) {
  if (turn.baseline == null) return {};
  const user = messages.findIndex((row, index) => {
    if (index < turn.baseline || row?.role !== 'user') return false;
    if (turn.messageId && row.id) return row.id === turn.messageId;
    if (turn.file && row.metadata?.attachment?.name !== turn.file.name) return false;
    return typeof row.content === 'string' && row.content.trim() === turn.text.trim();
  });
  if (user < 0) return {};
  const reply = messages[user + 1];
  return {
    echoed: true,
    answered: reply?.role === 'assistant' && reply.metadata?.feedback_finality_verified === true,
  };
}

// A presentation-only outbox. It never participates in the safety pipeline,
// message counts, conversation cache, transcripts, or assistant context.
export function useChatSendFeedback({ conversationId, messages, isLoading, enabled, listRef, memory }) {
  const serial = useRef(0);
  const [turns, setTurns] = useState([]);
  const preflight = useRef(null);
  // One recent local File, never a signed URL. Discard it on navigation,
  // blocked chat, replacement or expiry, even when the resolver is offline.
  const [bridge, bridgeAttachment] = useState(null);
  const attachmentPreview = enabled && bridge?.conversationId === conversationId ? bridge : null;
  useLayoutEffect(() => {
    if (!bridge) return;
    if (!attachmentPreview) {
      bridgeAttachment(null);
      return;
    }
    const timer = setTimeout(() => bridgeAttachment(null), 60000);
    return () => clearTimeout(timer);
  }, [bridge, attachmentPreview]);
  const clear = () => {
    preflight.current = null;
    bridgeAttachment(null);
    setTurns([]);
  };
  const remove = (turn) => {
    if (turn) setTurns(previous => previous.filter(item => item.key !== turn.key));
  };
  const update = (turn, patch) => {
    if (turn) setTurns(previous => previous.map(item =>
      item.key === turn.key ? { ...item, ...patch } : item));
  };
  const accept = (text, mark, file = null) => {
    const turn = { key: ++serial.current, conversationId, text, mark, file };
    mark('accepted');
    setTurns(previous => [...previous, turn]);
    return turn;
  };
  const bindCreatedConversation = (id) => {
    setTurns(previous => previous.map(item =>
      item.conversationId == null ? { ...item, conversationId: id } : item));
  };

  // Leaving during the asynchronous check cancels dispatch. Preserve the
  // interrupted text only in its original in-memory draft, never auto-send it.
  useLayoutEffect(() => () => {
    const turn = preflight.current;
    if (turn && turn.conversationId === conversationId && !memory.read(conversationId)) {
      memory.write(conversationId, turn.text);
      if (turn.file && !memory.file?.(conversationId)) memory.setFile?.(conversationId,turn.file);
    }
    if (turn?.conversationId === conversationId) preflight.current = null;
  }, [conversationId, memory]);

  const previews = [];
  const resolved = [];
  for (const turn of turns) {
    if (turn.conversationId !== conversationId || !enabled) continue;
    const { echoed, answered } = findTurnRows(messages, turn);
    if (!echoed) previews.push(turn);
    if (echoed) resolved.push({ turn, answered });
  }

  useLayoutEffect(() => {
    const finished = new Set();
    for (const { turn, answered } of resolved) {
      turn.mark('user_dom');
      if (answered) {
        turn.mark('reply_dom');
        finished.add(turn.key);
      }
    }
    for (const turn of turns) {
      if (turn.conversationId !== conversationId || !enabled || (turn.saved && !isLoading)) {
        finished.add(turn.key);
      }
    }
    if (finished.size) setTurns(previous => previous.filter(item => !finished.has(item.key)));
  }, [turns, conversationId, enabled, isLoading, messages]);

  const latest = previews.at(-1);
  useLayoutEffect(() => {
    if (!latest) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
    latest.mark('preview_dom');
  }, [latest?.key, listRef]);

  return { bridgeAttachment, attachmentPreview, accept, update, remove, clear, preflight, previews, bindCreatedConversation };
}
