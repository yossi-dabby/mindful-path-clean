// JSON-shaped form values: object key order is not a user edit.
function equal(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key =>
    Object.hasOwn(b, key) && equal(a[key], b[key]));
}

export class JournalEditConflictError extends Error {
  constructor(fields, latest) {
    super('The journal record changed after editing began');
    this.code = 'JOURNAL_EDIT_CONFLICT';
    this.fields = fields;
    this.latest = latest;
  }
}

export class JournalEditMissingError extends Error {
  constructor() {
    super('The journal record is no longer available');
    this.code = 'JOURNAL_EDIT_MISSING';
  }
}

// Send only locally edited fields. This preflight detects previously committed
// conflicts; the read and update are not an atomic compare-and-swap.
export function journalEditPatch(baseline, desired, latest) {
  const patch = {};
  const conflicts = [];
  for (const key of Object.keys(baseline)) {
    if (!Object.hasOwn(desired, key) || equal(desired[key], baseline[key]) || equal(desired[key], latest[key])) continue;
    if (!equal(latest[key], baseline[key])) conflicts.push(key);
    else patch[key] = desired[key];
  }
  if (conflicts.length) throw new JournalEditConflictError(conflicts, latest);
  return patch;
}

export async function saveJournalEdit(entity, { id, ownerEmail, baseline, data, normalize }) {
  if (!id || !ownerEmail || !baseline) throw new JournalEditMissingError();
  const rows = await entity.filter({ id, created_by: ownerEmail });
  if (!Array.isArray(rows)) throw new Error('Invalid journal lookup response');
  const record = rows.find(row => row.id === id && row.created_by === ownerEmail);
  if (!record) throw new JournalEditMissingError();
  const latest = normalize(record);
  const patch = journalEditPatch(baseline, data, latest);
  return Object.keys(patch).length ? entity.update(id, patch) : record;
}

// Explicit user choice replaces conflicting fields with saved values while
// retaining independent local edits and incorporating untouched remote fields.
export function rebaseJournalDraft({ draft, normalizedDraft, baseline, latest, conflicts }) {
  const next = { ...draft };
  for (const key of Object.keys(baseline)) {
    if (conflicts.includes(key) || equal(normalizedDraft[key], baseline[key])) next[key] = latest[key];
  }
  return next;
}
