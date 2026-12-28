// Billing rows can be created by a webhook. Only the verified subject ID
// identifies the subscriber. Do not pick one of multiple conflicting rows.
export async function readOwnedSubscription(entity, ownerId) {
  if (typeof ownerId !== 'string' || !ownerId.trim()) throw new Error('Missing subscription owner');
  const rows = await entity.filter({ owner_user_id: ownerId }, '-updated_date', 2);
  if (!Array.isArray(rows) || rows.length > 1 ||
      rows.some(row => !row?.id || row.owner_user_id !== ownerId)) {
    throw new Error('Subscription ownership could not be verified');
  }
  return rows[0] ?? null;
}
