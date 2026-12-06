import { test, expect } from '@playwright/test';
import { mockApi, spaNavigate } from '../helpers/ui';

test('operator handoff requires all evidence and clears the retained identifier only at the end', async ({ page }) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem('language', 'en'));
  await page.route('**/entities/User/me', route => route.fulfill({ json: { id: 'test-user-123', email: 'admin@example.test', role: 'admin', onboarding_completed: true } }));
  const row = {id:'provider-qa',status:'requested',requested_at:'2026-12-06T10:00:00Z',ticket_reference:'',provider_confirmed_date:null,conversation_count:null,agents_covered:[],conversation_files:'pending',agent_memories:'pending'};
  const calls: any[] = [];
  await page.route('**/api/apps/*/functions/providerErasure', route => {
    const input = route.request().postDataJSON(); calls.push(input);
    switch (input.action) {
      case 'list': return route.fulfill({json:{requests:[row],next_offset:null}});
      case 'prepare': return route.fulfill({json:{...row,subject_user_id:'synthetic-deleted-user'}});
      case 'submitted': Object.assign(row,{status:'submitted',ticket_reference:input.ticket_reference});break;
      case 'confirm': Object.assign(row,{status:'confirmed',provider_confirmed_date:input.provider_confirmed_date,conversation_count:input.conversation_count,agents_covered:input.agents_covered});break;
      case 'review': Object.assign(row,{conversation_files:input.conversation_files,agent_memories:input.agent_memories});break;
      case 'clear': row.status='references_cleared';break;
      default: return route.fulfill({status:400,json:{error:'INVALID_REQUEST'}});
    }
    return route.fulfill({json:row});
  });
  await spaNavigate(page,'/AdminFeatureFlags');
  const panel=page.getByTestId('provider-erasure-admin');
  await panel.getByRole('button',{name:'Check requests',exact:true}).click();
  await expect(panel.getByRole('listitem')).toContainText('provider-qa');
  await expect(panel).not.toContainText('synthetic-deleted-user');
  await panel.getByRole('button',{name:'Open request',exact:true}).click();
  await expect(panel).toContainText('synthetic-deleted-user');
  await panel.getByLabel('Support ticket reference').fill('ticket-qa');
  await panel.getByRole('button',{name:'Record as submitted',exact:true}).click();
  await panel.getByLabel('Deletion date stated by support').fill('2026-12-06');
  await panel.getByLabel('Number of conversations deleted (including zero)').fill('2');
  await panel.getByLabel('Confirmed agent identifiers, comma separated').fill('ai_coach, cbt_therapist');
  const confirm=panel.getByRole('button',{name:'Record support confirmation',exact:true});
  await expect(confirm).toBeDisabled();
  await panel.getByRole('checkbox').check();await confirm.click();
  await expect(panel).toContainText('Written conversation confirmation recorded');
  await expect(panel.getByRole('button',{name:'Clear retained user ID',exact:true})).toHaveCount(0);
  await panel.locator('#provider-files').selectOption('deleted_confirmed');
  await panel.locator('#provider-memories').selectOption('none_verified');
  const review=panel.getByRole('button',{name:'Record separate review',exact:true});
  await expect(review).toBeDisabled();
  await panel.getByRole('checkbox').check();await review.click();
  const clear=panel.getByRole('button',{name:'Clear retained user ID',exact:true});
  await expect(clear).toBeDisabled();
  await panel.getByRole('checkbox').check();await clear.click();
  await expect(panel).toContainText('User ID cleared; limited evidence retained');
  await expect(panel).not.toContainText('synthetic-deleted-user');
  expect(calls.map(call=>call.action)).toEqual(['list','prepare','submitted','confirm','review','clear']);
  expect(calls.find(call=>call.action==='confirm')).toEqual({action:'confirm',request_id:'provider-qa',ticket_reference:'ticket-qa',provider_confirmed_date:'2026-12-06',conversation_count:2,agents_covered:['ai_coach','cbt_therapist'],all_agents_confirmed:true});
  expect(calls.every(call=>!Object.hasOwn(call,'subject_user_id'))).toBe(true);
});

test('failed account-removal verification shows a clear warning and no support identifier',async({page})=>{
  await mockApi(page);
  await page.addInitScript(()=>localStorage.setItem('language','en'));
  await page.route('**/entities/User/me',route=>route.fulfill({json:{id:'test-user-123',email:'admin@example.test',role:'admin',onboarding_completed:true}}));
  await page.route('**/api/apps/*/functions/providerErasure',route=>route.request().postDataJSON().action==='list'
    ? route.fulfill({json:{requests:[{id:'provider-active',status:'requested'}],next_offset:null}})
    : route.fulfill({status:409,json:{error:'ACCOUNT_REMOVAL_NOT_CONFIRMED'}}));
  await spaNavigate(page,'/AdminFeatureFlags');
  const panel=page.getByTestId('provider-erasure-admin');
  await panel.getByRole('button',{name:'Check requests',exact:true}).click();
  await panel.getByRole('button',{name:'Open request',exact:true}).click();
  await expect(panel.getByRole('alert')).toContainText('Do not submit this request yet.');
  await expect(panel.getByRole('button',{name:'Record as submitted',exact:true})).toHaveCount(0);
});
