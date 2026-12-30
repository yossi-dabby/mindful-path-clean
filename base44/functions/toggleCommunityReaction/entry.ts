import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const TARGETS = { forum_post: 'ForumPost', shared_progress: 'SharedProgress' };
const json = (body, status = 200) => Response.json(body, { status });
const pageSize = 500;
const clean = value => typeof value === 'string' ? value.trim() : '';

async function* pages(table, target) {
  for (let offset = 0; offset < 50000; offset += pageSize) {
    const rows = await table.filter(target, 'id', pageSize, offset);
    if (!Array.isArray(rows) || rows.some(row =>
      row.target_id !== target.target_id || row.target_type !== target.target_type)) {
      throw new Error('Invalid reaction page');
    }
    yield rows;
    if (rows.length < pageSize) return;
  }
  throw new Error('Incomplete tally');
}

// Use immutable author IDs when present. Only legacy rows without IDs
// need an email fallback. Never expose voter identities to the client.
async function tally(table, target, user) {
  const ids = new Set<string>();
  const identifiedEmails = new Set<string>();
  const legacy = new Set<string>();
  for await (const rows of pages(table, target)) {
    for (const row of rows) {
      const id = clean(row.created_by_id);
      const email = clean(row.created_by).toLowerCase();
      if (id) {
        ids.add(id);
        if (email) identifiedEmails.add(email);
      } else if (email) legacy.add(email);
    }
  }
  for (const email of identifiedEmails) legacy.delete(email);
  return {
    count: ids.size + legacy.size,
    reacted: ids.has(user.id) || legacy.has(user.email.trim().toLowerCase())
  };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!clean(user?.id) || !clean(user?.email)) return json({ error: 'UNAUTHORIZED' }, 401);
    if (user.disabled || user.mp_adult_policy !== '2026-11-11' || user.mp_account_deletion_pending !== false) {
      return json({ error: 'FORBIDDEN' }, 403);
    }

    const { target_type, target_id, reacted } = await req.json().catch(() => null) || {};
    if (typeof target_type !== 'string' || !Object.hasOwn(TARGETS, target_type) ||
        !clean(target_id) || target_id !== target_id.trim() ||
        (reacted !== undefined && typeof reacted !== 'boolean')) {
      return json({ error: 'INVALID_TARGET' }, 400);
    }
    const entityName = TARGETS[target_type];
    // Authorize through the member's own view before doing any aggregate work.
    const item = await base44.entities[entityName].get(target_id);
    if (!item || item.id !== target_id) return json({ error: 'TARGET_NOT_FOUND' }, 404);

    const target = { target_type, target_id };
    const own = base44.entities.CommunityReaction;
    const rows = [];
    for await (const page of pages(own, target)) rows.push(...page);
    const mine = rows.filter(row => clean(row.created_by_id) ? row.created_by_id === user.id :
        clean(row.created_by).toLowerCase() === user.email.trim().toLowerCase());
    // Old clients send a toggle. Explicit requests are safe to replay.
    const wanted = reacted ?? !mine.length;
    if (wanted && !mine.length) await own.create(target);
    if (!wanted) {
      for (const row of mine) {
        try {
          await own.delete(row.id);
        } catch (error) {
          if (error?.status !== 404 && error?.response?.status !== 404) throw error;
        }
      }
    }

    const reactions = base44.asServiceRole.entities.CommunityReaction;
    let result = await tally(reactions, target, user);
    // Reconcile if another account changed the tally while our write was in flight.
    for (let attempt = 0; attempt < 3; attempt++) {
      await base44.asServiceRole.entities[entityName].update(target_id, { upvotes: result.count });
      const latest = await tally(reactions, target, user);
      if (latest.count === result.count) return json(latest);
      result = latest;
    }
    return json({ error: 'REACTION_BUSY' }, 409);
  } catch {
    return json({ error: 'REACTION_FAILED' }, 500);
  }
});
