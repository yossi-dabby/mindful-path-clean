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
  const results = new Map<string, { status?: number; body: any; delay?: number }>();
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
      if (url.pathname.endsWith('/entities/User/me')) return route.fulfill({json:user,headers});
      if (url.pathname.includes('/analytics/') || url.pathname.includes('/app-logs/')) return route.fulfill({status:204,headers});
      return route.fulfill({json:[],headers});
    }
    return route.abort();
  });
  return { calls, results };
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
  await expect(page).toHaveURL(/\/login$/);
  expect(f.calls).toEqual([1,2].map(()=>({path:'reset-password',body:{reset_token:'synthetic-reset',new_password:password}})));
});

async function register(page:Page) {
  await page.goto('/register?returnTo=%2Fprivacy%3Faccess_token%3Ddiscard');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(password);
  await page.locator('#register-confirm').fill(password);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
  await page.getByLabel('Verification code').fill('123456');
}

test('OTP response without a session token routes to login, not a protected return destination',async ({page,baseURL})=>{
  const f=await fixture(page,baseURL!);
  f.results.set('register',{body:{ok:true}});
  f.results.set('verify-otp',{body:{verified:true}});
  await register(page);
  await page.getByRole('button',{name:'Verify',exact:true}).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fprivacy$/);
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
