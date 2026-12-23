import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reloadSlot } from '../lib/reloadDraft.js';
import { chatDraftSession } from '../lib/chatDraftSession.js';

/** The auth-bound page remounts when its user changes. Writes are synchronous so
 * navigation immediately after typing cannot outrun a persistence effect.
 */
export function useChatDraft(userId, restoredConversationId = null) {
  const session = useMemo(() => chatDraftSession.forUser(userId, { bindComposer: true }), [userId]);
  // Keep the epoch-bound slots with the composer. A late callback after
  // sign-out must never acquire a lease on a subsequent sign-in.
  const slots = useMemo(() => new Map(), [userId]);
  const slotFor = useCallback(id => {
    const kind = id ? 'chat:thread:' + encodeURIComponent(id) : 'chat:new';
    if (!slots.has(kind)) slots.set(kind, reloadSlot(userId, kind));
    return slots.get(kind);
  }, [slots, userId]);
  const [currentConversationId, setConversationState] = useState(
    () => restoredConversationId || session.active(),
  );
  const conversationRef = useRef(currentConversationId);
  const [inputMessage, setInputState] = useState(() => session.read(currentConversationId));
  const inputMessageRef = useRef(inputMessage);

  useEffect(() => {
    session.select(currentConversationId);
  }, [session, currentConversationId]);

  const setInputMessage = useCallback((value) => {
    const next = typeof value === 'function' ? value(inputMessageRef.current) : value;
    inputMessageRef.current = next;
    if (!next) slotFor(conversationRef.current).clear();
    session.write(conversationRef.current, next);
    setInputState(next);
  }, [session, slotFor]);

  const setCurrentConversationId = useCallback((value, { carryDraft = false } = {}) => {
    const next = typeof value === 'function' ? value(conversationRef.current) : value;
    if (next === conversationRef.current) return;
    const draft = carryDraft ? inputMessageRef.current : session.read(next);
    if (carryDraft) {
      if (conversationRef.current === null && next) session.bindPendingFile(next);
      slotFor(conversationRef.current).clear();
      session.write(conversationRef.current, '');
      session.write(next, draft);
    }
    conversationRef.current = next;
    session.select(next);
    inputMessageRef.current = draft;
    setInputState(draft);
    setConversationState(next);
  }, [session, slotFor]);

  return {
    // Async sends and draft writes must see the same selection, even if React
    // renders the previous state once more before committing a new session.
    currentConversationId, currentConversationIdRef: conversationRef, setCurrentConversationId,
    inputMessage, inputMessageRef, setInputMessage,
    reloadDraft: slotFor(currentConversationId),
    forgetConversationDraft: useCallback(id => {
      slotFor(id).clear();
      session.forget(id);
    }, [slotFor, session]),
    conversationMemory: session,
  };
}
