import { test, expect, type Page } from '@playwright/test';

const email = 'auth-fixture@example.test';
const password = 'synthetic-password-42';
const token = 'synthetic-session-token';
const user = { id: 'auth-fixture-user', email, role: 'user', is_verified: true, onboarding_completed: true };

// All account operations use synthetic HTTP replies. Never contact a real
// account, email provider or Base44 authentication endpoint in these UI tests.
async function fixture(page: Page, baseURL: string) {
  const target = new URL(baseURL);
  if (!['127.0.0.1', 'localhost'].includes(target.hostname)) throw new Error('Auth fixture requires local server');
  const origin = target.origin;
  const calls: { path: string; body: any }[] = [];
  type Reply = { status?: number; body: any; delay?: number };
  const results = new Map<string, Reply>();
  // A first-time registrant is signed out. A hosted callback may already
  // have a cookie, even when there is no client-side token in storage.
  const sessions: Reply[] = [];
  const accessChecks: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem('language', 'en');
    localStorage.setItem('i18nextLng', 'en');
    localStorage.setItem('theme', 'light');
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
  });
  // Only intercept the API namespace and separately deny nonlocal non-API
  // traffic. Local scripts, CSS and other static assets use the actual server.
  await page.route(url => url.origin !== origin && !url.pathname.startsWith('/api/'), route => {
    if (new URL(route.request().url()).hostname === 'fonts.googleapis.com') return route.fulfill({status:200,contentType:'text/css',body:''});
    return route.abort();
  });
  await page.route(url => url.pathname.startsWith('/api/'), async route => {
    const req = route.request(), url = new URL(req.url());
    const match = url.pathname.match(/\/api\/apps\/[^/]+\/auth\/([^/]+)$/);
    if (match) {
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: {
        'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': req.headers()['access-control-request-headers'] || '*',
      }});
      if (req.method() !== 'POST' || !results.has(match[1])) return route.abort();
      const result = results.get(match[1])!;
      calls.push({ path: match[1], body: req.postDataJSON() });
      if (result.delay) await new Promise(resolve => setTimeout(resolve, result.delay));
      return route.fulfill({ status: result.status || 200, json: result.body,
        headers: {'Access-Control-Allow-Origin': origin} });
    }
    if (url.pathname.startsWith('/api/')) {
      const headers = { 'Access-Control-Allow-Origin': origin };
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: {
        ...headers, 'Access-Control-Allow-Methods':'GET,POST,OPTIONS',
        'Access-Control-Allow-Headers': req.headers()['access-control-request-headers'] || '*',
      }});
      if (url.pathname.includes('/public-settings/')) return route.fulfill({json:{id:'fixture',flags:{}},headers});
      if (url.pathname.endsWith('/entities/User/me')) {
        const result = sessions.shift() ?? { status: 401, body: { message: 'Unauthenticated' } };
        if (result.delay) await new Promise(resolve => setTimeout(resolve, result.delay));
        return route.fulfill({ status: result.status ?? 200, json: result.body, headers });
      }
      if (url.pathname.endsWith('/functions/accountAccess')) {
        accessChecks.push(req.postDataJSON().action);
        return route.fulfill({ headers, json: {
          schema_version: 1, user_id: user.id, policy_version: '2026-11-11',
          adult_status: 'pending', eligible: false, forms_review_allowed: false,
        } });
      }
      if (url.pathname.includes('/analytics/') || url.pathname.includes('/app-logs/')) return route.fulfill({status:204,headers});
      return route.fulfill({json:[],headers});
    }
    return route.abort();
  });
  return { calls, results, sessions, accessChecks };
}

async function loginFields(page: Page) {
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
}

test('email sign-in rejects invalid credentials, then commits only a successful token and sanitized return path', async ({page,baseURL}) => {
  const f = await fixture(page,baseURL!);
  f.results.set('login',{status:401,body:{message:'Invalid credentials'}});
  await page.goto('/login?returnTo=%2Fprivacy%3Faccess_token%3Ddiscard');
  await loginFields(page);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Check your details');
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBeNull();
  f.results.set('login',{body:{access_token:token,user}});
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBe(token);
  expect(f.calls.filter(x=>x.path==='login')).toHaveLength(2);
});

test('recovery returns to the app sign-in in the selected language even after a reload', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  await page.goto('/signin?lang=he');
  const layout = page.getByTestId('auth-layout');
  await expect(layout).toHaveAttribute('dir', 'rtl');
  await page.locator('#email').fill(email);
  await page.getByRole('link', { name: 'שכחתם סיסמה?' }).click();
  await expect(page.locator('#email')).toHaveValue(email);
  await page.getByRole('link', { name: 'חזרה לכניסה' }).click();
  // /login renders the same React component locally, but the host takes
  // over on a full page load. Require the public app entry point as well.
  await expect(page).toHaveURL('/signin?lang=he');
  await page.reload();
  await expect(page).toHaveTitle('שמחים שחזרתם | Mindful Path');
  await expect(layout).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('input[type=password]')).toHaveCount(1);
  await expect(page.locator('#email')).toHaveValue('');
  expect(f.calls).toEqual([]);
});

test('a language change on the recovery page controls the return link and both policy links', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  await page.goto('/forgot-password?lang=en');
  await page.getByTestId('auth-layout').getByRole('button').filter({hasText: 'English'}).click();
  await page.getByRole('menuitem', {name: 'עברית'}).click();
  await expect(page).toHaveURL('/forgot-password?lang=he');
  await page.getByRole('link', {name: 'חזרה לכניסה'}).click();
  await expect(page).toHaveURL('/signin?lang=he');
  await expect(page.getByRole('link', {name: 'הודעת פרטיות'})).toHaveAttribute('href', /\/privacy\?lang=he$/);
  await expect(page.getByRole('link', {name: 'תנאי שימוש'})).toHaveAttribute('href', /\/terms\?lang=he$/);
  expect(f.calls).toEqual([]);
});

const policyLabels = [
  ['he', 'הודעת פרטיות', 'תנאי שימוש'],
  ['en', 'Privacy Notice', 'Terms of Use'],
  ['es', 'Aviso de privacidad', 'Términos de uso'],
  ['fr', 'Avis de confidentialité', 'Conditions d’utilisation'],
  ['de', 'Datenschutzhinweis', 'Nutzungsbedingungen'],
  ['it', 'Informativa sulla privacy', 'Termini di utilizzo'],
  ['pt', 'Aviso de privacidade', 'Termos de utilização'],
];
for (const [locale, privacy, terms] of policyLabels) {
  test('sign-in and registration match localized policy titles and URLs in ' + locale, async ({page, baseURL}) => {
    const f = await fixture(page, baseURL!);
    for (const route of ['signin', 'register']) {
      await page.goto('/' + route + '?lang=' + locale);
      for (const [path, name] of [['privacy', privacy], ['terms', terms]]) {
        const link = page.getByRole('link', {name, exact: true});
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', 'https://mindful-path-production-7704.up.railway.app/' + path + '?lang=' + locale);
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
    }
    expect(f.calls).toEqual([]);
  });
}

test('password reset request is single-flight and uses the same account-neutral reply on success and failure', async ({page,baseURL}) => {
  const f=await fixture(page,baseURL!);
  for (const status of [200,404]) {
    f.results.set('reset-password-request',{status,body:status===200?{ok:true}:{message:'not found'},delay:300});
    await page.goto('/forgot-password');
    await page.locator('#email').fill(email);
    await page.locator('form').evaluate(form=>{
      form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    });
    await expect(page.getByText('If an account exists with that email, you will receive a password reset link shortly.',{exact:true})).toBeVisible();
  }
  expect(f.calls.filter(x=>x.path==='reset-password-request')).toEqual([
    {path:'reset-password-request',body:{email}},{path:'reset-password-request',body:{email}},
  ]);
});

test('missing, blank and ambiguous reset links never submit a reset', async ({page,baseURL}) => {
  const f=await fixture(page,baseURL!);
  for(const query of ['', '?token=', '?token=%20', '?token=first&token=second']){
    await page.goto('/reset-password'+query);
    await expect(page.getByRole('heading',{name:'Invalid reset link'})).toBeVisible();
    await expect(page.locator('input[type=password]')).toHaveCount(0);
    await expect(page.getByRole('link',{name:'Request a new link'})).toBeVisible();
  }
  expect(f.calls).toHaveLength(0);
});

test('reset rejects mismatches and provider errors, then returns to login after success', async ({page,baseURL})=>{
  const f=await fixture(page,baseURL!);
  f.results.set('reset-password',{status:400,body:{message:'Invalid or expired token'}});
  await page.goto('/reset-password?token=synthetic-reset');
  await page.locator('#password').fill(password);
  await page.locator('#confirm').fill('different-password');
  await page.getByRole('button',{name:'Reset password',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('The passwords do not match');
  expect(f.calls).toHaveLength(0);
  await page.locator('#confirm').fill(password);
  await page.getByRole('button',{name:'Reset password',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Please request a new link');
  f.results.set('reset-password',{body:{ok:true},delay:300});
  await page.locator('form').evaluate(form=>{
    form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  });
  await expect(page).toHaveURL('/signin?lang=en');
  await expect(page.locator('input[type=password]')).toHaveCount(1);
  expect(f.calls).toEqual([1,2].map(()=>({path:'reset-password',body:{reset_token:'synthetic-reset',new_password:password}})));
});

test('hosted signup returns to the normal access gate without showing a second form', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  f.sessions.push({status:401, body:{}}, {body:user});
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('#register-email')) sessionStorage.setItem('saw-registration', 'yes');
    }).observe(document, {childList:true, subtree:true});
  });
  await page.goto('/register');
  await expect(page).toHaveURL(new URL('/', baseURL!).href);
  await expect(page.getByTestId('account-access-gate')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('saw-registration'))).toBeNull();
  expect(f.accessChecks).toEqual(['status']);
  expect(f.calls).toEqual([]);
});

test('registration resumes only safe destinations and replaces the registration history entry', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  await page.goto('/terms');
  f.sessions.push({body:user});
  await page.goto('/register?returnTo=' + encodeURIComponent('/privacy?lang=he&access_token=discard'));
  await expect(page).toHaveURL(/\/privacy\?lang=he$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/terms$/);
  for (const target of ['/REGISTER/?returnTo=%2Flogin', '/login', '//example.test/']) {
    f.sessions.push({body:user});
    await page.goto('/register?returnTo=' + encodeURIComponent(target));
    await expect(page).toHaveURL(new URL('/', baseURL!).href);
  }
  expect(f.calls).toEqual([]);
});

test('a restricted account cannot use registration to enter the app', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  f.sessions.push({status:403, body:{message:'Restricted', extra_data:{reason:'user_not_registered'}}});
  await page.goto('/register');
  await expect(page.getByRole('alert').getByRole('heading', {name:'Access restricted'})).toBeVisible();
  await expect(page.locator('#register-email')).toHaveCount(0);
  expect(f.calls).toEqual([]);
  expect(f.accessChecks).toEqual([]);
});

test('unavailable identity lookup offers retry without starting registration or granting access', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  f.sessions.push({status:503, body:{}}, {body:user});
  await page.goto('/register?returnTo=%2Fprivacy');
  const error = page.getByTestId('startup-error-screen');
  await expect(error).toBeVisible();
  await expect(page.locator('#register-email')).toHaveCount(0);
  await error.getByRole('button').click();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(f.calls).toEqual([]);
  expect(f.accessChecks).toEqual([]);
});

async function register(page:Page) {
  await page.goto('/register?returnTo=%2Fprivacy%3Faccess_token%3Ddiscard');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(password);
  await page.locator('#register-confirm').fill(password);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
  await expect(page.locator('a[href="/signin?lang=en&returnTo=%2Fprivacy"]')).toBeVisible();
  await page.getByLabel('Verification code').fill('123456');
}

test('OTP response without a session token routes to login, not a protected return destination',async ({page,baseURL})=>{
  const f=await fixture(page,baseURL!);
  f.results.set('register',{body:{ok:true}});
  f.results.set('verify-otp',{body:{verified:true}});
  await register(page);
  await page.getByRole('button',{name:'Verify',exact:true}).click();
  await expect(page).toHaveURL('/signin?lang=en&returnTo=%2Fprivacy');
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBeNull();
  expect(f.calls.map(x=>x.path)).toEqual(['register','verify-otp']);
});

test('OTP rejection stays retryable and successful verification commits the new session',async ({page,baseURL})=>{
  const f=await fixture(page,baseURL!);
  f.results.set('register',{body:{ok:true}});
  f.results.set('verify-otp',{status:400,body:{message:'Invalid OTP'}});
  await register(page);
  await page.getByRole('button',{name:'Verify',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('The verification code is invalid');
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBeNull();
  f.results.set('verify-otp',{body:{access_token:token,user}});
  await page.getByRole('button',{name:'Verify',exact:true}).click();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(await page.evaluate(()=>localStorage.getItem('base44_access_token'))).toBe(token);
});

for (const path of ['/signin', '/login']) {
  test('hosted authentication resolves before rendering a second form on ' + path, async ({page,baseURL}) => {
    const f = await fixture(page, baseURL!);
    f.sessions.push({status:401,body:{}}, {body:user});
    await page.addInitScript(() => {
      new MutationObserver(() => {
        if (document.querySelector('input[type="password"]')) sessionStorage.setItem('duplicate-form', 'yes');
      }).observe(document, {childList:true, subtree:true});
    });
    await page.goto(path + '?lang=he');
    await expect(page.getByTestId('account-access-gate')).toBeVisible();
    await expect(page).toHaveURL(new URL('/', baseURL!).href);
    await expect(page.locator('html')).toHaveAttribute('dir','rtl');
    expect(await page.evaluate(() => sessionStorage.getItem('duplicate-form'))).toBeNull();
    expect(f.accessChecks).toEqual(['status']);
    expect(f.calls).toEqual([]);
  });
}

test('sign-in preserves validated destinations and replaces the callback in history', async ({page,baseURL}) => {
  const f = await fixture(page, baseURL!);
  await page.goto('/terms');
  f.sessions.push({body:user});
  await page.goto('/signin?returnTo=' + encodeURIComponent('/privacy?lang=he&access_token=discard'));
  await expect(page).toHaveURL('/privacy?lang=he');
  await page.goBack();
  await expect(page).toHaveURL('/terms');
  for (const path of ['/signin?lang=he','/login','/REGISTER/','//example.invalid']) {
    f.sessions.push({body:user});
    await page.goto('/signin?returnTo=' + encodeURIComponent(path));
    await expect(page).toHaveURL(new URL('/',baseURL!).href);
    await expect(page.getByTestId('account-access-gate')).toBeVisible();
  }
  expect(f.calls).toEqual([]);
});

test('sign-in keeps a failed lookup and a restricted member out of the app', async ({page,baseURL}) => {
  const f = await fixture(page, baseURL!);
  f.sessions.push({status:503,body:{}},{status:403,body:{extra_data:{reason:'user_not_registered'}}});
  await page.goto('/signin');
  const error = page.getByTestId('startup-error-screen');
  await expect(error).toBeVisible();
  await expect(page.locator('#email')).toHaveCount(0);
  await error.getByRole('button').click();
  await expect(page.getByRole('alert').getByRole('heading',{name:'Access restricted'})).toBeVisible();
  await expect(page.locator('#email')).toHaveCount(0);
  expect(f.accessChecks).toEqual([]);
  expect(f.calls).toEqual([]);
});

test('Hebrew recovery keeps entered addresses out of links and gives one generic login error', async ({page, baseURL}) => {
  const f = await fixture(page, baseURL!);
  await page.goto('/signin?lang=he');
  await loginFields(page);
  let prior = '';
  for (const message of ['Unknown user', 'Wrong password']) {
    f.results.set('login', {status:401, body:{message}});
    await page.locator('#password').press('Enter');
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('בדקו את כתובת');
    expect(await alert.innerText()).not.toMatch(/Unknown|Wrong|auth-fixture/);
    if (prior) expect(await alert.innerText()).toBe(prior);
    prior = await alert.innerText();
  }
  await expect.poll(() => f.calls.length).toBe(2);
  const reset = page.getByRole('link', {name:'שכחתם סיסמה?'});
  await expect(reset).toHaveAttribute('href', '/forgot-password?lang=he');
  await reset.press('Enter');
  await expect(page).toHaveURL('/forgot-password?lang=he');
  await expect(page.locator('#email')).toHaveValue(email);
  expect(await page.evaluate(() => localStorage.getItem('base44_access_token'))).toBeNull();
});

test('Hebrew entry explains recovery before the private sign-in page', async ({page}) => {
  const { renderPublicInformation } = await import('../../server/public-information.mjs');
  await page.context().setOffline(true);
  for (const path of ['/app', '/start']) {
    await page.setContent(renderPublicInformation(path, 'he'));
    const link = page.locator('.entry-recovery a');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://app.mindful-path.me/forgot-password?lang=he');
    await link.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.entry-guide summary')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.entry-guide ol')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
    expect(await page.locator('input,form').count()).toBe(0);
  }
});
