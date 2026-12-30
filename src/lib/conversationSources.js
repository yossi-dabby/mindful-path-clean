const agents = ['cbt_therapist_lenient', 'cbt_therapist_standard', 'cbt_therapist_strict', 'cbt_therapist'];

// Avoid bursts, keep usable sources, and require a current deletion mask.
export async function readConversationSources(client, previous = []) {
  const rows = new Map();
  let failures = 0;
  for (const agent_name of agents) {
    try {
      const source = await client.agents.listConversations({ agent_name });
      if (!Array.isArray(source)) throw new Error('Conversation source unavailable');
      for (const row of source) if (row?.id) rows.set(row.id, row);
    } catch {
      failures++;
    }
  }
  let deleted;
  try { deleted = await client.entities.UserDeletedConversations.list(); }
  catch { deleted = null; }
  if (!Array.isArray(deleted)) return { rows: [], deleted: [], partial: true, blocked: true };
  if (failures === agents.length) {
    for (const row of previous) if (row?.id) rows.set(row.id, row);
  }
  const observed = [...rows.values()];
  for (const row of deleted) rows.delete(row.agent_conversation_id);
  return { rows: [...rows.values()], deleted, observed, partial: failures > 0, cached: failures === agents.length };
}

// Use the same single session-start message as regular chat. Never pass raw
// URL text into the message or add an extra user turn.
const actions = {
  thought_work: 'Help me create a thought journal entry. Start by asking what happened.',
  goal_work: 'Help me create a goal. Start by asking what I would like to achieve.',
};
export function openingAction(intent) {
  return Object.hasOwn(actions, intent) ? actions[intent] : '';
}

// Filter only known session-start instructions after the guards have used
// the original turn order. Identical ordinary typed messages stay visible.
export function isOpeningInstruction(raw, visible) {
  return raw?.role === 'user' && visible?.role === 'user' &&
    !visible.metadata?.attachment && !visible.file_urls?.length &&
    typeof raw.content === 'string' && raw.content.startsWith('[START_SESSION]') &&
    Object.values(actions).includes(visible.content) &&
    raw.content.endsWith('\n\n' + visible.content);
}

export function journalConversation(messages) {
  return messages.filter(message => ['user', 'assistant'].includes(message?.role) &&
    !message.metadata?.attachment && !message.file_urls?.length &&
    typeof message.content === 'string' && message.content.trim())
    .map(({ role, content }) => ({ role, content }));
}
