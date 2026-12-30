// Serialize retries from reopened dialogs too. No journal text is kept here.
const pendingWrites = new Map();
export class JournalSaveUnconfirmedError extends Error {
  constructor() { super('Journal save is not yet confirmed'); this.code = 'JOURNAL_SAVE_UNCONFIRMED'; }
}

export function newJournalWrite() {
  return { requestId: crypto.randomUUID(), state: 'new', entryId: null };
}

export function saveJournalEntry(entity, { ownerId, operation, data, persist, readOperation, confirmOnly = false }) {
  if (!ownerId || !operation?.requestId) return Promise.reject(new Error('Journal account is unavailable'));
  const key = `${ownerId}:${operation.requestId}`;
  const run = (pendingWrites.get(key) || Promise.resolve()).catch(() => {}).then(async () => {
    const latest = readOperation?.();
    if (latest?.requestId === operation.requestId) Object.assign(operation, latest);
    const remember = patch => { Object.assign(operation, patch); persist({ ...operation }); };
    if (operation.entryId) return confirmOnly ? { id: operation.entryId } : entity.update(operation.entryId, data);
    // A completed create whose response was lost can be recovered by its stable,
    // per-draft id. Owner filtering supplements (and never replaces) entity RLS.
    if (operation.state !== 'new') {
      const rows = await entity.filter({ created_by_id: ownerId, client_request_id: operation.requestId });
      const existing = rows.find(row => row.client_request_id === operation.requestId && row.created_by_id === ownerId);
      if (!existing?.id) throw new JournalSaveUnconfirmedError();
      remember({ state: 'saved', entryId: existing.id });
      return confirmOnly ? existing : entity.update(existing.id, data);
    }
    // Persist the intent *before* POST. A transport/5xx failure is ambiguous:
    // recheck on retry, but never blindly issue another create.
    remember({ state: 'unconfirmed' });
    try {
      const result = await entity.create({ ...data, client_request_id: operation.requestId });
      if (!result?.id) throw new JournalSaveUnconfirmedError();
      remember({ state: 'saved', entryId: result.id });
      return result;
    } catch (error) {
      const status = Number(error?.status ?? error?.response?.status);
      if ([400, 401, 403, 422, 429].includes(status)) remember({ state: 'new' });
      throw error;
    }
  });
  pendingWrites.set(key, run);
  run.finally(() => { if (pendingWrites.get(key) === run) pendingWrites.delete(key); }).catch(() => {});
  return run;
}
