// Offline contract only. A real Paddle purchase is never made by this suite.
import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

const names = ['Starter','Pro','Advanced'];
const prototype = names.map((name,i) => ({ name, productId:'pro_'+i, analytics:i>0,
  priceId:{month:'pri_month_'+i,year:'pri_year_'+i} }));
const transactionId = 'txn_'+'a'.repeat(26);
const noTrial = { en:'No trial period', he:'ללא תקופת ניסיון', es:'Sin periodo de prueba', fr:'Sans période d’essai',
  de:'Keine Testphase', it:'Nessun periodo di prova', pt:'Sem período de teste' };
for (const premium of [true, false]) for (const locale of (premium ? Object.keys(noTrial) : ['en','he'])) test(
  'localized overlay and verified return ' + (premium?'premium ':'prototype ') + locale,async ({page},info) => {
  const rtl = locale === 'he';
  const mode = premium ? 'premium' : 'sandbox-tiers';
  const catalog = premium ? [{name:'Premium', productId:'pro_0', analytics:true, priceId:{month:'pri_month_0'}}] : prototype;
  const plan = premium ? 'Premium' : 'Pro';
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
  },locale);
  let selected;
  await page.route('**/functions/paddleBilling*',route=>{
    const body=route.request().postDataJSON();
    if (body.action==='config') return route.fulfill({json:{catalog,mode,environment:'sandbox',token:'test_fixture',
      ...(rtl?{countryCode:'IL'}:{}),tiers:[],canManage:false}});
    if (body.action==='checkout') {
      selected=body;
      return route.fulfill({json:{transactionId,priceId:body.priceId}});
    }
    return route.fulfill({json:{canManage:true,tiers:[plan],analytics:true}});
  });
  await page.route('https://cdn.paddle.com/paddle/v2/paddle.js*',route=>route.fulfill({
    contentType:'application/javascript',
    body:`
      const sdk={Environment:{set(mode){window.fixtureMode=mode}},Initialize(o){window.config=o},Update(o){window.config=o},
        async PricePreview({items,address}) {
          window.fixtureAddress=address;
          return {data:{currencyCode:items.length===1?'USD':'ILS',address:{countryCode:'IL'},details:{lineItems:items.map(({priceId},i)=>({
            quantity:1,price:{id:priceId,trialPeriod:null,productId:'pro_'+i,billingCycle:{interval:priceId.split('_')[1],frequency:1}},
            formattedTotals:{total:items.length===1?'$9.99':'₪ '+(priceId.includes('year')?'90':'10')+'.0'+i}
          })).reverse()}}};
        },Checkout:{open(options){window.overlay=options}}};
      window.Paddle=window.PaddleBillingV1=sdk;
    `}));
  await page.goto('/plans');
  const card = page.locator('[data-plan="' + plan + '"]');
  const total = card.locator('.mp-price bdi');
  await expect(total).toHaveText(premium ? '$9.99' : '₪ 10.01',{timeout:15000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toEqual(true);
  const fixture = await page.evaluate(()=>[(window as any).fixtureMode,(window as any).fixtureAddress ?? null]);
  expect(fixture).toEqual(['sandbox',rtl?{countryCode:'IL'}:null]);
  if (premium) {
    await expect(page.locator('[data-plan]')).toHaveCount(1);
    await expect(page.locator('.mp-period')).toHaveCount(0);
    await expect(card.getByRole('heading',{level:1})).toHaveText('Mindful Path Premium');
    await expect(card).toContainText(noTrial[locale as keyof typeof noTrial]);
    await expect(page.locator('main.mp-billing')).toHaveAttribute('lang',locale);
    const policies=page.locator('.mp-policies a');
    await expect(policies).toHaveCount(3);
    for (const [index,path] of ['terms','privacy','refunds'].entries()) {
      await expect(policies.nth(index)).toHaveAttribute('href','https://mindful-path.me/'+path+'?lang='+locale);
      await expect(policies.nth(index)).not.toBeEmpty();
    }
    await expect(card.getByRole('button')).toBeInViewport();
    await expect(page.locator('main.mp-billing')).not.toContainText(/Starter|Advanced ·|Yearly|שנתי/);
  } else {
    for (const title of ['h2','small']) await expect(card.locator(title)).toHaveCSS('color','rgb(255, 255, 255)');
    await page.locator('.mp-period button').last().click();
    await expect(total).toHaveText('₪ 90.01');
  }
  await expect(page.locator('main.mp-billing')).toHaveAttribute('dir',rtl?'rtl':'ltr');
  if (process.env.PADDLE_LOCAL_PREVIEW) await page.screenshot({path:info.outputPath('plans.png'),fullPage:true});
  await card.getByRole('button').click();
  await expect.poll(()=>page.evaluate(()=>(window as any).overlay?.transactionId)).toBe(transactionId);
  expect(selected).toMatchObject(premium
    ? {priceId:'pri_month_0',formattedTotal:'$9.99',interval:'month',currencyCode:'USD'}
    : {priceId:'pri_year_1',formattedTotal:'₪ 90.01',interval:'year'});
  const overlay=await page.evaluate(()=>(window as any).overlay);
  expect(overlay.settings).toMatchObject({displayMode:'overlay',variant:'one-page'});
  expect(new URL(overlay.settings.successUrl).pathname).toBe('/welcome');
  await page.goto(overlay.settings.successUrl);
  await expect(page.getByRole('status').filter({hasText:plan})).toBeVisible();
  await page.goto('/billing');
  await expect(page.locator('main.mp-billing button')).toBeEnabled();
});
