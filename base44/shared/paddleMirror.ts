import type { EventEntity } from 'npm:@paddle/paddle-node-sdk@3.13.0';
import type { Mode, Settings } from './paddleSettings.ts';

type Fields = Record<string, string | number | boolean>;
export interface Entity {
  upsert(records: Fields[], options: { key: string[] }): Promise<unknown>;
  filter(query: Fields, sort: string, limit: number): Promise<Fields[]>;
}
export type Store = Record<'PaddleCustomer' | 'PaddleSubscription' | 'PaddleTransaction' | 'PaddleCheckout' | 'PaddleBuyer', Entity>;

// Versioned snapshots avoid a read-then-write race. Base44 upsert is not a
// transaction. Duplicate deliveries at the same version have identical state.
// Sort by signed event time (microseconds), not server arrival time.
function micros(iso: string) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) throw new Error('Missing event time');
  return ms * 1000 + Number(((iso.match(/\.(\d+)/)?.[1] || '') + '000000').slice(3, 6));
}
type Item = { quantity: number, price: { id: string, productId: string } | null };
function itemFields(items: Item[]) {
  const item = items.length === 1 && items[0].quantity === 1 ? items[0] : null;
  return { price_id: item?.price?.id || '', product_id: item?.price?.productId || '' };
}

export async function mirror(db: Store, environment: Mode, event: EventEntity) {
  const save = (table: Entity, idKey: string, values: Fields) => {
    if (!values[idKey] || !event.eventId) throw new Error('Incomplete event');
    return table.upsert([{ ...values, environment, event_id: event.eventId,
      event_type: event.eventType, occurred_at: event.occurredAt, revision: micros(event.occurredAt) }],
      { key: ['environment', idKey, 'event_id'] });
  };
  switch (event.eventType) {
    case 'customer.created':
    case 'customer.updated': {
      const c = event.data;
      await save(db.PaddleCustomer, 'customer_id', {
        customer_id: c.id, email: c.email, status: c.status,
      });
      break;
    }
    case 'subscription.created':
    case 'subscription.updated':
    case 'subscription.activated':
    case 'subscription.trialing':
    case 'subscription.past_due':
    case 'subscription.paused':
    case 'subscription.resumed':
    case 'subscription.canceled': {
      const s = event.data;
      await save(db.PaddleSubscription, 'subscription_id', {
        subscription_id: s.id, customer_id: s.customerId, status: s.status, ...itemFields(s.items),
        scheduled_change_action: s.scheduledChange?.action || '',
        scheduled_change_at: s.scheduledChange?.effectiveAt || '',
        ...(event.eventType === 'subscription.created' ? { transaction_id: event.data.transactionId || '' } : {}),
      });
      break;
    }
    case 'transaction.completed': {
      const t = event.data;
      await save(db.PaddleTransaction, 'transaction_id', {
        transaction_id: t.id, subscription_id: t.subscriptionId || '', customer_id: t.customerId || '',
        status: t.status, ...itemFields(t.items), currency_code: t.currencyCode,
        total: t.details?.totals?.total ?? '',
      });
      break;
    }
    default: return false;
  }
  return true;
}

export function grantsAccess(status: string) {
  return status === 'active' || status === 'trialing';
}

export function matchPrice(cfg: Settings, price: string, product: string) {
  return cfg.catalog.find(t => t.productId === product && Object.values(t.priceId).includes(price));
}

async function latest(entity: Entity, query: Fields) {
  const rows = await entity.filter(query, '-revision', 2);
  if (rows[1] && rows[0].revision === rows[1].revision && rows[0].event_id !== rows[1].event_id) {
    throw new Error('Ambiguous Paddle event order');
  }
  return rows[0];
}

// Only a transaction created server-side for this authenticated member can
// bind a subscription. A return URL, raw email or browser custom data cannot.
export async function resolveAccount(db: Store, cfg: Settings, owner: string) {
  const { environment } = cfg;
  const starts = await db.PaddleCheckout.filter({ environment, owner_user_id: owner }, '-created_date', 101);
  if (starts.length > 100) throw new Error('Billing history requires reconciliation');
  const subscriptions = new Map<string, Fields>();
  const buyers = await db.PaddleBuyer.filter({ environment, owner_user_id: owner }, '-created_date', 2);
  const customers = new Set(buyers.map(b => String(b.customer_id)));
  for (const start of starts) {
    customers.add(String(start.customer_id));
    const tx = await latest(db.PaddleTransaction, { environment, transaction_id: start.transaction_id });
    // A trial can start before a completed payment. Only the signed
    // subscription.created event carries its originating transaction ID.
    const proof = tx || await latest(db.PaddleSubscription, { environment, transaction_id: start.transaction_id,
      event_type: 'subscription.created' });
    if (!proof || (tx && tx.status !== 'completed') || !proof.subscription_id ||
        proof.customer_id !== start.customer_id || proof.price_id !== start.price_id ||
        proof.product_id !== start.product_id) continue;
    const s = await latest(db.PaddleSubscription, { environment, subscription_id: proof.subscription_id });
    if (s && s.customer_id === proof.customer_id) subscriptions.set(String(s.subscription_id), s);
  }
  if (customers.size > 1) throw new Error('Ambiguous customer');
  const customerId = [...customers][0];
  const customer = customerId && await latest(db.PaddleCustomer, { environment, customer_id: customerId });
  const active = [...subscriptions.values()].filter(s => grantsAccess(String(s.status)));
  const tiers = active.map(s => matchPrice(cfg, String(s.price_id), String(s.product_id))?.name)
    .filter((name): name is Settings['catalog'][number]['name'] => !!name);
  return {
    starts, customerId, customer, subscriptionIds: [...subscriptions.keys()],
    canManage: !!customer && customer.status === 'active' && subscriptions.size > 0,
    hasSubscription: [...subscriptions.values()].some(s => s.status !== 'canceled'),
    tiers, analytics: tiers.some(name => cfg.analytics.includes(name)),
  };
}
