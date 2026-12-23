import { inConversation } from './conversationScope.js';

// Use only the visible, server-filtered list, never a device-wide last ID.
// Pins and renames in Conversation preferences do not change this order.
export function latestChatId(rows, user) {
  if (!user?.id || !user.email) return null;
  let newest = null;
  let time = -Infinity;
  for (const row of rows) {
    if (!row?.id || row.agent_name !== 'cbt_therapist' || !inConversation(row, row.id)) continue;
    if ((row.created_by && row.created_by !== user.email) ||
        (row.created_by_id && row.created_by_id !== user.id) ||
        row.is_deleted || row.deleted_at || row.archived || row.status === 'deleted') continue;
    const last = Date.parse(row.updated_date || row.created_date);
    if (Number.isFinite(last) && last > time) {
      newest = row.id;
      time = last;
    }
  }
  return newest;
}
