import { afterEach, expect, it, vi } from 'vitest';

const sdk=vi.hoisted(()=>({ invoke:vi.fn(), native:vi.fn() }));
vi.mock('@capacitor/core',()=>({ Capacitor:{isNativePlatform:sdk.native} }));
vi.mock('@/api/base44Client',()=>({ base44:{ functions:{ invoke:sdk.invoke } } }));

async function open({test=true, native=false, enabled=true, host='copy-aaaaaaaa.base44.app', paddle=false}={}) {
  vi.resetModules();
  sdk.native.mockReturnValue(native);
  vi.stubEnv('VITE_WEB_BILLING_ENABLED',String(enabled));
  vi.stubEnv('VITE_SUBSCRIPTIONS_ENABLED','true');
  vi.stubEnv('VITE_PADDLE_ENABLED',String(paddle));
  vi.stubEnv('VITE_CREEM_TEST_ENABLED',String(test));
  const location=new URL('https://'+host+'/AdvancedAnalytics?lang=he');
  location.assign=vi.fn();
  vi.stubGlobal('window',{location,history:{replaceState:vi.fn()}});
  vi.stubGlobal('document',{title:'Review'});
  return import('../../src/components/subscription/webBilling.js');
}
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetAllMocks();});
it('keeps the Stripe checkout and confirmation when Creem test is off',async()=>{
  const web=await open({test:false,host:'app.mindful-path.me'});
  sdk.invoke.mockResolvedValueOnce({data:{url:'https://checkout.stripe.com/pay'}})
    .mockResolvedValueOnce({data:{active:true}});
  await web.startWebMonthlyCheckout();
  expect(sdk.invoke).toHaveBeenCalledWith('createCheckoutSession',expect.objectContaining({planId:'premium_monthly'}));
  expect(window.location.assign).toHaveBeenCalledWith('https://checkout.stripe.com/pay');
  window.location.search='?billing=success&session_id=cs_test_123';
  expect(await web.confirmWebCheckoutFromCurrentUrl()).toEqual({active:true});
  expect(sdk.invoke).toHaveBeenCalledWith('confirmStripeCheckout',{sessionId:'cs_test_123'});
});
it('will not open either checkout on native, mixed settings, disabled builds or a live domain in test mode',async()=>{
  for(const cfg of [{native:true},{enabled:false},{paddle:true},{host:'app.mindful-path.me'},{host:'mindful-path-75aeaf7d.base44.app'}]){
    const web=await open(cfg);
    await expect(web.startWebMonthlyCheckout()).rejects.toThrow();
    expect(sdk.invoke).not.toHaveBeenCalled();
    expect(window.location.assign).not.toHaveBeenCalled();
  }
});
it('does not forward identity or accept a redirect as evidence',async()=>{
  const web=await open();
  const url='https://www.creem.io/test/checkout/prod_fixture/ch_fixture';
  sdk.invoke.mockResolvedValueOnce({data:{mode:'test',url}});
  await web.startWebMonthlyCheckout();
  expect(sdk.invoke).toHaveBeenCalledWith('creemTestBilling',{action:'start'});
  expect(window.location.assign).toHaveBeenCalledWith(url);
  window.location.search='?lang=he&billing=creem-test&checkout_id=other&signature=x&customer_id=y';
  expect(await web.confirmWebCheckoutFromCurrentUrl()).toBe(null);
  expect(window.history.replaceState).toHaveBeenCalledWith({},'Review','https://copy-aaaaaaaa.base44.app/AdvancedAnalytics?lang=he');
  expect(sdk.invoke).toHaveBeenCalledTimes(1);
});
it('refuses forged redirects, live mode responses and expired entitlements',async()=>{
  const web=await open();
  const {creemTestCall,testAccess}=await import('../../src/components/subscription/creemTest.js');
  for(const url of ['https://creem.io/checkout/prod_a/ch_b','https://www.creem.io.evil.invalid/test/checkout/prod_a/ch_b']){
    sdk.invoke.mockResolvedValueOnce({data:{mode:'test',url}});
    await expect(web.startWebMonthlyCheckout()).rejects.toThrow();
  }
  expect(window.location.assign).not.toHaveBeenCalled();
  const expiresAt=new Date(Date.now()+5000).toISOString();
  for(const [mode,state,expected] of [['live','active',false],['test','canceled',false],['test','active',true]]){
    sdk.invoke.mockResolvedValueOnce({data:{mode,state,active:true,expiresAt}});
    const result=await creemTestCall('status');
    expect(testAccess(result,Date.now())).toBe(expected);
    expect(testAccess(result,Date.parse(expiresAt))).toBe(false);
  }
});

it('sends only the cancellation action and never sends it from the live app or native builds',async()=>{
  for (const options of [{native:true},{host:'app.mindful-path.me'},{test:false},{paddle:true}]) {
    await open(options);
    const {creemTestCall}=await import('../../src/components/subscription/creemTest.js');
    await expect(creemTestCall('scheduleCancellation')).rejects.toThrow();
    expect(sdk.invoke).not.toHaveBeenCalled();
  }
  await open();
  const {creemTestCall}=await import('../../src/components/subscription/creemTest.js');
  sdk.invoke.mockResolvedValueOnce({data:{mode:'test',state:'cancel_pending'}})
    .mockResolvedValueOnce({data:{mode:'live',state:'scheduled_cancel'}});
  await creemTestCall('scheduleCancellation');
  expect(sdk.invoke).toHaveBeenCalledWith('creemTestBilling',{action:'scheduleCancellation'});
  await expect(creemTestCall('scheduleCancellation')).rejects.toThrow();
});
