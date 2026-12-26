// Offline contract only. A real Paddle purchase is never made by this suite.
import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const names = ['Starter','Pro','Advanced'];
const catalog = names.map((name,i) => ({ name, productId:'pro_'+i, analytics:i>0,
  priceId:{month:'pri_month_'+i,year:'pri_year_'+i} }));
const transactionId = 'txn_'+'a'.repeat(26);
for (const rtl of [false,true]) test('localized overlay and verified return ' + (rtl?'he':'en'),async ({page},info) => {
  test.skip(!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(String(info.project.use.baseURL)));
  await page.route('**/*',route => {
    const url = new URL(route.request().url());
    return ['localhost','127.0.0.1'].includes(url.hostname) ? route.continue() : route.abort();
  });
  await mockApi(page);
  await page.addInitScript(lang => {
    localStorage.setItem('language',lang);
    localStorage.setItem('base44_app_id','test-app-123');
    localStorage.setItem('base44_access_token','fixture');
  },rtl?'he':'en');
  let selected;
  await page.route('**/functions/paddleBilling*',route=>{
    const body=route.request().postDataJSON();
    if (body.action==='config') return route.fulfill({json:{catalog,environment:'sandbox',token:'test_fixture',
      ...(rtl?{countryCode:'IL'}:{}),tiers:[],canManage:false}});
    if (body.action==='checkout') {
      selected=body;
      return route.fulfill({json:{transactionId,priceId:body.priceId}});
    }
    return route.fulfill({json:{canManage:true,tiers:['Pro'],analytics:true}});
  });
  await page.route('https://cdn.paddle.com/paddle/v2/paddle.js*',route=>route.fulfill({
    contentType:'application/javascript',
    body:`
      const sdk={Environment:{set(mode){window.fixtureMode=mode}},Initialize(o){window.config=o},Update(o){window.config=o},
        async PricePreview({items,address}) {
          window.fixtureAddress=address;
          return {data:{currencyCode:'ILS',address:{countryCode:'IL'},details:{lineItems:items.map(({priceId},i)=>({
            quantity:1,price:{id:priceId,productId:'pro_'+i,billingCycle:{interval:priceId.split('_')[1],frequency:1}},
            formattedTotals:{total:'₪ '+(priceId.includes('year')?'90':'10')+'.0'+i}
          })).reverse()}}};
        },Checkout:{open(options){window.overlay=options}}};
      window.Paddle=window.PaddleBillingV1=sdk;
    `}));
  await page.goto('/plans');
  const card = page.locator('[data-plan="Pro"]');
  await expect(card.locator('bdi')).toHaveText('₪ 10.01',{timeout:15000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toEqual(true);
  for (const title of ['h2','small']) await expect(card.locator(title)).toHaveCSS('color','rgb(255, 255, 255)');
  const fixture = await page.evaluate(()=>[(window as any).fixtureMode,(window as any).fixtureAddress ?? null]);
  expect(fixture).toEqual(['sandbox',rtl?{countryCode:'IL'}:null]);
  await page.locator('.mp-period button').last().click();
  await expect(card.locator('bdi')).toHaveText('₪ 90.01');
  await expect(page.locator('main.mp-billing')).toHaveAttribute('dir',rtl?'rtl':'ltr');
  if (process.env.PADDLE_LOCAL_PREVIEW) await page.screenshot({path:info.outputPath('plans.png'),fullPage:true});
  await card.getByRole('button').click();
  await expect.poll(()=>page.evaluate(()=>(window as any).overlay?.transactionId)).toBe(transactionId);
  expect(selected).toMatchObject({priceId:'pri_year_1',formattedTotal:'₪ 90.01',interval:'year'});
  const overlay=await page.evaluate(()=>(window as any).overlay);
  expect(overlay.settings).toMatchObject({displayMode:'overlay',variant:'one-page'});
  expect(new URL(overlay.settings.successUrl).pathname).toBe('/welcome');
  await page.goto(overlay.settings.successUrl);
  await expect(page.getByRole('status').filter({hasText:'Pro'})).toBeVisible();
  await page.goto('/billing');
  await expect(page.locator('main.mp-billing button')).toBeEnabled();
});
