// Keep only the authenticated app user ID, not emails or conversation contents.
const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
export async function queueProviderErasure(client, user, now = () => new Date().toISOString()) {
  if (!safeId(user?.id) || user.role === 'admin') throw new Error('ERASURE_IDENTITY');
  const api = client.asServiceRole.entities.ProviderErasureRequest;
  const lookup = async () => {
    const rows = await api.filter({ subject_user_id: user.id }, '-created_date', 2);
    if (!Array.isArray(rows) || rows.length > 1 || rows.some(row =>
      !safeId(row.id) || row.subject_user_id !== user.id || row.status !== 'requested'
    )) throw new Error('ERASURE_REVIEW_REQUIRED');
    return rows[0] || null;
  };
  let request = await lookup();
  if (!request) {
    request = await api.create({
      subject_user_id: user.id, requested_at: now(), status: 'requested',
      coverage: 'account_wide_agent_support', conversation_files: 'pending',
      agent_memories: 'pending',
    });
    if (!safeId(request?.id)) throw new Error('ERASURE_QUEUE_UNAVAILABLE');
  }
  const persisted = await lookup();
  if (!persisted || persisted.id !== request.id || persisted.coverage !== 'account_wide_agent_support') {
    throw new Error('ERASURE_REVIEW_REQUIRED');
  }
  return persisted;
}
