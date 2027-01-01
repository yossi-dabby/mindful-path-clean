import { newJournalWrite, saveJournalEntry } from './journalWrite.js';

// One explicit save offer owns its request ID and the exact content sent.
// Never re-extract the conversation after an uncertain network response.
export function thoughtWorkSave({ ownerId, conversationId, messages, extract, journal, active, operation = newJournalWrite() }) {
  let data, entry, pending;
  let preparing;
  async function preview() {
    if (!ownerId || !conversationId || !active()) throw new Error('Inactive conversation');
    if (data?.situation?.trim()) return data;
    preparing ??= Promise.resolve().then(() => extract({ conversation_messages: messages }))
      .finally(() => { preparing = null; });
    const result = await preparing;
    const draft = result?.data?.success && result.data.data;
    if (!active() || typeof draft?.situation !== 'string' || !draft.situation.trim()) {
      throw new Error('Incomplete thought record');
    }
    data = draft;
    return draft;
  }
  async function save(progress, approved) {
    if (!ownerId || !conversationId || !active()) throw new Error('Inactive conversation');
    if (!entry || (approved && operation.state === 'new')) {
      if (!approved) progress('extracting');
      data = approved || await preview();
      if (typeof data?.situation !== 'string' || !data.situation.trim()) {
        throw new Error('Incomplete thought record');
      }
      // Only the reviewed form can supply an overall score. Omission means unrated.
      const intensity = approved?.emotion_intensity;
      entry = {
        entry_type: 'cbt_standard', situation: data.situation.trim(),
        automatic_thoughts: data.automatic_thoughts || '', emotions: data.emotions || [],
        ...(Number.isInteger(intensity) && intensity >= 1 && intensity <= 10 ? { emotion_intensity: intensity } : {}),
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
    preview,
    run(progress, approved) {
      pending ??= save(progress, approved).finally(() => { pending = null; });
      return pending;
    },
    unconfirmed: () => operation.state === 'unconfirmed'
  };
}
