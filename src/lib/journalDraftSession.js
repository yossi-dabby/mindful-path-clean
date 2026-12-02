import { createChatDraftSession } from './chatDraftSession.js';

// Reuse the authenticated-session isolation and stale-writer protection.
// Drafts never enter browser storage, backups, or another account's session.
export const journalDraftSession = createChatDraftSession();

export function readJournalDraft(lease, key) {
  try {
    const draft = JSON.parse(lease.read(key));
    return draft && typeof draft.formData === 'object' && draft.formData
      ? { ...draft, step: Math.max(1, Math.min(5, Number(draft.step) || 1)) }
      : null;
  } catch { return null; }
}

export function clearSavedJournalDraft(lease, key, submittedData, requestId) {
  const current = readJournalDraft(lease, key);
  if (requestId && current?.writeOperation?.requestId !== requestId) return;
  // A late server response must not erase edits made after this submission.
  if (current && JSON.stringify(current.formData) === JSON.stringify(submittedData)) lease.forget(key);
}
