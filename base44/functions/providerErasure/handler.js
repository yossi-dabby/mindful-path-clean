import { requireAccountAccess } from './accountAccessGuard.js';

const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const ticketValid = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9 ._:#/-]{2,159}$/.test(value);
const reviewStates = ['pending', 'deleted_confirmed', 'none_verified'];
const states = ['requested', 'submitted', 'confirmed', 'references_cleared'];
const fail = (code, status = 503) => Object.assign(new Error(code), { code, status });
const fields = {
  list: ['action', 'offset'],
  prepare: ['action', 'request_id'],
  submitted: ['action', 'request_id', 'ticket_reference'],
  confirm: ['action', 'request_id', 'ticket_reference', 'provider_confirmed_date', 'conversation_count', 'agents_covered', 'all_agents_confirmed'],
  review: ['action', 'request_id', 'conversation_files', 'agent_memories', 'review_evidence_confirmed'],
  clear: ['action', 'request_id', 'clear_confirmed'],
};
async function readInput(req) {
  const reader = req.body?.getReader();
  if (!reader) throw fail('INVALID_REQUEST', 400);
  const chunks = []; let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) { await reader.cancel(); throw fail('INVALID_REQUEST', 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  let input;
  try { input = JSON.parse(await new Blob(chunks).text()); }
  catch { throw fail('INVALID_REQUEST', 400); }
  if (!input || typeof input !== 'object' || Array.isArray(input) || typeof input.action !== 'string' ||
    !Object.hasOwn(fields, input.action) || Object.keys(input).some(key => !fields[input.action].includes(key))) {
    throw fail('INVALID_REQUEST', 400);
  }
  return input;
}
function validRow(row) {
  return safeId(row?.id) && states.includes(row.status) && row.coverage === 'account_wide_agent_support' &&
    (row.status === 'references_cleared' ? row.subject_user_id === '' : safeId(row.subject_user_id)) &&
    reviewStates.includes(row.conversation_files) && reviewStates.includes(row.agent_memories) &&
    typeof row.requested_at === 'string' && Number.isFinite(Date.parse(row.requested_at));
}
function summary(row) {
  if (!validRow(row)) throw fail('MANUAL_REVIEW_REQUIRED', 409);
  return {
    id: row.id, status: row.status, requested_at: row.requested_at,
    ticket_reference: ticketValid(row.ticket_reference) ? row.ticket_reference : '',
    provider_confirmed_date: row.provider_confirmed_date || null,
    conversation_count: Number.isSafeInteger(row.conversation_count) ? row.conversation_count : null,
    agents_covered: Array.isArray(row.agents_covered) ? row.agents_covered : [],
    conversation_files: row.conversation_files, agent_memories: row.agent_memories,
    cleared_at: row.cleared_at || null,
  };
}
async function assertRemoved(client, row) {
  // A failed or ambiguous lookup is not proof of account removal. Only a
  // definitive not-found response permits revealing an ID for support.
  try { await client.asServiceRole.entities.User.get(row.subject_user_id); }
  catch (error) {
    if (Number(error?.response?.status ?? error?.status) === 404) return;
    throw fail('ACCOUNT_STATUS_UNAVAILABLE');
  }
  throw fail('ACCOUNT_REMOVAL_NOT_CONFIRMED', 409);
}
function validEvidence(input, row, now) {
  const day = input.provider_confirmed_date;
  const agents = input.agents_covered;
  if (input.all_agents_confirmed !== true || !ticketValid(input.ticket_reference) ||
      input.ticket_reference !== row.ticket_reference || typeof day !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day || day > now.slice(0, 10) ||
      day < row.requested_at.slice(0, 10) ||
      !Number.isSafeInteger(input.conversation_count) || input.conversation_count < 0 ||
      !Array.isArray(agents) || agents.length > 50 || new Set(agents).size !== agents.length ||
      agents.some(agent => !safeId(agent)) || (input.conversation_count > 0 && agents.length === 0)) {
    throw fail('WRITTEN_CONFIRMATION_REQUIRED', 400);
  }
}
export async function handleProviderErasure(req, { createClientFromRequest, now = () => new Date().toISOString() }) {
  const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' } });
  if (req.method !== 'POST') return reply({ error: 'METHOD_NOT_ALLOWED' }, 405);
  try {
    const client = createClientFromRequest(req);
    let user;
    try { user = await client.auth.me(); } catch { throw fail('UNAUTHORIZED', 401); }
    if (!safeId(user?.id) || user.disabled === true) throw fail('UNAUTHORIZED', 401);
    if (user.role !== 'admin') throw fail('FORBIDDEN', 403);
    await requireAccountAccess(client, user);
    const input = await readInput(req);
    const api = client.asServiceRole.entities.ProviderErasureRequest;
    if (input.action === 'list') {
      const offset = input.offset ?? 0;
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) throw fail('INVALID_REQUEST', 400);
      const rows = await api.list('-created_date', 50, offset);
      if (!Array.isArray(rows) || rows.length > 50) throw fail('ERASURE_UNAVAILABLE');
      return reply({ requests: rows.map(summary), next_offset: rows.length === 50 ? offset + 50 : null });
    }
    if (!safeId(input.request_id)) throw fail('INVALID_REQUEST', 400);
    const row = await api.get(input.request_id);
    if (!row || row.id !== input.request_id) throw fail('NOT_FOUND', 404);
    if (!validRow(row)) throw fail('MANUAL_REVIEW_REQUIRED', 409);
    if (row.status === 'references_cleared') throw fail('ALREADY_CLEARED', 409);
    const matching = await api.filter({ subject_user_id: row.subject_user_id }, '-created_date', 2);
    if (!Array.isArray(matching) || matching.length !== 1 || matching[0].id !== row.id ||
        matching[0].subject_user_id !== row.subject_user_id || matching[0].status !== row.status) {
      throw fail('MANUAL_REVIEW_REQUIRED', 409);
    }
    await assertRemoved(client, row);
    if (input.action === 'prepare') {
      return reply({ ...summary(row), subject_user_id: row.subject_user_id });
    }
    let patch;
    if (input.action === 'submitted') {
      if (row.status !== 'requested' || !ticketValid(input.ticket_reference)) throw fail('INVALID_STATE', 409);
      patch = { status: 'submitted', ticket_reference: input.ticket_reference, submitted_at: now() };
    } else if (input.action === 'confirm') {
      if (row.status !== 'submitted') throw fail('INVALID_STATE', 409);
      const stamp = now();
      validEvidence(input, row, stamp);
      patch = { status: 'confirmed', provider_confirmed_date: input.provider_confirmed_date,
        conversation_count: input.conversation_count, agents_covered: input.agents_covered, confirmed_at: stamp };
    } else if (input.action === 'review') {
      if (row.status !== 'confirmed' || input.review_evidence_confirmed !== true ||
          !reviewStates.includes(input.conversation_files) || !reviewStates.includes(input.agent_memories) ||
          (row.conversation_files !== 'pending' && input.conversation_files !== row.conversation_files) ||
          (row.agent_memories !== 'pending' && input.agent_memories !== row.agent_memories)) throw fail('INVALID_STATE', 409);
      patch = { conversation_files: input.conversation_files, agent_memories: input.agent_memories };
    } else if (input.action === 'clear') {
      if (row.status !== 'confirmed' || !row.confirmed_at || !row.provider_confirmed_date ||
          !ticketValid(row.ticket_reference) || !Number.isSafeInteger(row.conversation_count) ||
          row.conversation_files === 'pending' || row.agent_memories === 'pending' ||
          input.clear_confirmed !== true) throw fail('WRITTEN_CONFIRMATION_REQUIRED', 409);
      // Scrub the only retained app user identifier. Keep minimal audit evidence
      // of the manual review; this never certifies backup or training erasure.
      patch = { status: 'references_cleared', subject_user_id: '', cleared_at: now() };
    } else throw fail('INVALID_REQUEST', 400);
    await api.update(row.id, patch);
    const persisted = await api.get(row.id);
    if (!validRow(persisted) || persisted.id !== row.id ||
        Object.entries(patch).some(([key, value]) => JSON.stringify(persisted[key]) !== JSON.stringify(value))) {
      throw fail('ERASURE_UNAVAILABLE');
    }
    return reply(summary(persisted));
  } catch (error) {
    const allowed = ['INVALID_REQUEST','UNAUTHORIZED','FORBIDDEN','ACCESS_REQUIRED','ACCESS_UNAVAILABLE','NOT_FOUND',
      'MANUAL_REVIEW_REQUIRED','ACCOUNT_REMOVAL_NOT_CONFIRMED','ACCOUNT_STATUS_UNAVAILABLE','ALREADY_CLEARED',
      'INVALID_STATE','WRITTEN_CONFIRMATION_REQUIRED','ERASURE_UNAVAILABLE'];
    const code = error?.code || error?.message;
    return reply({ error: allowed.includes(code) ? code : 'ERASURE_UNAVAILABLE' },
      allowed.includes(code) && Number.isInteger(error?.status) ? error.status : 503);
  }
}
