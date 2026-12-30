import { describe, it, expect, vi } from 'vitest';
import { createHmac, randomBytes } from 'node:crypto';
import { Paddle, Environment } from '@paddle/paddle-node-sdk';
import { webhook, billing } from '../../base44/shared/paddleHandlers.ts';
import { settings, countryCode } from '../../base44/shared/paddleSettings.ts';
import { resolveAccount, grantsAccess } from '../../base44/shared/paddleMirror.ts';
import { readFileSync } from 'node:fs';

function setup(mode = 'sandbox-tiers') {
  const vars = { BASE44_APP_ID: 'a'.repeat(24), PADDLE_CATALOG: mode, PADDLE_ENABLED: 'true', PADDLE_ENVIRONMENT: 'sandbox',
    PADDLE_CLIENT_TOKEN: 'test_' + randomBytes(10).toString('hex'),
    PADDLE_API_KEY: 'pdl_sdbx_apikey_' + randomBytes(12).toString('hex'),
    PADDLE_WEBHOOK_SECRET: randomBytes(32).toString('hex'), PADDLE_ANALYTICS_TIERS: 'Pro,Advanced',
    PADDLE_COUNTRY_HEADER: 'cf-ipcountry' };
  let next = 1;
  for (const tier of ['STARTER','PRO','ADVANCED','PREMIUM']) for (const suffix of ['PRODUCT','MONTH','YEAR']) {
    vars['PADDLE_' + tier + '_' + suffix] = (suffix === 'PRODUCT' ? 'pro_' : 'pri_') + String(next++).padStart(26, '0');
  }
  const read = name => vars[name];
  const cfg = settings(read);
  const paddle = new Paddle(vars.PADDLE_API_KEY, { environment: Environment.sandbox });
  const member = { id: 'member', email: 'owner@example.invalid', mp_adult_policy: '2026-11-11', mp_account_deletion_pending: false };
  const db = {};
  for (const name of ['PaddleCustomer','PaddleCheckout','PaddleTransaction','PaddleSubscription','PaddleBuyer']) {
    const schema = JSON.parse(readFileSync('base44/entities/' + name + '.jsonc', 'utf8'));
    expect(Object.values(schema.rls)).toEqual([false,false,false,false]);
    const rows = new Map();
    db[name] = {
      rows,
      async upsert([r], { key }) {
        if (!schema.required.every(k => k in r) || !Object.keys(r).every(k => k in schema.properties)) throw Error('bad row');
        rows.set(JSON.stringify(key.map(k => r[k])), r);
      },
      async filter(query, sort, limit) {
        return [...rows.values()].filter(r => Object.entries(query).every(([k,v]) => r[k] === v))
          .sort((a,b) => b[sort.slice(1)] - a[sort.slice(1)]).slice(0, limit);
      }
    };
  }
  const deps = { read, sdk: () => ({ paddle, environment: cfg.environment }), store: vi.fn(() => db),
    authenticate: async () => member, otherAccess: async () => false };
  function event(type, data, time) {
    return { event_type:type, event_id:'evt_' + time, occurred_at:'2026-12-01T10:00:00.' + String(time).padStart(6,'0') + 'Z', data };
  }
  function deliver(body, mutate = false) {
    const raw = JSON.stringify(body, null, 2);
    const ts = Math.floor(Date.now()/1000);
    const h = createHmac('sha256', vars.PADDLE_WEBHOOK_SECRET).update(ts + ':' + raw).digest('hex');
    return webhook(new Request('https://example.invalid/functions/paddleWebhook', { method:'POST',
      headers: { 'Paddle-Signature': 'ts=' + ts + ';h1=' + h }, body: mutate ? raw.trim() + ' ' : raw }), deps);
  }
  function call(action, other = {}) {
    return billing(new Request('https://example.invalid/functions/paddleBilling', { method:'POST',
      headers:{'cf-ipcountry':'US'}, body:JSON.stringify({action,...other}) }), deps);
  }
  const tier = cfg.catalog[0];
  const price = t => ({ id:t.priceId.month, product_id:t.productId, unit_price:{ currency_code:'USD', amount:t.name==='Premium'?'999':'1000' },
    quantity:{ minimum:1, maximum:1 }, billing_cycle:{interval:'month',frequency:1} });
  const item = t => ({price:price(t), quantity:1, status:'active', recurring:true});
  const customer = { id:'ctm_demo', email:member.email, status:'active' };
  const sub = { billing_cycle:{interval:'month',frequency:1}, id:'sub_demo', customer_id: customer.id, status:'active', items:[item(tier)], transaction_id:'txn_demo' };
  const tx = { id:'txn_demo', subscription_id:sub.id, customer_id:customer.id, status:'completed', currency_code:'USD',
    items:sub.items, payments:[], details:{tax_rates_used:[],line_items:[],totals:{total:'0'}} };
  async function deliverOk(...args) { expect((await deliver(event(...args))).status).toBe(200); }
  const bind = () => db.PaddleCheckout.upsert([{owner_user_id:member.id, environment:'sandbox', customer_id:customer.id,
    transaction_id:tx.id, product_id:tier.productId, price_id:tier.priceId.month}], {key:['environment','transaction_id']});
  const account = () => resolveAccount(db,cfg,member.id);
  return { deliver,deliverOk, event, call, vars, deps, db, cfg, member, paddle, bind, account, sub, tx, customer, item, read };
}

describe('Paddle billing', () => {
  it.each([{ PADDLE_ENABLED:'false' }, { PADDLE_ENABLED:undefined }, { WEB_BILLING_ENABLED:'true' },
    { CREEM_TEST_ENABLED:'true' }, { BASE44_APP_ID:undefined }, { BASE44_APP_ID:'69504b725a07f5aa75aeaf7d' },
    { PADDLE_ENVIRONMENT:'live' }])('blocks the API and signed webhook before SDK or store access %j', async flags => {
    const { deps,vars,call,deliver,event,customer } = setup();
    Object.assign(vars,flags);
    deps.sdk = vi.fn(deps.sdk);
    deps.read = vi.fn(deps.read);
    expect((await call('status')).status).toBe(503);
    expect((await deliver(event('customer.created',customer,1))).status).toBe(503);
    expect(deps.store).not.toHaveBeenCalled();
    expect(deps.sdk).not.toHaveBeenCalled();
    expect(deps.read).not.toHaveBeenCalledWith('PADDLE_API_KEY');
    expect(deps.read).not.toHaveBeenCalledWith('PADDLE_WEBHOOK_SECRET');
  });

  it('verifies the raw signed body through the real SDK before opening the database', async () => {
    const { deliver, event, deps, customer, db } = setup();
    const evt = event('customer.created',customer,1);
    expect((await deliver(evt,true)).status).toBe(401);
    expect(deps.store).not.toHaveBeenCalled();
    expect((await deliver(evt)).status).toBe(200);
    await deliver(evt);
    expect(db.PaddleCustomer.rows.size).toBe(1);
    db.PaddleCustomer.upsert = async () => { throw Error('offline'); };
    expect((await deliver(evt)).status).toBe(503);
    expect((await deliver(event('unrelated.event',{},2))).status).toBe(200);
  });
  it('isolates users, ignores duplicates, mirrors a zero total and upgrades, schedules, and cancels in event order', async () => {
    const { member,deliverOk,bind,account,customer,sub,tx,db,cfg,item } = setup();
    await deliverOk('subscription.created',sub,2);
    await deliverOk('transaction.completed',tx,3);
    await deliverOk('transaction.completed',tx,3);
    await deliverOk('customer.updated',customer,4);
    await deliverOk('customer.created',{ ...customer,email:'old@example.invalid' },1);
    expect((await account()).tiers).toEqual([]);
    await bind();
    expect(db.PaddleTransaction.rows.size).toBe(1);
    expect([...db.PaddleTransaction.rows.values()][0].total).toBe('0');
    expect(await account()).toMatchObject({tiers:['Starter'],analytics:false,canManage:true,customer:{email:member.email}});
    expect((await resolveAccount(db,cfg,'another')).canManage).toBe(false);
    expect((await resolveAccount(db,{...cfg,environment:'live'},member.id)).tiers).toEqual([]);
    const upgraded = { ...sub, items:[item(cfg.catalog[1])] };
    await deliverOk('subscription.updated',upgraded,5);
    expect(await account()).toMatchObject({tiers:['Pro'],analytics:true});
    await deliverOk('subscription.updated',{...upgraded,scheduled_change:{action:'cancel',effective_at:'2027-01-01T00:00:00Z'}},6);
    expect((await account()).analytics).toBe(true);
    await deliverOk('subscription.canceled',{...upgraded,status:'canceled'},9);
    await deliverOk('subscription.updated',upgraded,7);
    expect(await account()).toMatchObject({tiers:[],analytics:false,hasSubscription:false});
  });
  it('accepts a signed trial before completion without granting the same tier to a stranger',async()=>{
    const {deliverOk,bind,sub,account,db,cfg}=setup();
    await bind();
    await deliverOk('subscription.created',{...sub,status:'trialing',scheduled_change:{action:'pause',effective_at:'2027-03-03T00:00:00Z'}},1);
    expect((await account()).tiers).toEqual(['Starter']);
    expect((await resolveAccount(db,cfg,'unknown')).tiers).toEqual([]);
    await deliverOk('subscription.paused',{...sub,status:'paused'},2);
    expect((await account()).tiers).toEqual([]);
  });
  it('requires a bound checkout before accepting a payment link',async()=>{
    const {call, paddle}=setup();
    const get=vi.spyOn(paddle.transactions,'get');
    expect((await call('config',{resume:'txn_'+'a'.repeat(26)})).status).toBe(403);
    expect(get).not.toHaveBeenCalled();
  });
  it.each(['active','trialing','canceled','past_due','paused','unknown'])('checks %s', status => {
    expect(grantsAccess(status)).toBe(['active','trialing'].includes(status));
  });
  it('rejects invalid identities and refuses customer IDs supplied by an authenticated browser', async () => {
    const { call,deps }=setup();
    expect((await call('portal',{customerId:'ctm_other'})).status).toBe(400);
    expect((await call('portal')).status).toBe(403);
    deps.store.mockClear();
    deps.authenticate=async()=>null;
    expect((await call('portal')).status).toBe(401);
    expect(deps.store).not.toHaveBeenCalled();
  });
  it('uses only the member’s linked customer and subscription in the SDK portal session',async()=>{
    const { call,deliverOk,paddle,bind,customer,sub,tx }=setup();
    await bind();
    await deliverOk('customer.created',customer,1);
    await deliverOk('subscription.created',sub,2);
    await deliverOk('transaction.completed',tx,3);
    const create=vi.spyOn(paddle.customerPortalSessions,'create').mockResolvedValue({urls:{general:{overview:'https://sandbox-customer-portal.paddle.com/example'}}});
    expect((await call('portal')).status).toBe(200);
    expect(create).toHaveBeenCalledWith(customer.id,[sub.id]);
    create.mockResolvedValue({urls:{general:{overview:'https://example.invalid/'}}});
    expect((await call('portal')).status).toBe(502);
  });
  it('fails closed without an explicit environment, valid catalog and matching token',async()=>{
    const { vars,call,read }=setup();
    expect(await (await call('config')).json()).not.toHaveProperty('apiKey');
    vars.PADDLE_PRO_MONTH=vars.PADDLE_STARTER_MONTH;
    expect(()=>settings(read)).toThrow();
    vars.PADDLE_ENVIRONMENT='';
    expect((await call('config')).status).toBe(503);
    vars.PADDLE_ENVIRONMENT='live';
    expect(()=>settings(read)).toThrow(/key environment/);
  });
  it('rejects sentinels and absent location',()=>{
    const {read}=setup();
    for (const v of ['OTHERS','XX','ZZ','T1','']) expect(countryCode(new Headers({'cf-ipcountry':v}),read)).toBeUndefined();
    expect(countryCode(new Headers(),read)).toBeUndefined();
    expect(countryCode(new Headers({'cf-ipcountry':'il'}),read)).toBe('IL');
  });
  it('previews the server price, binds a verified email and never accepts a price change',async()=>{
    const {paddle,call,cfg,member,customer,db}=setup();
    const tier=cfg.catalog[0], priceId=tier.priceId.year;
    const quote={priceId,interval:'year',currencyCode:'USD',formattedTotal:'$123.45'};
    const price={id:priceId,productId:tier.productId,status:'active',billingCycle:{interval:'year',frequency:1}};
    vi.spyOn(paddle.pricingPreview,'preview').mockResolvedValue({currencyCode:'USD',details:{lineItems:[{price,quantity:1,formattedTotals:{total:quote.formattedTotal}}]}});
    const create=vi.spyOn(paddle.customers,'create').mockResolvedValue(customer);
    const tx=vi.spyOn(paddle.transactions,'create').mockResolvedValue({id:'txn_abc',customerId:customer.id,items:[{price,quantity:1}],currencyCode:'USD'});
    expect((await call('checkout',{...quote,priceId:'different'})).status).toBe(400);
    expect((await call('checkout',{...quote,formattedTotal:'$1'})).status).toBe(409);
    expect(tx).not.toHaveBeenCalled();
    expect((await call('checkout',quote)).status).toBe(200);
    expect(create).toHaveBeenCalledWith({email:member.email});
    expect(tx).toHaveBeenCalledWith(expect.objectContaining({customerId:customer.id,items:[{priceId,quantity:1}]}));
    expect(db.PaddleCheckout.rows.size).toBe(1);
  });
});

function launch() {
  const ctx = setup('premium');
  const [plan] = ctx.cfg.catalog;
  const price = {id:plan.priceId.month,productId:plan.productId,status:'active',billingCycle:{interval:'month',frequency:1},
    trialPeriod:null,quantity:{minimum:1,maximum:1},unitPrice:{amount:'999',currencyCode:'USD'},unitPriceOverrides:[]};
  const get = vi.spyOn(ctx.paddle.prices,'get').mockResolvedValue(price);
  const quote = {priceId:price.id,interval:'month',formattedTotal:'₪ 36.12',currencyCode:'ILS'};
  return {...ctx,price,get,quote};
}

describe('Monthly Premium launch',()=>{
  it('ignores all prototype settings and requires only the monthly Premium identifiers',()=>{
    const {vars,read,cfg}=setup('premium');
    expect(cfg.analytics).toEqual(['Premium']);
    expect(cfg.catalog).toEqual([{name:'Premium',productId:vars.PADDLE_PREMIUM_PRODUCT,priceId:{month:vars.PADDLE_PREMIUM_MONTH}}]);
    for (const key of Object.keys(vars)) if (/^PADDLE_(STARTER|PRO_|ADVANCED|ANALYTICS|CATALOG|PREMIUM_YEAR)/.test(key)) delete vars[key];
    expect(settings(read)).toEqual(cfg);
    delete vars.PADDLE_PREMIUM_MONTH;
    expect(()=>settings(read)).toThrow(/PREMIUM_MONTH/);
  });
  it('refuses multi-tier mode in Live even with all six prototype prices populated',()=>{
    const {vars,read}=setup('premium');
    vars.PADDLE_ENVIRONMENT='live';
    vars.PADDLE_CLIENT_TOKEN='live_'+randomBytes(10).toString('hex');
    vars.PADDLE_API_KEY='pdl_live_apikey_'+randomBytes(12).toString('hex');
    expect(settings(read).catalog.map(plan=>plan.name)).toEqual(['Premium']);
    for (const value of ['sandbox-tiers','tiers','Premium','annual']) {
      vars.PADDLE_CATALOG=value;
      expect(()=>settings(read)).toThrow(/catalog/);
    }
  });
  it('exposes only Premium and refuses annual, unknown or multiple units before checkout',async()=>{
    const {call,cfg,vars,quote,get,paddle}=launch();
    const preview=vi.spyOn(paddle.pricingPreview,'preview').mockRejectedValue(new Error('unexpected preview'));
    const response=await (await call('config')).json();
    expect(response.catalog).toEqual([{...cfg.catalog[0],analytics:true}]);
    expect(response.mode).toBe('premium');
    expect(response).not.toHaveProperty('apiKey');
    expect(get).toHaveBeenCalledWith(vars.PADDLE_PREMIUM_MONTH);
    for (const invalid of [{interval:'year'},{priceId:vars.PADDLE_PREMIUM_YEAR},{priceId:vars.PADDLE_STARTER_MONTH},
      {priceId:vars.PADDLE_PRO_MONTH},{priceId:vars.PADDLE_ADVANCED_YEAR},{quantity:2},{quantity:0},{priceId:undefined}]) {
      expect((await call('checkout',{...quote,...invalid})).status).toBe(400);
    }
    expect(preview).not.toHaveBeenCalled();
  });
  it.each([
    ['inactive',{status:'archived'}], ['wrong product',{productId:'pro_other'}],
    ['trial',{trialPeriod:{interval:'day',frequency:7}}], ['annual',{billingCycle:{interval:'year',frequency:1}}],
    ['every other month',{billingCycle:{interval:'month',frequency:2}}],
    ['wrong amount',{unitPrice:{amount:'1000',currencyCode:'USD'}}],
    ['wrong currency',{unitPrice:{amount:'999',currencyCode:'EUR'}}],
    ['manual override',{unitPriceOverrides:[{countryCodes:['US']}]}],
    ['variable quantity',{quantity:{minimum:1,maximum:2}}],
  ])('blocks a changed catalog before rendering or creating a checkout (%s)',async(_,change)=>{
    const {get,price,call,quote}=launch();
    get.mockResolvedValue({...price,...change});
    for (const action of ['config','checkout']) {
      const response=await call(action,quote);
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({error:'OFFER_MISMATCH'});
    }
  });
  it('checks the offer again on a resumed payment link and blocks trials', async()=>{
    const {db,paddle,member,price,customer,call}=launch();
    const resume='txn_'+'a'.repeat(26);
    await db.PaddleCheckout.upsert([{owner_user_id:member.id,environment:'sandbox',customer_id:customer.id,
      transaction_id:resume,product_id:price.productId,price_id:price.id}],{key:['environment','transaction_id']});
    const tx={id:resume,customerId:customer.id,status:'ready',items:[{price,quantity:1}]};
    const get=vi.spyOn(paddle.transactions,'get').mockResolvedValue(tx);
    expect((await call('config',{resume})).status).toBe(200);
    get.mockResolvedValue({...tx,items:[{price:{...price,trialPeriod:{interval:'day',frequency:7}},quantity:1}]});
    expect((await call('config',{resume})).status).toBe(403);
  });
  it('keeps the localized total and grants Premium analytics only after signed fulfillment',async()=>{
    const {call,paddle,price,quote,customer,deliverOk,account,tx,sub}=launch();
    const line={price,quantity:1,formattedTotals:{total:quote.formattedTotal}};
    vi.spyOn(paddle.pricingPreview,'preview').mockResolvedValue({currencyCode:quote.currencyCode,details:{lineItems:[line]}});
    vi.spyOn(paddle.customers,'create').mockResolvedValue(customer);
    const create=vi.spyOn(paddle.transactions,'create').mockResolvedValue({
      id:tx.id,customerId:customer.id,items:[{price,quantity:1}],currencyCode:quote.currencyCode});
    expect((await call('checkout',{...quote,formattedTotal:'$9.99'})).status).toBe(409);
    expect(create).not.toHaveBeenCalled();
    expect((await call('checkout',quote)).status).toBe(200);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({items:[{priceId:price.id,quantity:1}],currencyCode:'ILS'}));
    expect((await account()).analytics).toBe(false);
    await deliverOk('customer.created',customer,1);
    await deliverOk('subscription.created',sub,2);
    await deliverOk('transaction.completed',{...tx,currency_code:'ILS'},3);
    expect(await account()).toMatchObject({tiers:['Premium'],analytics:true,canManage:true});
    expect((await call('checkout',quote)).status).toBe(409);
    await deliverOk('subscription.updated',{...sub,scheduled_change:{action:'cancel',effective_at:'2027-01-01T00:00:00Z'}},4);
    expect((await account()).analytics).toBe(true);
    await deliverOk('subscription.canceled',{...sub,status:'canceled'},5);
    expect(await account()).toMatchObject({tiers:[],analytics:false});
  });
});
