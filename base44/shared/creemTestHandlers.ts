import { check, checkoutCheck, configuration, hostedUrl, id, productCheck, record,
  subscriptionCheck, verifyFirstPeriod, type Data, type Intent, type Read } from './creemTestPolicy.ts';

type Member = { id: string; email: string; is_verified?: boolean; disabled?: boolean | null;
  mp_adult_policy?: string; mp_account_deletion_pending?: boolean };
export interface Table {
  filter(query: Data, sort: string, limit: number): Promise<Intent[]>;
  create(input: Data): Promise<Intent>;
  updateMany(filter: Data, update: Data): Promise<{updated: number}>;
}
type Deps = { read: Read; store: () => Table; fetch: typeof fetch };
type Config = ReturnType<typeof configuration>;
const reply = (status: number, fields: Data) => Response.json(fields, {
  status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
});
const denied = (code: number) => reply(code, { active: false });
const closed = (state: string) => reply(200, { active: false, state });
const terminal = new Set(['canceled','expired','blocked']);

function client(cfg: Config, fetcher: typeof fetch) {
  return async (path: string, body?: Data) => {
    const r = await fetcher('https://test-api.creem.io/v1/' + path, {
      // The hosted runtime supports manual redirects. Never forward the key to a Location.
      method: body ? 'POST' : 'GET', redirect:'manual', signal: AbortSignal.timeout(8000),
      headers: { 'x-api-key': cfg.key, 'Content-Type': 'application/json', 'Cache-Control':'no-store' },
      ...(body ? {body: JSON.stringify(body)} : {}),
    });
    check(r.ok && !r.redirected);
    return record(await r.json());
  };
}
type API = ReturnType<typeof client>;

async function find(table: Table, cfg: Config) {
  const rows = await table.filter({ owner_user_id: cfg.tester }, 'created_date', 2);
  check(rows.length <= 1);
  const row = rows[0];
  if (row) check(row.owner_user_id === cfg.tester && row.product_id === cfg.product && row.request_id);
  return row;
}
class RevisionChanged extends Error {}

// Retry a lost revision once from fresh data. Only status reads and already
// authenticated events may use this. No provider writes are performed here.
async function reconcile(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof RevisionChanged)) throw error;
    return await run();
  }
}

async function save(table: Table, row: Intent, values: Data, eventId?: string) {
  const result = await table.updateMany({ id: row.id, owner_user_id: row.owner_user_id,
    request_id: row.request_id, revision: row.revision }, {
    $set: { ...values, revision: row.revision + 1, verified_at: new Date().toISOString() },
    ...(eventId ? { $addToSet: { event_ids: eventId } } : {}),
  });
  if (result.updated === 0) throw new RevisionChanged();
  check(result.updated === 1);
}
async function checkout(api: API, row: Intent) {
  check(row.checkout_id && /^ch_[\w-]+$/.test(row.checkout_id));
  const c = await api('checkouts?checkout_id=' + row.checkout_id);
  checkoutCheck(c, row);
  return c;
}

async function inspect(api: API, c: Data, row: Intent) {
  const sub = id(c.subscription);
  check(/^sub_[\w-]+$/.test(sub));
  const s = await api('subscriptions?subscription_id=' + sub);
  subscriptionCheck(c, s, row);
  if (['canceled','expired','unpaid','past_due','paused'].includes(String(s.status))) {
    return { state: String(s.status), subscription_id: sub, customer_id: id(s.customer) };
  }
  const txId = id(record(c.order).transaction);
  check(/^(?:tran|tx)_[\w-]+$/.test(txId));
  const tx = await api('transactions?transaction_id=' + txId);
  return verifyFirstPeriod(c, s, tx, row, Date.now());
}

// Cancellation is scoped to the one signed checkout for this tester.
// Claim the revision before the provider call. If its outcome is uncertain,
// subsequent requests only read status until the provider confirms it.
async function scheduleCancellation(api: API, db: Table, row?: Intent) {
  if (!row?.checkout_signed || row.blocked || terminal.has(row.state) ||
    !row.customer_id || !row.subscription_id || !row.order_id || !row.transaction_id || !row.period_end) {
    return denied(409);
  }
  const current = await inspect(api, await checkout(api, row), row);
  if (!('period_end' in current)) return denied(409);
  if (current.state === 'scheduled_cancel') return reply(200, { mode:'test', state:current.state });
  if (row.state !== 'active' || current.state !== 'active') return denied(409);
  await save(db, row, { state:'cancel_pending' });
  await api('subscriptions/' + current.subscription_id + '/cancel', { mode:'scheduled', onExecute:'cancel' });
  // A 2xx response is not proof of a scheduled cancellation. The client
  // refreshes the authenticated status and only renders confirmed data.
  return reply(202, { mode:'test', state:'cancel_pending' });
}

export async function billing(request: Request, deps: Deps & {
  authenticate: () => Promise<Member | null>; otherAccess: (user: Member) => Promise<boolean>;
}) {
  if (request.method !== 'POST') return denied(405);
  try {
    const cfg = configuration(deps.read);
    const user = await deps.authenticate();
    if (!user?.id || !user.email) return denied(401);
    if (user.id !== cfg.tester || user.disabled || user.is_verified !== true ||
      user.mp_adult_policy !== '2026-11-11' || user.mp_account_deletion_pending !== false) return denied(403);
    const body = await request.json().catch(() => null);
    if (!body || Object.keys(body).length !== 1 || !['start','status','scheduleCancellation'].includes(body.action)) return denied(400);
    const db = deps.store();
    const api = client(cfg, deps.fetch);
    if (body.action === 'status') {
      return await reconcile(async () => {
        const latest = await find(db, cfg);
        if (!latest || latest.blocked || terminal.has(latest.state)) return closed(latest?.state ?? 'none');
        if (!latest.checkout_signed) return closed(latest.state === 'active' ? 'awaiting_signature' : latest.state);
        const state = await inspect(api, await checkout(api, latest), latest);
        if (!('period_end' in state)) return closed(state.state);
        const current = await find(db, cfg);
        check(current && current.id === latest.id && current.request_id === latest.request_id);
        if (current.blocked || terminal.has(current.state)) return closed(current.state);
        if (current.revision !== latest.revision) throw new RevisionChanged();
        check(current.checkout_signed);
        const pending = current.state === 'cancel_pending' && state.state === 'active';
        return reply(200, { active:true, expiresAt:state.period_end, mode:'test',
          state:pending ? 'cancel_pending' : state.state });
      });
    }
    const row = await find(db, cfg);
    if (body.action === 'scheduleCancellation') return await scheduleCancellation(api, db, row);
    if (await deps.otherAccess(user)) return denied(409);
    productCheck(await api('products/' + cfg.product), cfg.product);
    if (row) {
      // One test run per tester. Resume the same pending checkout, never POST twice.
      if (row.state !== 'pending' || row.blocked) return denied(409);
      const c = await checkout(api, row);
      if (c.status !== 'pending') return denied(409);
      return reply(200, { mode:'test', url:hostedUrl(c, row) });
    }
    const created = await db.create({ owner_user_id:user.id, request_id:crypto.randomUUID(),
      product_id:cfg.product, revision:0, state:'creating', checkout_signed:false, blocked:false });
    check((await find(db, cfg))?.id === created.id);
    const c = await api('checkouts', { product_id:cfg.product, units:1, request_id:created.request_id,
      success_url:cfg.origin + '/AdvancedAnalytics?billing=creem-test' });
    const url = hostedUrl(c, created);
    await save(db, created, { state:'pending', checkout_id:c.id });
    return reply(200, { mode:'test', url });
  } catch {
    return denied(503);
  }
}

const events = new Set(['checkout.completed','subscription.active','subscription.paid',
  'subscription.canceled','subscription.scheduled_cancel','subscription.paused','subscription.past_due',
  'subscription.unpaid','subscription.expired','subscription.update','refund.created','dispute.created']);

async function signedBody(req: Request, secret: string) {
  const sig = req.headers.get('creem-signature');
  const limit = 262144;
  if (!sig || !/^[a-f0-9]{64}$/i.test(sig) || !req.body || Number(req.headers.get('content-length')) > limit) return null;
  const reader = req.body.getReader();
  const bytes = new Uint8Array(limit);
  let size = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (size + value.length > limit) { await reader.cancel(); return null; }
    bytes.set(value, size);
    size += value.length;
  }
  const raw = bytes.subarray(0, size);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name:'HMAC', hash:'SHA-256' }, false, ['verify']);
  const signature = Uint8Array.from(sig.match(/../g)!, hex => parseInt(hex,16));
  return await crypto.subtle.verify('HMAC', key, signature, raw) ? raw : null;
}

export async function webhook(request: Request, deps: Deps) {
  if (request.method !== 'POST') return denied(405);
  const ack = () => reply(200, { received:true });
  try {
    const cfg = configuration(deps.read);
    const bytes = await signedBody(request, cfg.secret);
    if (!bytes) return denied(401);
    const e = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if (!events.has(e.eventType)) return ack();
    const obj = record(e.object);
    if (obj.mode !== 'test' || (e.mode && e.mode !== 'test')) return denied(403);
    if (!/^evt_[\w-]{1,120}$/.test(e.id) || !id(obj)) return denied(400);
    if (obj.product && id(obj.product) !== cfg.product) return ack();
    const db = deps.store();
    return await reconcile(async () => {
      const row = await find(db, cfg);
      if (!row || row.blocked || terminal.has(row.state) || row.event_ids?.includes(e.id)) return ack();
      const complete = e.eventType === 'checkout.completed';
      if (complete && (obj.request_id !== row.request_id || (row.checkout_id && row.checkout_id !== obj.id))) return ack();
      const api = client(cfg, deps.fetch);
      const c = await checkout(api, row);
      if (c.status !== 'completed') {
        if (complete) return denied(503);
        return c.status === 'expired' ? ack() : denied(503);
      }
      if (e.eventType === 'refund.created' || e.eventType === 'dispute.created') {
        const ref = id(obj.transaction);
        if (!ref && !id(obj.subscription)) return denied(503);
        if ((ref && ref === id(record(c.order).transaction)) || id(obj.subscription) === id(c.subscription) && id(c.subscription)) {
          await save(db, row, { blocked:true, state:'blocked' }, e.id);
        }
        return ack();
      }
      if (!complete && id(c.subscription) !== obj.id) return ack();
      const state = await inspect(api, c, row);
      if (e.eventType === 'subscription.canceled' && state.state !== 'canceled') return denied(503);
      const pending = row.state === 'cancel_pending' && state.state === 'active';
      await save(db, row, { ...state, state:pending ? 'cancel_pending' : state.state,
        checkout_signed: Boolean(row.checkout_signed || complete) }, e.id);
      return ack();
    });
  } catch {
    return denied(503);
  }
}
