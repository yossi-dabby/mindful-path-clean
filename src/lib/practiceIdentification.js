// Pre-marker saves are indistinguishable from other custom entries.
// Only the owner can opt in. Keep a separate marker so that undo cannot
// remove an automatic marker or an actual journal template.
const automatic = 'mindful-path-self-practice';
const manual = 'mindful-path-self-practice-confirmed';

export function isSelfPractice(entry) {
  return entry?.template_id === automatic || entry?.template_id === manual;
}

export function practiceMarkState(entry, ownerEmail) {
  if (!ownerEmail || !entry?.id || entry.created_by !== ownerEmail ||
      entry.entry_type !== 'custom' || entry.template_name) return null;
  if (entry.template_id === manual) return true;
  if (entry.template_id == null || entry.template_id === '') return false;
  return null;
}

export async function changePracticeMark(entity, id, ownerEmail, marked) {
  if (!id || !ownerEmail || typeof marked !== 'boolean') throw new Error('Invalid practice selection');
  const rows = await entity.filter({ id, created_by: ownerEmail }, '-updated_date', 1, 0,
    ['id', 'created_by', 'entry_type', 'template_id', 'template_name']);
  const current = rows.find(row => row.id === id);
  const state = practiceMarkState(current, ownerEmail);
  if (state === null) throw new Error('Journal entry changed');
  if (state === marked) return;
  const result = await entity.update(id, { template_id: marked ? manual : null });
  if (result?.id !== id || (marked ? result.template_id !== manual : result.template_id != null)) {
    throw new Error('Unconfirmed practice selection');
  }
}
