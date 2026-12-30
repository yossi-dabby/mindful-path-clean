import { describe, expect, it, vi } from 'vitest';
import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { billing, webhook } from '../../base44/shared/creemTestHandlers.ts';
import { verifyFirstPeriod, hostedUrl, productCheck } from '../../base44/shared/creemTestPolicy.ts';

const schema = JSON.parse(readFileSync('base44/entities/CreemTestCheckout.jsonc','utf8'));
const endpoint = 'https://example.invalid';
const post = body => new Request(endpoint, { method:'POST', body:JSON.stringify(body) });

function setup() {
  const app = 'a'.repeat(24);
  const user = { id:'b'.repeat(24), is_verified:true, email:'test@example.invalid',
    mp_account_deletion_pending:false, mp_adult_policy:'2026-11-11' };
  const product = { id:'prod_abc', mode:'test', status:'active', currency:'USD',
    billing_type:'recurring', billing_period:'every-month', price:999 };
  const vars = { CREEM_TEST_ENABLED:'true', CREEM_MODE:'test', PADDLE_ENABLED:'false',
    WEB_BILLING_ENABLED:'false', CREEM_TEST_APP_ID:app, BASE44_APP_ID:app,
    CREEM_TEST_RETURN_ORIGIN:'https://copy-aaaaaaaa.base44.app', CREEM_TEST_USER_ID:user.id,
    CREEM_TEST_PRODUCT_ID:product.id, CREEM_TEST_API_KEY:'creem_test_' + randomBytes(16).toString('hex'),
    CREEM_TEST_WEBHOOK_SECRET:randomBytes(24).toString('hex') };
  const rows = [];
  const table = {
    filter: async q => structuredClone(rows.filter(r=>r.owner_user_id===q.owner_user_id)),
    create: async input => {
      expect(schema.required.every(k=>k in input)).toBe(true);
      rows.push({id:'row'+rows.length,...input});
      return structuredClone(rows.at(-1));
    },
    updateMany: async (q,op) => {
      const row = rows.find(r=>Object.keys(q).every(k=>r[k]===q[k]));
      if(!row) return {updated:0};
      expect(Object.keys(op.$set).every(k=>k in schema.properties)).toBe(true);
      Object.assign(row,op.$set);
      if(op.$addToSet) row.event_ids=[...new Set([...(row.event_ids||[]),op.$addToSet.event_ids])];
      return {updated:1};
    },
  };
  const date = delta => new Date(Date.now()+delta).toISOString();
  const order = { id:'ord_a',product:product.id,mode:'test',customer:'cust_owner', amount:999,
    currency:'USD', sub_total:999, tax_amount:0, discount_amount:999,amount_due:0,amount_paid:0,
    status:'paid',type:'recurring',transaction:'tran_a',discount:'dis_a',created_at:date(-61000) };
  const s = {id:'sub_a',customer:'cust_owner',product:product.id,mode:'test',status:'active',
    last_transaction_id:'tran_a',current_period_start_date:date(-1000),current_period_end_date:date(30*86400000),
    items:[{product_id:product.id,units:1}]};
  const c = { id:'ch_a',mode:'test',status:'pending',product,units:1,customer:s.customer,subscription:s.id,
    checkout_url:'https://www.creem.io/test/checkout/prod_abc/ch_a', order,
    discount:{id:'dis_a',type:'percentage',amount:100,duration:'once'} };
  // Shape observed on the hosted 100% test order. No real account IDs.
  const tx = { id:'tran_a', mode:'test', subscription:s.id, order:order.id, status:'paid',
    amount:999,amount_paid:0,currency:'USD',type:'invoice',tax_amount:0,discount_amount:0,
    refunded_amount:null,customer:null };
  const cancellations = [];
  const fetch = vi.fn(async (url,opts)=>{
    expect(url.startsWith('https://test-api.creem.io/v1/')).toBe(true);
    expect(opts.headers['x-api-key']).toBe(vars.CREEM_TEST_API_KEY);
    expect(opts.redirect).toBe('manual');
    if(opts.method==='POST' && url.endsWith('/cancel')){
      cancellations.push({url,body:JSON.parse(opts.body)});
      return Response.json({...s,status:'scheduled_cancel'});
    }
    if(opts.method==='POST'){
      expect(url.endsWith('/checkouts')).toBe(true);
      const data=JSON.parse(opts.body);
      expect(data).toEqual({product_id:product.id, units:1,request_id:rows[0].request_id,
        success_url:vars.CREEM_TEST_RETURN_ORIGIN+'/AdvancedAnalytics?billing=creem-test'});
      c.request_id=data.request_id;
    }
    return Response.json(url.includes('/products/')?product:url.includes('/subscriptions?')?s:
      url.includes('/transactions?')?tx:c);
  });
  const deps = {read:key=>vars[key],authenticate:async()=>user,otherAccess:async()=>false,
    fetch,store:vi.fn(()=>table)};
  const run = action=>billing(post({action}),deps);
  const start = async()=>{
    const res=await run('start');
    expect(await res.json()).toEqual({mode:'test',url:c.checkout_url});
  };
  const status = async()=> (await run('status')).json();
  const send = async (eventType='checkout.completed', object=c, eid='evt_a', change='')=>{
    const body=JSON.stringify({id:eid,eventType,object},null,2);
    const sig=createHmac('sha256',vars.CREEM_TEST_WEBHOOK_SECRET).update(body).digest('hex');
    return webhook(new Request(endpoint,{method:'POST',body:body+change,headers:{'creem-signature':sig}}),deps);
  };
  return {user,vars,rows,product,c,s,tx,order,fetch,deps,send,start,run,status,cancellations};
}

describe('Private Creem checkout rehearsal',()=>{
  it.each([301,302,303,307,308])('rejects an HTTP %i redirect without following it or starting a checkout',async status=>{
    const {fetch,run,rows}=setup();
    fetch.mockResolvedValueOnce(new Response(null,{status,headers:{Location:'https://example.invalid/other'}}));
    const result=await run('start');
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({active:false});
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1].redirect).toBe('manual');
    expect(rows).toHaveLength(0);
  });
  it('reconciles payment and completion delivered together without another provider write',async()=>{
    const t=setup();await t.start();t.c.status='completed';
    const result=await Promise.all([t.send('subscription.paid',t.s,'evt_paid'),t.send()]);
    expect(result.map(r=>r.status)).toEqual([200,200]);
    expect(t.rows[0].event_ids.sort()).toEqual(['evt_a','evt_paid']);
    expect(t.rows[0].checkout_signed).toBe(true);
    expect(await t.status()).toMatchObject({active:true,state:'active'});
    expect(t.fetch.mock.calls.filter(([,init])=>init.method==='POST')).toHaveLength(1);
  });
  it('keeps access closed until the matching signed checkout follows the payment',async()=>{
    const t=setup();await t.start();t.c.status='completed';
    await t.send('subscription.paid',t.s,'evt_paid');
    expect(await t.status()).toEqual({active:false,state:'awaiting_signature'});
    await t.send();
    expect((await t.status()).active).toBe(true);
  });
  it('rechecks status if confirmation lands during a read and never repeats cancellation',async()=>{
    const t=setup();await t.start();t.c.status='completed';await t.send();
    await t.run('scheduleCancellation');
    const normal=t.fetch.getMockImplementation();
    let changed=false;
    t.fetch.mockImplementation(async(url,init)=>{
      const result=await normal(url,init);
      if(!changed && url.includes('transactions?')){
        changed=true;
        t.s.status='scheduled_cancel';
        await t.send('subscription.scheduled_cancel',t.s,'evt_end');
      }
      return result;
    });
    expect(await t.status()).toMatchObject({active:true,state:'scheduled_cancel'});
    expect(t.cancellations).toHaveLength(1);
  });
  it('never grants access if a dispute arrives while reading the paid state',async()=>{
    const t=setup();await t.start();t.c.status='completed';await t.send();
    const normal=t.fetch.getMockImplementation();
    t.fetch.mockImplementationOnce(async(url,init)=>{
      await t.send('dispute.created',{id:'obj_one',mode:'test',transaction:t.tx.id},'evt_hold');
      return normal(url,init);
    });
    expect((await t.status()).active).toBe(false);
    expect(t.rows[0].blocked).toBe(true);
  });
  it('stops after one lost-revision retry and requests provider redelivery',async()=>{
    const t=setup();await t.start();t.c.status='completed';
    const db=t.deps.store();
    db.updateMany=vi.fn(async()=>({updated:0}));
    expect((await t.send()).status).toBe(503);
    expect(db.updateMany).toHaveBeenCalledTimes(2);
    expect((await t.status()).active).toBe(false);
  });
  it.each([{CREEM_TEST_ENABLED:'false'},{CREEM_MODE:'live'},{BASE44_APP_ID:undefined},
    {CREEM_TEST_APP_ID:'b'.repeat(24)},{NATIVE_BILLING_ENABLED:'true'},{PADDLE_ENABLED:'TRUE'},
    {WEB_BILLING_ENABLED:'true'},{CREEM_TEST_RETURN_ORIGIN:'https://app.mindful-path.me'},
    {BASE44_APP_ID:'69504b725a07f5aa75aeaf7d',CREEM_TEST_APP_ID:'69504b725a07f5aa75aeaf7d',
      CREEM_TEST_RETURN_ORIGIN:'https://mindful-path-75aeaf7d.base44.app'}])(
    'rejects both test paths before touching private credentials or storage %j',async flags=>{
      const t=setup();
      Object.assign(t.vars,flags);
      t.deps.read=vi.fn(t.deps.read);
      expect((await t.run('start')).ok).toBe(false);
      expect((await t.send()).ok).toBe(false);
      expect(t.deps.read).not.toHaveBeenCalledWith('CREEM_TEST_API_KEY');
      expect(t.deps.read).not.toHaveBeenCalledWith('CREEM_TEST_WEBHOOK_SECRET');
      expect(t.deps.store).not.toHaveBeenCalled();
      expect(t.fetch).not.toHaveBeenCalled();
    });
  it('disables writes on main, Live, misconfiguration, mixed providers and unrelated accounts',async()=>{
    for(const bad of [{CREEM_TEST_ENABLED:undefined},{CREEM_MODE:'live'},{CREEM_TEST_API_KEY:'x'},
      {CREEM_TEST_WEBHOOK_SECRET:''},{CREEM_TEST_RETURN_ORIGIN:'https://app.mindful-path.me'},
      {PADDLE_ENABLED:'true'},{WEB_BILLING_ENABLED:'true'},{CREEM_TEST_USER_ID:'c'.repeat(24)},
      {BASE44_APP_ID:'69504b725a07f5aa75aeaf7d',CREEM_TEST_APP_ID:'69504b725a07f5aa75aeaf7d',
        CREEM_TEST_RETURN_ORIGIN:'https://mindful-path-75aeaf7d.base44.app'}]){
      const t=setup();Object.assign(t.vars,bad);
      expect((await t.run('start')).ok).toBe(false);
      expect(t.fetch).not.toHaveBeenCalled();expect(t.rows).toHaveLength(0);
    }
    expect(Object.values(schema.rls)).toEqual([false,false,false,false]);
  });
  it('authenticates before reading the test table, rejects identity injection and duplicate subscriptions',async()=>{
    const t=setup();
    for(const patch of [{disabled:true},{mp_adult_policy:''},{mp_account_deletion_pending:true},{is_verified:false}]){
      t.deps.authenticate=async()=>({...t.user,...patch});
      expect((await t.run('start')).status).toBe(403);
    }
    t.deps.authenticate=async()=>null;
    expect((await t.run('status')).status).toBe(401);
    t.deps.authenticate=async()=>t.user;
    expect((await billing(post({action:'start',customer_id:'cust_injected'}),t.deps)).status).toBe(400);
    expect(t.deps.store).not.toHaveBeenCalled();
    t.deps.otherAccess=async()=>true;
    expect((await t.run('start')).status).toBe(409);
    expect(t.fetch).not.toHaveBeenCalled();
  });
  it('only uses a pending Creem Test URL, one request ID and one hosted session',async()=>{
    const t=setup();await t.start();await t.start();
    expect(t.fetch.mock.calls.filter(([,v])=>v.method==='POST')).toHaveLength(1);
    for(const checkout_url of ['https://creem.io.evil.invalid/test/checkout/prod_abc/ch_a',
      'https://creem.io/checkout/prod_abc/ch_a','https://creem.io/test/checkout/prod_abc/ch_b'])
      expect(()=>hostedUrl({...t.c,checkout_url},t.rows[0])).toThrow();
    for(const change of [{price:1},{currency:'EUR'},{mode:'live'},{trial_period_days:1},{pay_what_you_want:true}])
      expect(()=>productCheck({...t.product,...change},t.product.id)).toThrow();
  });
  it('verifies raw bytes before any privileged read and refuses foreign checkouts',async()=>{
    const t=setup();
    expect((await t.send('checkout.completed',t.c,'evt_x',' ')).status).toBe(401);
    expect((await t.send('checkout.completed',{...t.c,mode:'live'})).status).toBe(403);
    expect(t.deps.store).not.toHaveBeenCalled();
    await t.start();t.c.status='completed';
    await t.send('checkout.completed',{...t.c,request_id:'foreign'});
    expect((await t.status()).active).toBe(false);
  });
  it('supports the one-time full discount, duplicate deliveries, manual resends and immediate cancellation',async()=>{
    const t=setup();await t.start();t.c.status='completed';
    expect((await t.status()).active).toBe(false);
    expect((await t.send('subscription.paid',t.s,'evt_early')).status).toBe(200);
    expect((await t.status()).active).toBe(false);
    expect((await t.send()).status).toBe(200);
    expect((await t.status()).active).toBe(true);
    await t.send();await t.send('checkout.completed',t.c,'evt_resend');
    expect(t.rows[0].event_ids).toEqual(['evt_early','evt_a','evt_resend']);
    t.s.status='scheduled_cancel';
    expect((await t.status()).active).toBe(true);
    t.s.status='canceled';
    expect((await t.send('subscription.canceled',t.s,'evt_cancel')).status).toBe(200);
    t.s.status='active';
    await t.send('subscription.paid',t.s,'evt_late');
    expect((await t.status()).active).toBe(false);
    expect((await t.run('start')).status).toBe(409);
  });
  it('rejects changing, unproven or extended discounts and mismatched owners or transactions',async()=>{
    const t=setup();await t.start();t.c.status='completed';
    const verify=(c=t.c,s=t.s,tx=t.tx)=>verifyFirstPeriod(c,s,tx,t.rows[0],Date.now());
    for(const change of [{duration:'forever'},{id:'dis_other'},{amount:99},{mode:'live'}])
      expect(()=>verify({...t.c,discount:{...t.c.discount,...change}})).toThrow();
    for(const change of [{customer:'cust_other'},{transaction:'tx_other'},{amount_due:1},{discount_amount:0}])
      expect(()=>verify({...t.c,order:{...t.order,...change}})).toThrow();
    for(const change of [{order:'ord_other'},{subscription:'sub_other'},{customer:'cust_other'},
      {discount_amount:5},{refunded_amount:1},{tax_amount:1},{mode:'live'}])
      expect(()=>verify(t.c,t.s,{...t.tx,...change})).toThrow();
    for(const change of [{status:'trialing'},{current_period_end_date:new Date(0).toISOString()},
      {current_period_end_date:new Date(Date.now()+60*86400000).toISOString()}])
      expect(()=>verify(t.c,{...t.s,...change})).toThrow();
  });
  it('grants verified standard payment and freezes access after a matching refund',async()=>{
    const t=setup();await t.start();t.c.status='completed';delete t.c.discount;
    Object.assign(t.order,{amount_due:999,amount_paid:999,discount_amount:0,discount:null});
    Object.assign(t.tx,{amount_paid:999,customer:t.s.customer});
    expect((await t.send()).status).toBe(200);
    expect((await t.status()).active).toBe(true);
    await t.send('refund.created',{id:'ref_1',mode:'test',transaction:'tran_other'},'evt_other');
    expect((await t.status()).active).toBe(true);
    await t.send('refund.created',{id:'ref_2',mode:'test',transaction:t.tx.id},'evt_refund');
    expect((await t.status()).active).toBe(false);
  });
  it('does not reuse stale verification or create a second session after an ambiguous response',async()=>{
    const t=setup();t.fetch.mockImplementationOnce(async()=>Response.json(t.product))
      .mockRejectedValueOnce(Error('upstream'));
    expect((await t.run('start')).status).toBe(503);
    expect((await t.run('start')).status).toBe(409);
    expect(t.rows).toHaveLength(1);
    const u=setup();await u.start();u.c.status='completed';await u.send();
    u.fetch.mockRejectedValueOnce(Error('secret error details'));
    expect(await u.status()).toEqual({active:false});
  });
});

describe('End-of-period cancellation on the private copy',()=>{
  const action='scheduleCancellation';
  async function active(){
    const t=setup();await t.start();t.c.status='completed';
    expect((await t.send()).status).toBe(200);
    return t;
  }
  it('schedules the verified subscription once, waits for provider confirmation and closes on expiry',async()=>{
    const t=await active();
    const replies=await Promise.all([t.run(action),t.run(action)]);
    expect(replies.filter(r=>r.status===202)).toHaveLength(1);
    expect(t.cancellations).toEqual([{url:'https://test-api.creem.io/v1/subscriptions/sub_a/cancel',
      body:{mode:'scheduled',onExecute:'cancel'}}]);
    await t.send('subscription.paid',t.s,'evt_late');
    expect(await t.status()).toMatchObject({active:true,state:'cancel_pending'});
    expect((await t.run(action)).ok).toBe(false);
    t.s.status='scheduled_cancel';
    expect((await t.send('subscription.scheduled_cancel',t.s,'evt_end')).status).toBe(200);
    expect(await t.status()).toMatchObject({active:true,state:'scheduled_cancel',expiresAt:t.s.current_period_end_date});
    expect((await t.run(action)).status).toBe(200);
    expect(t.cancellations).toHaveLength(1);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(t.s.current_period_end_date));
      expect((await t.status()).active).toBe(false);
      expect((await t.run(action)).ok).toBe(false);
    } finally { vi.useRealTimers(); }
    t.s.status='canceled';
    await t.send('subscription.canceled',t.s,'evt_canceled');
    expect((await t.status()).active).toBe(false);
    expect((await t.run(action)).ok).toBe(false);
    expect(t.cancellations).toHaveLength(1);
  });
  it('refuses user-supplied identifiers, unauthorized callers, Live and other checkouts',async()=>{
    const t=setup();
    expect((await t.run(action)).status).toBe(409);
    await t.start();t.c.status='completed';
    expect((await t.run(action)).status).toBe(409);
    await t.send();
    expect((await billing(post({action,subscription_id:'sub_other'}),t.deps)).status).toBe(400);
    const user=t.user.id;t.user.id='c'.repeat(24);
    expect((await t.run(action)).status).toBe(403);
    t.user.id=user;t.vars.CREEM_MODE='live';
    expect((await t.run(action)).ok).toBe(false);
    t.vars.CREEM_MODE='test';t.c.subscription=t.s.id='sub_other';
    expect((await t.run(action)).ok).toBe(false);
    expect(t.cancellations).toHaveLength(0);
  });
  it('cannot cancel after a refund or a disputed transaction',async()=>{
    for (const type of ['refund.created','dispute.created']) {
      const t=await active();
      await t.send(type,{id:'obj_one',mode:'test',transaction:t.tx.id},'evt_hold');
      expect((await t.run(action)).status).toBe(409);
      expect(t.cancellations).toHaveLength(0);
    }
  });
  it('does not retry an ambiguous provider write or infer success from it',async()=>{
    const t=await active();
    const normal=t.fetch.getMockImplementation();
    t.fetch.mockImplementation(async(url,opts)=>{
      const response=await normal(url,opts);
      if(url.endsWith('/cancel')) throw new Error('lost response');
      return response;
    });
    expect((await t.run(action)).status).toBe(503);
    expect(await t.status()).toMatchObject({state:'cancel_pending',active:true});
    expect((await t.run(action)).ok).toBe(false);
    expect(t.cancellations).toHaveLength(1);
    t.s.status='scheduled_cancel';
    expect(await t.status()).toMatchObject({state:'scheduled_cancel',active:true});
  });
});
