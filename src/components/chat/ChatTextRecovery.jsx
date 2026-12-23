import React, { useMemo, useState } from 'react';
import { KeepDraft, RestoreDraft } from '../ui/ReloadDraft';

// The conversation-bound encrypted slot only ever receives unsent plain text.
// Never reopen history or trigger a message send during recovery.
export default function ChatTextRecovery({ slot, language, text, restore, disabled }) {
  const [offer, setOffer] = useState(() => !text && slot.has());
  const value = useMemo(() => ({ requestId: 'composer', text }), [text]);
  if (offer && slot.has()) {
    return <RestoreDraft slot={slot} language={language} disabled={disabled || !!text} onDiscard={() => setOffer(false)}
      restore={draft => {
        if (draft.requestId !== 'composer' || typeof draft.text !== 'string' || !draft.text.trim()) return false;
        if (!restore(draft.text)) return false;
        setOffer(false);
        return true;
      }} />;
  }
  if (!text) return null;
  return <KeepDraft slot={slot} language={language} value={value} disabled={disabled}
    restored={slot.has()} />;
}
