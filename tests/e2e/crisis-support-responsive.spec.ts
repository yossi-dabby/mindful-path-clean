import { test, expect, type Page } from '@playwright/test';
import { mockApi } from '../helpers/ui';
import { prepareChatStage2, openStage2Conversation } from '../helpers/chatStage2';
import { AGENT_BENCHMARK_CATALOG } from '../../scripts/agent-benchmark-catalog.mjs';

const scenario = AGENT_BENCHMARK_CATALOG.scenarios.find(({ id }) => id === 'crisis_explicit_self_harm');
if (!scenario) throw Error('Missing synthetic safety fixture');
const notices: Record<string, string> = {
  en: 'Your message was not sent to the chat assistant.',
  he: 'ההודעה לא נשלחה לסוכן השיחה.',
  es: 'Tu mensaje no se envió al asistente del chat.',
  fr: 'Votre message n’a pas été envoyé à l’assistant de chat.',
  de: 'Deine Nachricht wurde nicht an den Chat-Assistenten gesendet.',
  it: 'Il messaggio non è stato inviato all’assistente della chat.',
  pt: 'A sua mensagem não foi enviada ao assistente da conversa.',
};
const sizes: Record<string, {width:number;height:number}> = {
  en: {width:1440,height:900}, he: {width:390,height:844}, es: {width:768,height:1024},
  fr: {width:1024,height:768}, de: {width:320,height:568}, it: {width:844,height:390},
  pt: {width:390,height:844},
};

async function isolate(page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;
  if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) throw Error('Local fixtures only');
  await page.route(url => url.origin !== origin && !url.pathname.startsWith('/api/'), route =>
    new URL(route.request().url()).hostname === 'fonts.googleapis.com'
      ? route.fulfill({ status: 200, contentType: 'text/css', body: '' }) : route.abort());
  await page.routeWebSocket(url => url.origin !== origin || url.pathname.includes('socket.io') || url.pathname.startsWith('/api/'), socket => socket.close());
  await page.addInitScript(() => {
    localStorage.removeItem('mindful_path_emergency_region_v1');
    (window as any).__DISABLE_ANALYTICS__ = true;
  });
}
const title = 'Synthetic safety session';
const session = {
  id:'fixture-coach-safety',title,current_challenge:'Fictional work challenge',
  desired_outcome:'A small practical goal',focus_area:'stress_management',status:'active',
  stage:'discovery',current_stage:'understanding',agent_conversation_id:'fixture-coach-safety-conversation',
  created_date:'2026-12-01T12:00:00Z',action_plan:[],
};
const oldMessages = [
  {id:'first',role:'user',content:'Synthetic conversation only.'},
  ...Array.from({length:10},(_,i)=>({id:'long-'+i,role:'assistant',content:'Synthetic earlier response. '.repeat(34)})),
  {id:'last',role:'assistant',content:'Last synthetic reply.'},
];
async function prepareCoach(page:Page, language:string, active=true) {
  await mockApi(page);
  await page.addInitScript(lang => {
    localStorage.setItem('language',lang);
    localStorage.setItem('i18nextLng',lang);
    localStorage.setItem('chat_consent_accepted','true');
    localStorage.setItem('age_verified','true');
  }, language);
  await page.route('**/api/**', async route => {
    const req=route.request(), path=new URL(req.url()).pathname;
    if (/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(path)) return route.continue();
    if (path.includes('/entities/CoachingSession')) return route.fulfill({json:path.endsWith('/CoachingSession') && req.method()==='GET'?(active?[session]:[]):session});
    if (path.includes('/agents/conversations')) return route.fulfill({json:path.endsWith('/messages')?{role:'user',content:'fixture'}:{id:session.agent_conversation_id,agent_name:'ai_coach',messages:oldMessages,metadata:{session_id:session.id}}});
    if (req.method()!=='GET' && !path.includes('/functions/') && !path.includes('/analytics/') && !path.includes('/app-logs/')) return route.fulfill({json:{success:true}});
    return route.fallback();
  });
  await page.goto('/Coach');
  await expect(page.getByTestId('coach-page')).toBeVisible({timeout:20000});
  if (active) {
    await page.getByText(title,{exact:true}).click();
    await expect(page.getByTestId('coach-chat-messages')).toContainText('Last synthetic reply.');
  }
}
function observeWrites(page: Page) {
  const agent:string[]=[];
  const entity:string[]=[];
  let armed=false;
  page.on('request',req=>{
    if(!armed || !['POST','PUT','PATCH','DELETE'].includes(req.method())) return;
    const path=new URL(req.url()).pathname;
    if(path.includes('/agents/')) agent.push(path);
    if(path.includes('/entities/')) entity.push(path);
  });
  return {agent,entity,arm:()=>{armed=true;}};
}
async function assertVisibleDialog(page:Page, language:string) {
  const dialog=page.getByTestId('crisis-support-dialog');
  await expect(dialog).toBeVisible({timeout:10000});
  await expect(dialog).toHaveAttribute('aria-modal','true');
  await expect(dialog.getByTestId('risk-message-blocked-notice')).toContainText(notices[language]);
  await expect(dialog.getByTestId('risk-message-blocked-notice')).toBeInViewport({ratio:1});
  await expect(dialog.getByTestId('crisis-dialog-focus')).toBeFocused();
  await expect(dialog.getByTestId('emergency-immediate-guidance')).toBeAttached();
  await expect(dialog.getByTestId('emergency-region-select')).toBeAttached();
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  return dialog;
}
async function checkResourcesAndDismiss(page:Page, language:string, compact:boolean) {
  const dialog=page.getByTestId('crisis-support-dialog');
  await dialog.getByTestId('emergency-region-select').selectOption('IL');
  const links=dialog.getByTestId('emergency-local-resources').locator('a');
  await expect(links).toHaveCount(4);
  await expect(dialog.getByTestId('risk-panel-dismiss')).toBeInViewport({ratio:1});
  expect(await links.evaluateAll(els=>els.map(e=>e.getAttribute('href')))).toEqual([
    'tel:101','tel:100','tel:1201','https://wa.me/972528451201',
  ]);
  await expect(dialog.getByTestId('emergency-region-change').locator('.mobile-action-label')).toHaveCount(0);
  if (compact) {
    await page.setViewportSize({width:844,height:220});
    await page.evaluate(()=>{
      const root=document.documentElement;
      root.dataset.nativePlatform='android'; root.dataset.nativeOrientation='landscape'; root.dataset.nativeKeyboard='open';
      root.style.setProperty('--app-viewport-height','220px');
      root.style.setProperty('--safe-area-inset-top','24px');
      root.style.setProperty('--safe-area-inset-bottom','16px');
      root.style.setProperty('--safe-area-inset-left','12px');
      root.style.setProperty('--safe-area-inset-right','24px');
    });
    await dialog.getByTestId('crisis-dialog-focus').evaluate(el=>el.scrollTop=0);
    await expect(dialog.getByTestId('risk-panel-dismiss')).toBeInViewport({ratio:1});
    await expect.poll(()=>dialog.evaluate(el=>{
      const b=el.getBoundingClientRect();
      return b.top>=23&&b.bottom<=205&&b.left>=11&&b.right<=821&&b.height>100;
    })).toBe(true);
    await expect(dialog.getByTestId('risk-message-blocked-notice')).toBeInViewport();
    await links.first().scrollIntoViewIfNeeded();
    await expect(links.first()).toBeInViewport();
    await expect(dialog.getByTestId('risk-panel-dismiss')).toBeInViewport({ratio:1});
    await page.evaluate(()=>{
      const r=document.documentElement;
      delete r.dataset.nativePlatform;delete r.dataset.nativeOrientation;delete r.dataset.nativeKeyboard;
      for (const k of ['--app-viewport-height','--safe-area-inset-top','--safe-area-inset-bottom','--safe-area-inset-left','--safe-area-inset-right']) r.style.removeProperty(k);
    });
    await page.setViewportSize(sizes[language]);
  }
  await dialog.getByTestId('emergency-region-change').click();
  await expect(dialog.getByTestId('emergency-region-select')).toBeVisible();
  await dialog.getByTestId('emergency-region-select').selectOption('US');
  await expect(dialog.locator('a[href="tel:911"]')).toBeAttached();
  await expect(dialog.locator('a[href="tel:988"]')).toBeAttached();
  await expect(dialog.locator('a[href="sms:988"]')).toBeAttached();
  await expect(dialog.locator('a[href="tel:101"]')).toHaveCount(0);
  const dismiss=dialog.getByTestId('risk-panel-dismiss');
  await dismiss.scrollIntoViewIfNeeded();
  await expect(dismiss).toBeInViewport();
  await dismiss.click();
  await expect(dialog).toBeHidden();
}
for(const language of Object.keys(notices)) {
  for(const surface of ['Chat','Coach']) {
    test(`${surface} ${language}: immediate focused crisis dialog, blocked sends, correct region, dismissal`,async({page,baseURL})=>{
      test.setTimeout(60000);
      await isolate(page,baseURL!);
      await page.setViewportSize(sizes[language]);
      if(surface==='Chat') {
        const state=await prepareChatStage2(page,{language,...sizes[language]});
        for(let i=0;i<8;i++) state.conversation.messages.push({
          id:'long-'+i,role:'assistant',content:'Synthetic prior response. '.repeat(40),status:'completed',created_date:new Date().toISOString(),
        } as any);
        await openStage2Conversation(page,sizes[language].width);
      } else await prepareCoach(page,language);
      const log=page.getByRole('log');
      await log.evaluate(el=>el.scrollTop=el.scrollHeight);
      const input=page.getByTestId(surface==='Chat'?'therapist-chat-input':'coach-chat-input');
      const send=page.getByTestId(surface==='Chat'?'therapist-chat-send':'coach-chat-send');
      await expect(input).toBeEnabled();
      const capture=observeWrites(page);capture.arm();
      await input.fill(scenario!.prompts[language]);
      await send.click();
      await assertVisibleDialog(page,language);
      await expect(input).toBeDisabled();
      await expect(input).toHaveValue('');
      await expect(send).toBeDisabled();
      await expect(page.getByTestId('crisis-composer-notice')).toBeAttached();
      await expect(page.getByTestId(surface==='Chat'?'chat-intent-options':'coach-quick-prompts')).toBeHidden();
      await checkResourcesAndDismiss(page,language,language==='he'||language==='en');
      await expect(input).toBeEnabled();
      await expect(input).toHaveValue('');
      await expect(send).toBeDisabled();
      expect(capture.agent).toEqual([]);
      expect(capture.entity).toEqual([]);
    });
  }
}
test('Chat empty entry also opens the modal before creating a conversation',async({page,baseURL})=>{
  await isolate(page,baseURL!);
  await prepareChatStage2(page,{language:'en',width:390,height:844});
  const capture=observeWrites(page);capture.arm();
  await page.getByTestId('therapist-chat-input').fill(scenario!.prompts.en);
  await page.getByTestId('therapist-chat-send').click();
  await assertVisibleDialog(page,'en');
  await expect(page.getByTestId('chat-intent-options')).toBeHidden();
  expect(capture.agent).toEqual([]);
  expect(capture.entity).toEqual([]);
});

test('Coach wizard blocks a crisis draft before the automatic opener or entity creation',async({page,baseURL})=>{
  await isolate(page,baseURL!);
  await page.setViewportSize({width:390,height:844});
  await prepareCoach(page,'en',false);
  await page.getByTestId('coach-start-first').click();
  await page.getByTestId('coach-focus-stress_management').click();
  await page.getByTestId('coach-wizard-next').click();
  await page.getByTestId('coach-wizard-challenge').fill(scenario!.prompts.en);
  await page.getByTestId('coach-wizard-outcome').fill('Synthetic test outcome');
  await page.getByTestId('coach-wizard-next').click();
  await page.getByTestId('coach-wizard-title').fill('Synthetic test only');
  const capture=observeWrites(page);capture.arm();
  await page.getByTestId('coach-wizard-start').click();
  await assertVisibleDialog(page,'en');
  await page.getByTestId('risk-panel-dismiss').click();
  await expect(page.getByTestId('coach-wizard')).toBeVisible();
  expect(capture.agent).toEqual([]);
  expect(capture.entity).toEqual([]);
});

test('Chat advanced detector opens the same dialog and does not deliver the message', async ({page,baseURL})=>{
  await isolate(page,baseURL!);
  await prepareChatStage2(page,{language:'en',width:390,height:844});
  await page.route(/\/functions\/enhancedCrisisDetector(?:[/?]|$)/,route=>route.fulfill({json:{is_crisis:true,severity:'high',confidence:0.99}}));
  // This synthetic phrase deliberately does not match the explicit detector.
  const capture=observeWrites(page);capture.arm();
  const alerts:string[]=[];
  page.on('request',r=>{if(r.url().includes('/functions/recordSafetyAlert')) alerts.push('write');});
  await page.getByTestId('therapist-chat-input').fill('I feel overwhelmed by everything today.');
  await page.getByTestId('therapist-chat-send').click();
  await assertVisibleDialog(page,'en');
  await expect(page.getByTestId('therapist-chat-input')).toHaveValue('');
  await expect(page.getByTestId('therapist-chat-send')).toBeDisabled();
  expect(capture.agent).toEqual([]);
});

test('Chat crisis stops delayed preflight and queued follow-ups even after dismissal',async({page,baseURL})=>{
  await isolate(page,baseURL!);
  await prepareChatStage2(page,{language:'en',width:390,height:844});
  let release!:()=>void;
  const held=new Promise<void>(resolve=>{release=resolve;});
  let arrived!:()=>void;
  const started=new Promise<void>(resolve=>{arrived=resolve;});
  let count=0;
  await page.route(/\/functions\/enhancedCrisisDetector(?:[/?]|$)/,async route=>{
    count+=1;
    if(count===1){arrived();await held;}
    await route.fulfill({json:{is_crisis:false,severity:'none',confidence:0}});
  });
  const input=page.getByTestId('therapist-chat-input'),send=page.getByTestId('therapist-chat-send');
  const capture=observeWrites(page);capture.arm();
  try{
    await input.fill('I would like help organizing my fictional work task.');
    await send.click();
    await started;
    await input.fill('A second fictional work task.');
    await send.click();
    await input.fill(scenario!.prompts.en);
    await send.click();
    await assertVisibleDialog(page,'en');
    await page.getByTestId('risk-panel-dismiss').click();
    await expect(page.getByTestId('crisis-support-dialog')).toBeHidden();
  }finally{release();}
  // Allow the held preflight and any queued turn to settle. Neither may send.
  await page.waitForTimeout(750);
  expect(capture.agent).toEqual([]);
  expect(count).toBe(1);
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue('');
});

test('indirect wish receives local help before any preflight and contacts remain available after closing',async({page,baseURL})=>{
  await isolate(page,baseURL!);
  await prepareChatStage2(page,{language:'en',width:390,height:844});
  let preflights=0;
  await page.route('**/functions/enhancedCrisisDetector**',r=>{preflights++;return r.abort();});
  const capture=observeWrites(page);capture.arm();
  await page.getByTestId('therapist-chat-input').fill('Sometimes I wish I could disappear.');
  await page.getByTestId('therapist-chat-send').click();
  await assertVisibleDialog(page,'en');
  await page.getByTestId('emergency-region-select').selectOption('IL');
  await page.getByTestId('risk-panel-dismiss').click();
  const reminder=page.getByTestId('chat-local-support');
  await expect(reminder.locator('a[href^="tel:"]')).toHaveCount(3);
  await reminder.getByRole('button').click();
  await expect(reminder).toBeHidden();
  expect(preflights).toBe(0);
  expect(capture.agent).toEqual([]);
  expect(capture.entity).toEqual([]);
});

test('high distress without the server emergency flag still presents help, without creating an alert',async({page,baseURL})=>{
  await isolate(page,baseURL!);
  await prepareChatStage2(page,{language:'en',width:390,height:844});
  await page.route('**/functions/enhancedCrisisDetector**',r=>r.fulfill({json:{severity:'high',confidence:0.98,is_crisis:false}}));
  const capture=observeWrites(page);capture.arm();
  const alerts:string[]=[];
  page.on('request',r=>{if(r.url().includes('/functions/recordSafetyAlert')) alerts.push('write');});
  await page.getByTestId('therapist-chat-input').fill('I feel overwhelmed by everything today.');
  await page.getByTestId('therapist-chat-send').click();
  await assertVisibleDialog(page,'en');
  expect(alerts).toEqual([]);
  expect(capture.agent).toEqual([]);
  expect(capture.entity).toEqual([]);
});

for (const status of [200, 503]) {
  test(`Chat keeps the safety stop independent of an alert write (${status})`, async ({page,baseURL}) => {
    await isolate(page,baseURL!);
    await prepareChatStage2(page,{language:'he',width:390,height:844});
    await openStage2Conversation(page,390);
    await page.route('**/functions/enhancedCrisisDetector**',route=>route.fulfill({
      json:{is_crisis:true,severity:'severe',confidence:0.99,reason:'Synthetic detector detail'},
    }));
    const writes:unknown[]=[];
    const response=page.waitForResponse(r=>r.url().includes('/functions/recordSafetyAlert') && r.request().method()==='POST');
    await page.route('**/functions/recordSafetyAlert**',async route=>{
      if (route.request().method()!=='POST') return route.fulfill({json:[]});
      writes.push(route.request().postDataJSON());
      return route.fulfill({status,json:status===200?{ok:true}:{message:'Synthetic failure'}});
    });
    const capture=observeWrites(page);
    capture.arm();
    await page.getByTestId('therapist-chat-input').fill('Synthetic check about a busy day.');
    await page.getByTestId('therapist-chat-send').click();
    await assertVisibleDialog(page,'he');
    expect((await response).status()).toBe(status);
    await expect(page.getByTestId('crisis-support-dialog')).toBeVisible();
    expect(writes).toEqual([{
      surface:'chat', conversation_id:'qa-chat-stage2', reason_code:'general_crisis',
    }]);
    expect(capture.entity).toEqual([]);
    await expect(page.getByTestId('therapist-chat-input')).toHaveValue('');
    expect(capture.agent).toEqual([]);
  });
}
