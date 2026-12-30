import { newJournalWrite, saveJournalEntry } from './journalWrite.js';

// One explicit save offer owns its request ID and the exact content sent.
// Never re-extract the conversation after an uncertain network response.
export function thoughtWorkSave({ ownerId, conversationId, messages, extract, journal, active, operation = newJournalWrite() }) {
  let data, entry, pending;
  async function save(progress) {
    if (!ownerId || !conversationId || !active()) throw new Error('Inactive conversation');
    if (!entry) {
      progress('extracting');
      const result = await extract({ conversation_messages: messages });
      data = result?.data?.success && result.data.data;
      if (typeof data?.situation !== 'string' || !data.situation.trim()) {
        throw new Error('Incomplete thought record');
      }
      // The extractor rates anxiety (0–10), not overall intensity (1–10).
      entry = {
        entry_type: 'cbt_standard', situation: data.situation.trim(),
        automatic_thoughts: data.automatic_thoughts || '', emotions: data.emotions || [],
        emotion_ratings: data.emotion_ratings || null,
        evidence_for: data.evidence_for || '', evidence_against: data.evidence_against || '',
        balanced_thought: data.balanced_thought || '', homework_tasks: data.homework || [],
        custom_fields: { conversation_id: conversationId, extracted_at: new Date().toISOString() }
      };
    }
    if (!active()) throw new Error('Inactive conversation');
    progress('saving');
    if (!operation.entryId) {
      await saveJournalEntry(journal, {
        ownerId, operation, data: entry, persist: () => {}, confirmOnly: true
      });
    }
    return data;
  }
  return {
    run(progress) {
      pending ??= save(progress).finally(() => { pending = null; });
      return pending;
    },
    unconfirmed: () => operation.state === 'unconfirmed'
  };
}
