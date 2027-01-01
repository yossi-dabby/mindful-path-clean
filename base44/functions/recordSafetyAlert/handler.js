import { requireAccountAccess } from './accountAccessGuard.js';

const reply = status => Response.json({ ok: status === 200 }, {
  status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' },
});
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
const reasons = ['general_crisis', 'self_harm', 'suicide', 'overdose', 'immediate_danger'];

async function readSignal(req) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const parts = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 1024) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  return JSON.parse(await new Blob(parts).text());
}

export async function handleSafetyAlert(req, { createClientFromRequest }) {
  if (req.method !== 'POST') return reply(405);
  try {
    const client = createClientFromRequest(req);
    const user = await client.auth.me();
    if (!validId(user?.id) || !user.email || user.disabled) return reply(401);
    const input = await readSignal(req).catch(() => null);
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(k => !['surface', 'reason_code', 'conversation_id'].includes(k)) ||
        !['chat', 'companion'].includes(input.surface) || !reasons.includes(input.reason_code) ||
        (input.surface === 'chat' && input.reason_code !== 'general_crisis') ||
        (input.conversation_id !== undefined && !validId(input.conversation_id))) return reply(400);
    await requireAccountAccess(client, user);

    // Look up ownership as the caller. Missing metadata must not prevent help.
    let conversation_id = 'none';
    if (input.conversation_id) {
      const c = await client.agents.getConversation(input.conversation_id).catch(() => null);
      if (c?.id === input.conversation_id && c.created_by_id === user.id) conversation_id = c.id;
    }
    const result = await client.asServiceRole.actors.MemberSafety(user.id).record({
      surface: input.surface, reason_code: input.reason_code, conversation_id,
    });
    return reply(result?.ok === true ? 200 : 503);
  } catch (error) {
    const status = error?.response?.status ?? error?.status;
    return reply([401, 403].includes(status) ? status : 503);
  }
}
