import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

async function prepare(page, locale='he', { legacy = false, rejectStart = false, rejectLoad = false, rejectGeneration = false } = {}) {
  await mockApi(page);
  await page.addInitScript(locale=>{
    localStorage.setItem('language',locale);localStorage.setItem('i18nextLng',locale);
    (window as any).__TEST_APP_ID__='test-app-id';(window as any).__DISABLE_ANALYTICS__=true;
  }, locale);
  const rows:any[]=[];
  let creates=0, loads=0, providerCalls=0, profileWrites=0;
  await page.route('**/entities/User/me**',route=>route.fulfill({json:{
    id:'test-user-123',email:'test@example.com',role:'user',onboarding_completed:true,
    ...(legacy?{starter_path_preferences:{concerns:['stress'],goals:[locale==='he'?'להפחית מתח':'Manage stress']}}:{})
  }}));
  await page.route('**/entities/User/test-user-123**',route=>{
    if(route.request().method()!=='GET')profileWrites++;
    return route.fulfill({status:403,json:{error:'profile write forbidden'}});
  });
  await page.route('**/entities/StarterPath**',route=>{
    const method=route.request().method();
    if(method==='GET'){
      loads++;
      if(rejectLoad && loads===1)return route.fulfill({status:503,json:{error:'synthetic unavailable'}});
      return route.fulfill({json:rows});
    }
    if(method==='POST'){
      creates++;
      if(rejectStart && creates===1)return route.fulfill({status:403,json:{error:'synthetic rejection'}});
      const row={...route.request().postDataJSON(),id:'synthetic-starter',created_by:'test@example.com'};
      rows.push(row);return route.fulfill({json:row});
    }
    return route.fulfill({status:405,json:{}});
  });
  await page.route('**/integration-endpoints/Core/InvokeLLM**',route=>{
    providerCalls++;
    if(rejectGeneration&&providerCalls===1)return route.fulfill({status:503,json:{error:'synthetic provider unavailable'}});
    return route.fulfill({json:{introduction:'Synthetic introduction',main_prompt:'Synthetic task',guidance:'Synthetic guidance',example:'Synthetic example'}});
  });
  return {rows,counts:()=>({creates,loads,providerCalls,profileWrites})};
}
const setup = page => page.getByTestId('starter-path-setup');
async function openSetup(page){
  await page.goto('/MyPath');
  await page.locator('a[href="/StarterPath"]').click();
  await expect(setup(page)).toBeVisible({timeout:20000});
}
async function selectOptions(page){
  const dialog=setup(page);
  const concerns=dialog.locator('button[aria-pressed]');
  if(!await concerns.first().getAttribute('aria-pressed').then(value=>value==='true')){
    if(await dialog.locator('button[aria-pressed="true"]').count()===0)await concerns.first().click();
  }
  await dialog.getByRole('button',{name:/Continue|המשך|המשיכו/}).click();
  await expect(dialog.getByTestId('starter-path-start')).toBeVisible();
  if(await dialog.locator('button[aria-pressed="true"]').count()===0)await dialog.locator('button[aria-pressed]').first().click();
}

test('first-run start saves the path without writing the User profile; reopening resumes the same path',async({page})=>{
  const fixture=await prepare(page);
  await openSetup(page);await selectOptions(page);
  await setup(page).getByTestId('starter-path-start').click();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible({timeout:20000});
  expect(fixture.rows).toHaveLength(1);
  expect(fixture.rows[0]).toMatchObject({current_day:1,personalization:{concerns:expect.any(Array),goals:expect.any(Array)}});
  expect(fixture.counts().profileWrites).toBe(0);
  await page.goto('/MyPath');await page.locator('a[href="/StarterPath"]').click();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible({timeout:20000});
  expect(fixture.counts().creates).toBe(1);
});
test('legacy preferences with no saved path show setup after returning; failed start stays retryable',async({page})=>{
  const fixture=await prepare(page,'en',{legacy:true,rejectStart:true});
  await openSetup(page);
  await page.goto('/MyPath');await page.locator('a[href="/StarterPath"]').click();
  await expect(setup(page)).toBeVisible({timeout:20000});
  await selectOptions(page);
  const start=setup(page).getByTestId('starter-path-start');
  await start.click();
  await expect(setup(page).getByTestId('starter-path-start-error')).toBeVisible({timeout:15000});
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible({timeout:20000});
  expect(fixture.rows).toHaveLength(1);expect(fixture.counts().creates).toBe(2);
});
test('load and exercise generation failures expose explicit retry controls',async({page})=>{
  const fixture=await prepare(page,'en',{rejectLoad:true,rejectGeneration:true});
  await page.goto('/StarterPath');
  const load=page.getByTestId('starter-path-load-error');
  await expect(load).toBeVisible({timeout:20000});
  await load.getByRole('button',{name:'Try again'}).click();
  await expect(setup(page)).toBeVisible();await selectOptions(page);
  await setup(page).getByTestId('starter-path-start').click();
  const generation=page.getByTestId('starter-path-generation-error');
  await expect(generation).toBeVisible({timeout:20000});
  await generation.getByRole('button',{name:'Try again'}).click();
  await expect(page.getByTestId('starter-path-begin')).toBeVisible({timeout:20000});
  expect(fixture.rows).toHaveLength(1);expect(fixture.counts().creates).toBe(1);expect(fixture.counts().providerCalls).toBe(2);
});
