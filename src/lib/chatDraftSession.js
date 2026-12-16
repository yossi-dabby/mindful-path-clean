/** Session-only drafts. Files use a separate three-entry cache, with no
 * serialization, persistent URLs, network or automatic submission. */
export function createChatDraftSession() {
  let owner = null;
  let generation = 0;
  let activeConversationId = null;
  const drafts = new Map();
  const positions = new Map();
  const media = new Map();
  // Private to this store. Only the composer may explicitly bind its pre-chat
  // draft. Never accept an empty/missing ID as a general media cache key.
  const pending = Symbol('pending-composer');
  const expired = new Set();
  const discard = id => {
    clearTimeout(media.get(id)?.timer);
    media.delete(id);
    expired.delete(id);
  };
  const evict = id => {
    discard(id);
    if (expired.size >= 50) expired.delete(expired.values().next().value);
    expired.add(id);
  };

  const clear = () => {
    for (const id of media.keys()) discard(id);
    expired.clear();
    drafts.clear();
    positions.clear();
    activeConversationId = null;
    owner = null;
    generation += 1;
  };

  return {
    clear,
    setOwner(userId) {
      const nextOwner = userId || null;
      if (owner === nextOwner) return;
      clear();
      owner = nextOwner;
    },
    forUser(userId, { bindComposer = false } = {}) {
      const keyFor = id => bindComposer && id === null ? pending : id;
      const leaseGeneration = generation;
      const valid = () => Boolean(userId && userId === owner && leaseGeneration === generation);
      return {
        active: () => valid() ? activeConversationId : null,
        read: (conversationId) => valid() ? drafts.get(conversationId || null) || '' : '',
        select(conversationId) {
          if (valid()) activeConversationId = conversationId || null;
        },
        write(conversationId, text) {
          if (!valid()) return;
          const key = conversationId || null;
          if (text) drafts.set(key, text);
          else drafts.delete(key);
        },
        file(id) {
          id = keyFor(id);
          if (!valid() || !id) return null;
          const entry = media.get(id);
          if (entry && entry.until <= Date.now()) evict(id);
          return media.get(id)?.file || null;
        },
        fileExpired: id => valid() && expired.has(keyFor(id)),
        setFile(id, file) {
          id = keyFor(id);
          if (!valid() || !id) return;
          discard(id);
          if (!file || !(file.size>0 && file.size<=10*1024*1024)) return;
          if (media.size >= 3) evict(media.keys().next().value);
          const ttl = 600000;
          const timer = setTimeout(()=>evict(id),ttl);
          timer.unref?.();
          media.set(id,{file,timer,until:Date.now()+ttl});
        },
        bindPendingFile(id) {
          if (!valid() || !bindComposer || !id || !media.has(pending)) return;
          const entry = media.get(pending);
          discard(pending);
          if (media.has(id)) return;
          if (entry.until <= Date.now()) { evict(id); return; }
          expired.delete(id);
          entry.timer = setTimeout(() => evict(id), entry.until - Date.now());
          entry.timer.unref?.();
          media.set(id, entry);
        },
        position: (id) => valid() ? positions.get(id) : undefined,
        rememberPosition(id, top, visibleCount) {
          if (!valid() || !id) return;
          if (top == null) positions.delete(id);
          else positions.set(id, { top, visibleCount });
        },
        forget(conversationId) {
          if (!valid()) return;
          discard(keyFor(conversationId));
          drafts.delete(conversationId || null);
          positions.delete(conversationId);
          if (activeConversationId === conversationId) activeConversationId = null;
        },
      };
    },
  };
}

export const chatDraftSession = createChatDraftSession();
export const coachDraftSession = createChatDraftSession();
