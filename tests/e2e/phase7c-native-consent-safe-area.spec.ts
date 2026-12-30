import { test, expect, type Page } from '@playwright/test';
import { mockApi } from '../helpers/ui';

// All consent and agent writes below are synthetic. Refuse a live base URL.
async function prepare(page: Page, baseURL: string, language = 'en') {
  const origin = new URL(baseURL);
  if (!['127.0.0.1', 'localhost'].includes(origin.hostname)) throw new Error('Local fixture required');
  await page.route(url => url.origin !== origin.origin && !url.pathname.startsWith('/api/'), route => {
    if (new URL(route.request().url()).hostname === 'fonts.googleapis.com') return route.fulfill({status:200,contentType:'text/css',body:''});
    return route.abort();
  });
  await mockApi(page);
  await page.routeWebSocket(url => url.host !== origin.host || url.pathname.includes('socket.io') || url.pathname.startsWith('/api/'), socket => socket.close());
  await page.addInitScript(language => {
    localStorage.setItem('language', language);
    localStorage.setItem('i18nextLng', language);
    localStorage.setItem('age_verified', 'true');
    // A legacy/unbound consent flag must never unlock this account.
    localStorage.setItem('chat_consent_accepted', 'true');
    localStorage.setItem('chat_consent_version', '2026-11-09');
    localStorage.setItem('chat_consent_user_id', 'another-synthetic-owner');
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
  }, language);
}

async function missingConsent(page: Page, lookupGate = Promise.resolve()) {
  const writes: Array<{ path: string; body: string | null }> = [];
  const consentWrites: any[] = [];
  let accepted = false;
  let failSave = false;
  await page.route(/\/agents\/conversations(?:[/?]|$)/, async route => {
    if (route.request().method() === 'POST') {
      writes.push({path: new URL(route.request().url()).pathname, body: route.request().postData()});
    }
    await route.fallback();
  });
  await page.route(/\/entities\/ConsentRecord(?:[/?]|$)/, async route => {
    const request = route.request();
    if (request.method() === 'GET') {
      await lookupGate;
      return route.fulfill({json:accepted ? [{id:'synthetic-consent',document:'ai_chat_terms_and_privacy',version:'2026-11-09',created_by:'test@example.com'}] : []});
    }
    if (request.method() === 'POST') {
      consentWrites.push(request.postDataJSON());
      if (failSave) return route.fulfill({status:500,json:{message:'Synthetic save failure'}});
      accepted = true;
      return route.fulfill({json:{id:'synthetic-consent',...request.postDataJSON(),created_by:'test@example.com'}});
    }
    await route.fallback();
  });
  return {writes,consentWrites,setFailSave(value:boolean){failSave=value;}};
}

for (const language of ['en','he']) {
  test(`first chat: consent is visible, failure stays locked, draft sends only after acceptance (${language})`, async ({page,baseURL}) => {
    test.setTimeout(90000);
    await page.setViewportSize({width:333,height:597});
    await prepare(page,baseURL!,language);
    const state = await missingConsent(page);
    await page.goto('/Chat');
    const banner = page.getByTestId('consent-banner');
    const accept = banner.getByTestId('consent-accept');
    const input = page.getByTestId('therapist-chat-input');
    const send = page.getByTestId('therapist-chat-send');
    await expect(banner).toBeVisible();
    await expect(page.getByTestId('chat-start-first-session')).toBeDisabled();
    await expect(banner.getByRole('heading').first()).toBeInViewport();
    await input.fill('Synthetic first-message QA');
    await input.press('Enter');
    await expect(send).toBeDisabled();
    expect(state.writes).toHaveLength(0);
    await page.getByTestId('chat-review-consent').click();
    await expect(banner.getByRole('heading').first()).toBeFocused();
    await expect(banner.getByRole('heading').first()).toBeInViewport();
    state.setFailSave(true);
    await accept.click();
    await expect(banner.getByRole('alert')).toBeVisible();
    await expect(send).toBeDisabled();
    expect(state.writes).toHaveLength(0);
    state.setFailSave(false);
    await accept.click();
    await expect(banner).toHaveCount(0);
    await expect(send).toBeEnabled();
    await expect(input).toHaveValue('Synthetic first-message QA');
    expect(state.writes).toHaveLength(0);
    expect(state.consentWrites).toHaveLength(2);
    expect(state.consentWrites[1]).toMatchObject({document:'ai_chat_terms_and_privacy',version:'2026-11-09',surface:'chat'});
    await send.click();
    await expect.poll(()=>state.writes.filter(x=>/\/agents\/conversations$/.test(x.path)).length,{timeout:30000}).toBe(1);
    await expect.poll(()=>state.writes.some(x=>x.path.includes('/messages') && x.body?.includes('Synthetic first-message QA')),{timeout:30000}).toBe(true);
  });
}

test('URL intent and session start stay inert during unresolved or missing consent, then the requested intent resumes once',async({page,baseURL})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  await prepare(page,baseURL!);
  let releaseLookup!:()=>void;
  const lookupGate = new Promise<void>(resolve=>{releaseLookup=resolve;});
  const state=await missingConsent(page,lookupGate);
  try {
    await page.goto('/Chat?intent=grounding');
    await expect(page.getByTestId('chat-root')).toBeVisible();
    await expect(page.getByTestId('chat-start-first-session')).toBeDisabled();
    expect(state.writes).toHaveLength(0);
  } finally { releaseLookup(); }
  const banner=page.getByTestId('consent-banner');
  await expect(banner).toBeVisible();
  // The sidebar is allowed to open/read; its new-session action must not call AI.
  await page.getByTestId('chat-root').locator('button').filter({has:page.locator('svg.lucide-menu')}).click();
  await page.getByRole('dialog').getByTestId('chat-new-conversation').click();
  expect(state.writes).toHaveLength(0);
  await banner.getByTestId('consent-accept').click();
  await expect(banner).toHaveCount(0);
  await expect.poll(()=>state.writes.filter(x=>/\/agents\/conversations$/.test(x.path)).length,{timeout:30000}).toBe(1);
  await expect.poll(()=>state.writes.filter(x=>x.path.includes('/messages')).length,{timeout:30000}).toBe(1);
});

test('auth screen respects injected top, bottom and landscape side insets',async({page,baseURL})=>{
  await page.setViewportSize({width:390,height:500});
  await prepare(page,baseURL!,'he');
  await page.route(/\/entities\/User\/me(?:[?]|$)/, route => route.fulfill({status:401,json:{}}));
  await page.goto('/login');
  const layout=page.getByTestId('auth-layout');
  await expect(layout).toBeVisible();
  await page.evaluate(()=>{
    const root=document.documentElement;
    for(const [edge,value] of [['top',30],['bottom',26],['left',7],['right',11]]) root.style.setProperty('--safe-area-inset-'+edge,value+'px');
  });
  await expect.poll(()=>layout.evaluate(el=>{
    const s=getComputedStyle(el);
    return [s.paddingTop,s.paddingBottom,s.paddingLeft,s.paddingRight].map(parseFloat);
  })).toEqual([50,46,23,27]);
  const register=layout.locator('a[href^="/register"]');
  await register.scrollIntoViewIfNeeded();
  await expect(register).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('compact chat keyboard layout retains top inset instead of zeroing it',async({page,baseURL})=>{
  await page.setViewportSize({width:390,height:500});
  await prepare(page,baseURL!);
  await page.goto('/Chat');
  const input=page.getByTestId('therapist-chat-input');
  await expect(input).toBeVisible();
  await page.evaluate(()=>document.documentElement.style.setProperty('--safe-area-inset-top','30px'));
  await input.focus();
  await expect.poll(()=>page.locator('#app-scroll-container').evaluate(el=>parseFloat(getComputedStyle(el).paddingTop))).toBe(30);
  await expect(input).toBeInViewport();
});
