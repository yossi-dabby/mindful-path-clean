import { requireAccountAccess } from './accountAccessGuard.js';

// One manually verified, expiring link per deployment. The source and target
// never come from a browser. Only the exact reviewed inventory can be read.
const columns = {
  MindGameActivity: ['completed'],
  UserExerciseProgress: ['completed_count'],
  UserPoints: ['total_points'],
};
const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const counter = value => {
  if (value == null) return 0;
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid counter');
  return value;
};
const respond = (status, body) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization' },
});

export async function inventoryDigest(rows) {
  const keys = rows.map(([name, row]) => [name, row.id, row.created_by_id, row.created_date,
    ...columns[name].map(field => row[field] ?? null)]);
  keys.sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
  const bytes = new TextEncoder().encode(JSON.stringify(keys));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function verifiedHistory(req, { createClientFromRequest, read }) {
  if (req.method !== 'POST') return respond(405, {});
  try {
    const body = await req.json();
    if (!body || Array.isArray(body) || typeof body !== 'object' || Object.keys(body).length) return respond(400, {});
    const client = createClientFromRequest(req);
    const user = await client.auth.me();
    if (!id(user?.id) || user.disabled || user.mp_account_deletion_pending !== false ||
        user.mp_adult_policy !== '2026-11-11') return respond(403, {});
    const secret = read('MEMBER_HISTORY_REVIEW');
    const none = () => respond(200, { available: false });
    if (!secret) return none();
    const link = JSON.parse(secret);
    const now = Date.now();
    if (!id(link?.appId) || link.appId !== read('BASE44_APP_ID') ||
        link.target !== user.id || !id(link.source) || link.source === user.id ||
        !Number.isSafeInteger(link.expiresAt) || link.expiresAt <= now ||
        !/^[a-f0-9]{64}$/.test(link.digest)) return none();
    await requireAccountAccess(client, user);
    const db = client.asServiceRole.entities;
    const [source, pending, targets] = await Promise.all([
      db.User.filter({ id: link.source }, 'id', 1, 0, ['id']),
      db.ProviderErasureRequest.filter({ subject_user_id: link.source }, 'id', 1, 0, ['id']),
      db.User.filter({ id: user.id }, 'id', 2, 0, ['id', 'created_date']),
    ]);
    if (![source, pending, targets].every(Array.isArray) || source.length || pending.length ||
        targets.length !== 1 || targets[0]?.id !== user.id) return none();
    const cutoff = Date.parse(targets[0].created_date);
    if (!Number.isFinite(cutoff)) return none();
    const rows = [];
    for (const name of Object.keys(columns)) {
      const seen = new Set();
      for (let skip = 0; skip < 5000; skip += 200) {
        const batch = await db[name].filter({ created_by_id: link.source }, 'id', 200, skip,
          ['id', 'created_by_id', 'created_date', ...columns[name]]);
        if (!Array.isArray(batch) || batch.length > 200) return none();
        for (const row of batch) {
          if (!id(row?.id) || seen.has(row.id) || row.created_by_id !== link.source ||
              !(Date.parse(row.created_date) < cutoff)) return none();
          seen.add(row.id);
          rows.push([name, row]);
        }
        if (batch.length < 200) break;
        if (skip === 4800) return none();
      }
    }
    if (!rows.length || await inventoryDigest(rows) !== link.digest || Date.now() >= link.expiresAt) return none();
    const counts = { games: 0, completions: 0, points: 0 };
    for (const [name, row] of rows) {
      if (name === 'MindGameActivity' && row.completed === true) counts.games++;
      if (name === 'UserExerciseProgress') counts.completions = counter(counts.completions + counter(row.completed_count));
      if (name === 'UserPoints') counts.points = Math.max(counts.points, counter(row.total_points));
    }
    return respond(200, { available: true, expiresAt: link.expiresAt, ...counts });
  } catch {
    return respond(503, { available: false });
  }
}
