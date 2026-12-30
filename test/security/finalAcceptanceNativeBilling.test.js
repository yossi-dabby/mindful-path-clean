import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as policy from '../../base44/shared/billingPolicy.ts';
import { isPremiumSubscription } from '../../src/components/subscription/subscriptionReadiness.js';

const PRODUCT='mindful_path_premium_monthly';
const USER={id:'synthetic-a',email:'a@example.test',role:'user'};
const mainApp='69504b725a07f5aa75aeaf7d';
const testApp='a'.repeat(24);
const syntheticKey='SYNTHETIC_API_KEY';
function setup(mode,{entitlement={product_identifier:PRODUCT,expires_date:'2099-01-01T00:00:00Z'},product={store:'play_store',is_sandbox:false},allowSandbox=false,rows=[],user=USER,payload,providerError=false,flags={}}={}) {
  const text=readFileSync('base44/functions/'+mode+'/entry.ts','utf8').replace(/^import .*;\n/gm,'');
  const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
  const env={BASE44_APP_ID:mainApp,NATIVE_BILLING_ENABLED:'true',REVENUECAT_SECRET_API_KEY:syntheticKey,REVENUECAT_WEBHOOK_AUTHORIZATION:'Bearer synthetic-hook',REVENUECAT_ALLOW_SANDBOX:allowSandbox?'true':'false',...flags};
  const entities={
    User:{get:vi.fn(async()=>user)},
    Subscription:{filter:vi.fn(async()=>rows),update:vi.fn(async()=>({id:'owned'})),create:vi.fn(async()=>({id:'new'}))},
    RevenueCatProcessedEvent:{filter:vi.fn(async()=>[]),create:vi.fn(async()=>({}))}
  };
  const fetchMock=vi.fn(async()=>providerError?new Response('private provider detail',{status:503}):Response.json(payload??{subscriber:{entitlements:entitlement?{premium:entitlement}:{},subscriptions:{[PRODUCT]:product}}}));
  const log={error:vi.fn()};
  let handler;
  const read=vi.fn(k=>env[k]);
  new Function('Deno','createClientFromRequest','fetch','console','nativeEnabled','nativePurchaseAllowed',js)({env:{get:read},serve:f=>handler=f},()=>({auth:{me:async()=>user},asServiceRole:{entities}}),fetchMock,log,policy.nativeEnabled,policy.nativePurchaseAllowed);
  const call=async()=>{const req=new Request('https://synthetic.example.test/',{method:'POST',headers:{Authorization:'Bearer synthetic-hook'},body:JSON.stringify(mode==='revenueCatWebhook'?{event:{id:'e1',type:'RENEWAL',app_user_id:USER.id}}:{})});const res=await handler(req);return {status:res.status,body:await res.json()}};
  return {entities,fetchMock,call,log,read};
}
for(const mode of ['verifyNativeEntitlement','revenueCatWebhook']) describe(mode+' actual handler',()=>{
  it.each([null,'invalid','',undefined])('rejects missing or malformed monthly expiry %j',async expires_date=>{
    const h=setup(mode,{entitlement:{product_identifier:PRODUCT,expires_date}});
    expect((await h.call()).status).toBe(502);
    expect(h.entities.Subscription.create).not.toHaveBeenCalled();
    expect(h.entities.Subscription.update).not.toHaveBeenCalled();
  });
  it('accepts a valid production monthly entitlement',async()=>{
    const h=setup(mode);
    const result=await h.call();expect(result.status).toBe(200);expect(result.body.active).toBe(true);
    expect(h.entities.Subscription.create).toHaveBeenCalledWith(expect.objectContaining({owner_user_id:USER.id,created_by:USER.email,entitlement_active:true,environment:'production'}));
    expect(h.fetchMock.mock.calls[0][0]).toContain('/subscribers/synthetic-a');
    expect(h.fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
  it('does not enable an expired purchase',async()=>{
    const h=setup(mode,{entitlement:{product_identifier:PRODUCT,expires_date:'2020-01-01T00:00:00Z'}});
    expect((await h.call()).body.active).toBe(false);
    expect(h.entities.Subscription.create).toHaveBeenCalledWith(expect.objectContaining({entitlement_active:false}));
  });
  it('does not grant an unapproved product',async()=>{
    const h=setup(mode,{entitlement:{product_identifier:'unexpected',expires_date:'2099-01-01T00:00:00Z'}});
    expect((await h.call()).body.active).toBe(false);
  });
  it('requires explicit sandbox approval before any subscription write',async()=>{
    const h=setup(mode,{product:{store:'play_store',is_sandbox:true}});
    expect((await h.call()).status).toBe(409);expect(h.entities.Subscription.create).not.toHaveBeenCalled();
    const lab=setup(mode,{product:{store:'play_store',is_sandbox:true},allowSandbox:true,flags:{BASE44_APP_ID:testApp}});
    expect((await lab.call()).body.active).toBe(true);
    expect(lab.entities.Subscription.create).toHaveBeenCalledWith(expect.objectContaining({environment:'sandbox'}));
  });
  it.each([{NATIVE_BILLING_ENABLED:undefined},{NATIVE_BILLING_ENABLED:'false'},
    {NATIVE_BILLING_ENABLED:'TRUE'},{CREEM_TEST_ENABLED:'true'},{BASE44_APP_ID:undefined}])(
    'keeps disabled or mixed settings closed even with credentials %j',async flags=>{
      const h=setup(mode,{flags});
      expect((await h.call()).status).toBe(503);
      expect(h.read).not.toHaveBeenCalledWith('REVENUECAT_SECRET_API_KEY');
      expect(h.read).not.toHaveBeenCalledWith('REVENUECAT_WEBHOOK_AUTHORIZATION');
      expect(h.fetchMock).not.toHaveBeenCalled();
      expect(h.entities.RevenueCatProcessedEvent.filter).not.toHaveBeenCalled();
      expect(h.entities.Subscription.create).not.toHaveBeenCalled();
      expect(h.entities.Subscription.update).not.toHaveBeenCalled();
    });
  it('rejects a sandbox result in production and a live result in the test copy',async()=>{
    for(const [app, sandbox] of [[mainApp,true],[testApp,false]]) {
      const h=setup(mode,{product:{store:'play_store',is_sandbox:sandbox},allowSandbox:true,flags:{BASE44_APP_ID:app}});
      expect((await h.call()).status).toBe(409);
      expect(h.entities.Subscription.create).not.toHaveBeenCalled();
      expect(h.entities.Subscription.update).not.toHaveBeenCalled();
    }
  });
  it('rejects unconfirmed store or environment',async()=>{
    for(const product of [{store:'play_store'},{store:'unknown',is_sandbox:false}]){
      const h=setup(mode,{product});expect((await h.call()).status).toBe(502);expect(h.entities.Subscription.create).not.toHaveBeenCalled();
    }
  });
  it('rejects foreign and duplicate subscription rows',async()=>{
    for(const rows of [[{id:'foreign',owner_user_id:'b',created_by:'b@example.test'}],[{id:'one',owner_user_id:USER.id,created_by:USER.email},{id:'two',owner_user_id:USER.id,created_by:USER.email}]]){
      const h=setup(mode,{rows});expect((await h.call()).status).toBe(409);expect(h.entities.Subscription.update).not.toHaveBeenCalled();
    }
  });
  it('does not overwrite another billing provider on restore',async()=>{
    const h=setup(mode,{entitlement:null,rows:[{id:'owned',owner_user_id:USER.id,created_by:USER.email,billing_provider:'stripe'}]});
    expect((await h.call()).status).toBe(409);expect(h.entities.Subscription.update).not.toHaveBeenCalled();
  });
  it('does not turn an upstream failure or malformed payload into a free or premium write',async()=>{
    for(const options of [{providerError:true},{payload:{subscriber:{}}}]){
      const h=setup(mode,options);expect((await h.call()).status).toBe(502);expect(h.entities.Subscription.create).not.toHaveBeenCalled();
    }
  });
  it('does not recreate subscriptions during account deletion',async()=>{
    const h=setup(mode,{user:{...USER,mp_account_deletion_pending:true}});
    await h.call();expect(h.fetchMock).not.toHaveBeenCalled();expect(h.entities.Subscription.create).not.toHaveBeenCalled();
  });
});
describe('native access in the client',()=>{
  it('rejects old RevenueCat records without an expiry but keeps existing manual access rules',()=>{
    expect(isPremiumSubscription({billing_provider:'revenuecat',plan_type:'premium',status:'active',entitlement_active:true})).toBe(false);
    expect(isPremiumSubscription({billing_provider:'manual',plan_type:'premium',status:'active'})).toBe(true);
  });
});
