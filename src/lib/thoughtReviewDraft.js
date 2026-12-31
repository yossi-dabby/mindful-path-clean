// Recover only explicit, unambiguous labels in a single Hebrew journal turn.
// This is presentation logic for an editable preview, never a write or a second AI call.
const evidenceLabels = {
  evidence_for: /^(?:בעד המחשבה|ראיה תומכת|ראיות תומכות|ראיות בעד(?: המחשבה)?)\s*[:–—-]\s*/u,
  evidence_against: /^(?:נגד המחשבה|נגדה|ראיה סותרת|ראיות סותרות|ראיות נגד(?: המחשבה)?)\s*[:–—-]\s*/u,
};

export function thoughtReviewDraft(record, messages, locale) {
  if (locale !== 'he' || !Array.isArray(messages) || !record?.situation?.trim()) return record;
  const members = messages.filter(turn => turn?.role === 'user');
  if (members.length !== 1) return record;
  const [member] = members;
  if (typeof member.content !== 'string' || member.metadata?.attachment || member.attachment || member.file_urls?.length) return record;

  const source = member.content.trim();
  const draft = { ...record };
  const clauses = source.split(/[\r\n;]+|[.!?](?=\s|$)/u).map(part => part.trim());
  for (const [field, label] of Object.entries(evidenceLabels)) {
    if (draft[field] != null && (typeof draft[field] !== 'string' || draft[field].trim())) continue;
    const matches = clauses.filter(part => label.test(part));
    if (matches.length !== 1) continue;
    const value = matches[0].replace(label, '').trim();
    // Skip markup, extra labelled material and ambiguous paired clauses.
    if (!/[א-ת]/u.test(value) || value.length > 300 || /[<>]|[:–—]|\s-\s/u.test(value)) continue;
    draft[field] = value;
  }

  // Keep a short leading reference supplied by the member, without generating
  // an identifier or copying unrelated text into a different situation.
  const prefix = source.match(/^([A-Z]{2,8}(?:[-_][A-Za-z0-9]{1,12}|\d{2,10})?)\s+([א-ת]+\s+[א-ת]+)(?=\s|[.,!?]|$)/u);
  if (prefix && draft.situation.trimStart().startsWith(prefix[2]) &&
      !draft.situation.toUpperCase().includes(prefix[1].toUpperCase())) {
    draft.situation = prefix[1] + ' ' + draft.situation.trimStart();
  }
  return draft;
}
