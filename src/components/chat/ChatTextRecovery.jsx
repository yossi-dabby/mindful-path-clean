import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KeepDraft, RestoreDraft } from '../ui/ReloadDraft';

// The conversation-bound encrypted slot only ever receives unsent plain text.
// Never reopen history or trigger a message send during recovery.
export default function ChatTextRecovery({ listRef, slot, language, text, restore, disabled }) {
  const [offer, setOffer] = useState(() => !text && slot.has());
  const value = useMemo(() => ({ requestId: 'composer', text }), [text]);
  const control = useRef(null);
  const restoring = offer && slot.has();
  const visible = restoring || !!text;
  useLayoutEffect(() => {
    const list = listRef?.current;
    const node = control.current;
    if (!visible || !list || !node || !list.contains(node) || typeof ResizeObserver === 'undefined') return;
    // Follow the control only when the reader was already at the end.
    // Scrolling the page itself would also move the on-screen keyboard.
    let height = 0;
    const observer = new ResizeObserver(() => {
      const next = node.offsetHeight;
      const added = next - height;
      height = next;
      if (added > 0 && list.scrollHeight - list.clientHeight - list.scrollTop <= added + 8) {
        list.scrollTop = list.scrollHeight;
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, listRef]);

  if (!visible) return null;
  return <div ref={control} className="mx-auto w-full max-w-3xl">
    {restoring ? (
      <RestoreDraft slot={slot} language={language} disabled={disabled || !!text} onDiscard={() => setOffer(false)}
        restore={draft => {
          if (draft.requestId !== 'composer' || typeof draft.text !== 'string' || !draft.text.trim()) return false;
          if (!restore(draft.text)) return false;
          setOffer(false);
          return true;
        }} />
    ) : (
      <KeepDraft slot={slot} language={language} value={value} disabled={disabled}
        restored={slot.has()} />
    )}
  </div>;
}
