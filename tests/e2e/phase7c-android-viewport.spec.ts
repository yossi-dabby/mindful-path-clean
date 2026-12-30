import {test,expect,type Page} from '@playwright/test';
import {mockApi} from '../helpers/ui';
import {prepareChatStage2,openStage2Conversation} from '../helpers/chatStage2';

async function isolate(page:Page,baseURL:string){
  const origin=new URL(baseURL);
  if(!['127.0.0.1','localhost'].includes(origin.hostname))throw new Error('Local fixture required');
  await page.route(url=>url.origin!==origin.origin&&!url.pathname.startsWith('/api/'),route=>new URL(route.request().url()).hostname==='fonts.googleapis.com'?route.fulfill({status:200,contentType:'text/css',body:''}):route.abort());
  await page.routeWebSocket(url=>url.host!==origin.host||url.pathname.includes('socket.io')||url.pathname.startsWith('/api/'),socket=>socket.close());
}
async function nativeGeometry(page:Page,width:number,height:number,orientation:'portrait'|'landscape',keyboard=false){
  await page.setViewportSize({width,height});
  await page.evaluate(({width,height,orientation,keyboard})=>{
    const root=document.documentElement;
    root.dataset.nativePlatform='android';
    root.dataset.nativeOrientation=orientation;
    if(keyboard)root.dataset.nativeKeyboard='open';else delete root.dataset.nativeKeyboard;
    root.style.setProperty('--app-viewport-height',height+'px');
    root.style.setProperty('--app-viewport-width',width+'px');
    for(const [edge,value] of [['top',24],['bottom',keyboard?0:24],['left',orientation==='landscape'?12:0],['right',orientation==='landscape'?24:0]]) root.style.setProperty('--safe-area-inset-'+edge,value+'px');
  },{width,height,orientation,keyboard});
}
async function assertClipped(page:Page,selector:string){
  const box=await page.locator(selector).boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(23);
  const leaked=await page.evaluate(selector=>{
    const p=document.elementFromPoint(Math.floor(innerWidth/2),12);
    return !!p?.closest(selector);
  },selector);
  expect(leaked).toBe(false);
}
for(const language of ['en','he']){
  test(`Android ${language}: auth scrollport stays outside system bars at both scroll extremes`,async({page,baseURL})=>{
    await isolate(page,baseURL!);await mockApi(page);
    await page.addInitScript(language=>{localStorage.setItem('language',language);localStorage.setItem('i18nextLng',language);},language);
    await page.route(/\/entities\/User\/me(?:[?]|$)/, route => route.fulfill({status:401,json:{}}));
  await page.goto('/login');
    const auth=page.getByTestId('auth-layout');await expect(auth).toBeVisible();
    await nativeGeometry(page,390,580,'portrait');
    await assertClipped(page,'[data-testid="auth-layout"]');
    await auth.evaluate(el=>el.scrollTop=el.scrollHeight);
    await expect.poll(()=>auth.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    await assertClipped(page,'[data-testid="auth-layout"]');
    const register=auth.locator('a[href^="/register"]');await register.scrollIntoViewIfNeeded();
    await expect(register).toBeInViewport({ratio:1});
    expect((await register.boundingBox())!.y+(await register.boundingBox())!.height).toBeLessThanOrEqual(557);
    await auth.evaluate(el=>el.scrollTop=0);await assertClipped(page,'[data-testid="auth-layout"]');
    expect(await page.evaluate(()=>document.scrollingElement?.scrollTop)).toBe(0);
    await nativeGeometry(page,390,360,'portrait',true);
    await page.locator('#email').focus();await page.locator('#email').scrollIntoViewIfNeeded();
    await assertClipped(page,'[data-testid="auth-layout"]');
  });
  test(`Android ${language}: first-session keyboard scroll keeps fixed top boundary and draft`,async({page,baseURL})=>{
    await isolate(page,baseURL!);await mockApi(page);
    await page.addInitScript(language=>{localStorage.setItem('language',language);localStorage.setItem('i18nextLng',language);localStorage.setItem('age_verified','true');(window as any).__TEST_APP_ID__='test-app-id';(window as any).__DISABLE_ANALYTICS__=true;},language);
    await page.goto('/Chat');const input=page.getByTestId('therapist-chat-input');await expect(input).toBeVisible();
    await nativeGeometry(page,390,800,'portrait');await input.fill('בדיקת מערכת');
    await nativeGeometry(page,390,440,'portrait',true);await input.focus();await input.scrollIntoViewIfNeeded();
    const main=page.locator('#app-scroll-container');
    await expect.poll(()=>main.evaluate(el=>el.getBoundingClientRect().top)).toBe(24);
    await assertClipped(page,'#app-scroll-container');
    await expect(input).toBeInViewport({ratio:1});await expect(page.getByTestId('therapist-chat-send')).toBeInViewport({ratio:1});
    await main.evaluate(el=>el.scrollTop=el.scrollHeight);await assertClipped(page,'#app-scroll-container');
    await input.blur();await nativeGeometry(page,390,800,'portrait');await expect(input).toHaveValue('בדיקת מערכת');
    expect(await page.evaluate(()=>document.scrollingElement?.scrollTop)).toBe(0);
  });
  test(`Android ${language}: active chat landscape rail, keyboard, controls and rotation`,async({page,baseURL})=>{
    test.setTimeout(90000);
    await isolate(page,baseURL!);
    await prepareChatStage2(page,{language,width:390,height:800,theme:language==='he'?'dark':'light'});
    await nativeGeometry(page,390,800,'portrait');await openStage2Conversation(page,390);
    const input=page.getByTestId('therapist-chat-input');const send=page.getByTestId('therapist-chat-send');const rail=page.locator('[data-app-sidebar]');const main=page.locator('#app-scroll-container');const messages=page.getByTestId('chat-messages');
    await input.fill('Synthetic rotation draft');
    await nativeGeometry(page,844,390,'landscape');
    await expect(rail).toBeVisible();await expect.poll(async()=>Math.round((await rail.boundingBox())!.width)).toBe(64);
    await expect(page.locator('[data-mobile-bottom-nav]')).toBeHidden();
    await expect.poll(async()=>Math.round((await main.boundingBox())!.width)).toBeGreaterThanOrEqual(740);
    await assertClipped(page,'#app-scroll-container');
    await expect(input).toHaveValue('Synthetic rotation draft');
    expect((await messages.boundingBox())!.height).toBeGreaterThanOrEqual(60);
    await nativeGeometry(page,844,180,'landscape',true);await input.focus();await input.scrollIntoViewIfNeeded();
    // Reproduce a late WebView scroll reset after rotation. The composer must
    // stay fully inside the resized viewport without covering the history.
    await main.evaluate(el=>{el.scrollTop=0;});
    await expect.poll(()=>main.evaluate(el=>{
      const history = el.querySelector('[data-testid="chat-messages"]')!.getBoundingClientRect();
      const composer = el.querySelector('[data-testid="chat-composer"]')!.getBoundingClientRect();
      return history.bottom <= composer.top && history.bottom > el.getBoundingClientRect().top;
    })).toBe(true);
    await assertClipped(page,'#app-scroll-container');
    await expect(input).toBeInViewport({ratio:1});await expect(send).toBeInViewport({ratio:1});
    expect((await messages.boundingBox())!.height).toBeGreaterThanOrEqual(50);
    await expect(rail.getByRole('link',{name:language==='he'?"צ׳אט":'Chat',exact:true})).toBeAttached();
    const support=page.getByTestId('chat-human-support');await support.scrollIntoViewIfNeeded();await expect(support).toBeInViewport({ratio:1});
    const disclaimer=page.getByTestId('chat-disclaimer');await disclaimer.scrollIntoViewIfNeeded();await expect(disclaimer).toBeInViewport();
    await assertClipped(page,'#app-scroll-container');
    await nativeGeometry(page,667,190,'landscape',true);await input.scrollIntoViewIfNeeded();await expect(input).toBeInViewport({ratio:1});await expect(send).toBeInViewport({ratio:1});
    await nativeGeometry(page,390,800,'portrait');await input.blur();
    await expect(rail).toBeHidden();await expect(page.locator('[data-mobile-bottom-nav]')).toBeVisible();
    await expect(input).toHaveValue('Synthetic rotation draft');
    await expect(page.getByRole('log')).toContainText('One small step is enough.');
  });
}

test('Android CBT keeps an unsent draft across Journal, human support and a single Chat tap', async ({page,baseURL}) => {
  await isolate(page,baseURL!);
  const state = await prepareChatStage2(page, {language:'he',width:390,height:844});
  const history = state.conversation.messages;
  const entries = Array.from({length:28}, (_,i)=>({
    ...history[0], id:'earlier-'+i, content:'Earlier synthetic entry '+i+' '+'Text '.repeat(25)
  }));
  history.unshift(...entries);
  await nativeGeometry(page,390,844,'portrait');
  await openStage2Conversation(page,390);
  const draft = 'טקסט לבדיקה בלבד\nשורה שנייה\nשורה שלישית';
  const input = page.getByTestId('therapist-chat-input');
  const log = page.getByTestId('chat-messages');
  const nav = page.locator('[data-mobile-bottom-nav]');
  await input.fill(draft);
  await nativeGeometry(page,390,450,'portrait',true);
  await expect(nav).toBeHidden();
  await expect(input).toBeInViewport({ratio:1});
  await expect(page.getByTestId('therapist-chat-send')).toBeInViewport({ratio:1});
  await nativeGeometry(page,768,162,'landscape',true);
  await input.fill('שורה ראשונה\nשורה שנייה');
  for (const height of [162, 390]) {
    await page.setViewportSize({width:768,height});
    // The message rectangle alone may extend behind the status bar. Measure
    // the actually readable portion between the safe top and the composer.
    await expect.poll(() => log.evaluate(el => {
      const r = el.getBoundingClientRect();
      const top = document.querySelector('#app-scroll-container')!.getBoundingClientRect().top;
      const end = document.querySelector('[data-testid="chat-composer"]')!.getBoundingClientRect().top;
      return Math.min(end, r.bottom) - Math.max(top, r.top);
    })).toBeGreaterThanOrEqual(64);
    // Reproduce the keyboardDidShow handler on a short landscape WebView.
    await input.evaluate(el => el.scrollIntoView({block:'nearest',inline:'nearest'}));
    await expect.poll(()=>input.evaluate(el=>el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    await expect(input).toBeInViewport({ratio:1});
    await expect(page.getByTestId('therapist-chat-send')).toBeInViewport({ratio:1});
    await expect(page.getByTestId('chat-disclaimer')).toBeInViewport({ratio:1});
    await expect(page.getByTestId('chat-human-support')).toBeInViewport({ratio:1});
    await expect.poll(() => page.getByTestId('chat-disclaimer').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(162);
  }
  await nativeGeometry(page,390,844,'portrait');
  await input.fill(draft);
  await input.blur();
  await log.evaluate(el => { el.scrollTop = 200; });
  await expect.poll(()=>log.evaluate(el=>Math.round(el.scrollTop))).toBe(200);
  await page.getByTestId('chat-human-support').click();
  await expect(page.getByTestId('support-back')).toBeVisible();
  await assertClipped(page,'[data-testid="support-scrollport"]');
  await page.goBack();
  await expect(log).toContainText('One small step is enough.');
  await expect(input).toHaveValue(draft);
  await expect.poll(()=>log.evaluate(el=>Math.round(el.scrollTop))).toBe(200);
  await nav.locator('a[href="/Journal"]').click();
  await expect(page).toHaveURL(/\/Journal$/);
  await expect(input).toHaveCount(0);
  const handled = await page.evaluate(() => !window.dispatchEvent(new CustomEvent('mindfulpath:back-request', { cancelable: true })));
  expect(handled).toBe(true);
  await expect(log).toContainText('One small step is enough.');
  await expect(input).toHaveValue(draft);
  // Reproduce the stale Coach entry in the Chat stack before returning via Journal.
  await nav.locator('a[href="/Home"]').click();
  await page.getByTestId('daily-path-coach').click();
  await expect(page.getByTestId('coach-page')).toBeVisible();
  await nav.locator('a[href="/Journal"]').click();
  await expect(page).toHaveURL(/\/Journal$/);
  await nav.locator('a[href="/Chat"]').click();
  await expect(log).toContainText('One small step is enough.');
  await expect(input).toHaveValue(draft);
  const storage = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]));
  expect(storage).not.toContain('טקסט לבדיקה בלבד');
  expect(state.requests.filter(req => req.startsWith('POST ') && req.includes('/messages'))).toEqual([]);
});

for (const existing of [false, true]) {
  test('Android CBT pending Hebrew text stays readable above the landscape keyboard, ' +
    (existing ? 'existing session' : 'new session'), async ({ page, baseURL }) => {
    await isolate(page, baseURL!);
    await prepareChatStage2(page, { language: 'he' });
    if (existing) await openStage2Conversation(page, 390);
    const input = page.getByTestId('therapist-chat-input');
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(/\/functions\/enhancedCrisisDetector(?:[/?]|$)/, async route => {
      await held;
      await route.fulfill({ json: { is_crisis: false } });
    });
    await nativeGeometry(page, 768, 162, 'landscape', true);
    const text = 'האם אפשר להכין תוכנית להיום?';
    await input.fill(text);
    await input.scrollIntoViewIfNeeded();
    try {
      await input.press('Enter');
      const preview = page.getByTestId('chat-local-message');
      await expect(preview.getByText(text, { exact: true })).toBeInViewport({ ratio: 1 });
      await expect(preview.getByRole('status')).toBeInViewport({ ratio: 1 });
      await expect(input).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('chat-human-support')).toBeInViewport({ ratio: 1 });
      await expect(page.getByTestId('chat-disclaimer')).toBeInViewport({ ratio: 1 });
    } finally { release(); }
  });
}
