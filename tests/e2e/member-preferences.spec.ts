import { test, expect, type Page } from '@playwright/test';
import { mockApi } from '../helpers/ui';

async function prepare(page: Page) {
  await mockApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('language', 'en');
    localStorage.setItem('i18nextLng', 'en');
    (window as any).__DISABLE_ANALYTICS__ = true;
  });
  const member = {
    id: 'test-user-123', email: 'test@example.com', full_name: 'QA Member', role: 'user',
    onboarding_completed: true,
    preferences: { theme: 'default', notifications: { dailyReminders: true } } as Record<string, any>,
  };
  const state = { ignore: false, writes: [] as any[], agents: [] as string[] };
  page.on('request', request => {
    if (/\/agents\/|\/evaluateTherapistResponse|\/invokeLLM/i.test(request.url())) state.agents.push(request.url());
  });
  await page.route(/\/entities\/User\/(?:me|test-user-123)(?:\?|$)/, async route => {
    const request = route.request();
    if (request.method() !== 'GET') {
      const body = request.postDataJSON();
      state.writes.push(body);
      if (!state.ignore) Object.assign(member.preferences, body.preferences);
    }
    await route.fulfill({ json: member });
  });
  await page.goto('/Settings');
  await expect(page.locator('#aiEnabled')).toBeVisible();
  return { member, state };
}

test('preferences survive refresh, pause automatic tools and keep manual activities accessible', async ({ page }) => {
  test.slow();
  const { member, state } = await prepare(page);
  for (const [key, value] of [['reduceMotion', true], ['personalizedRecommendations', false]] as const) {
    await page.locator('#' + key).click();
    await expect.poll(() => member.preferences[key]).toBe(value);
    await expect(page.locator('#' + key)).toBeEnabled();
  }
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', '');
  await expect(page.locator('#reduceMotion-hint')).toContainText('Reduced motion is on');
  await expect(page.locator('#personalizedRecommendations-hint')).toContainText('Personalized recommendations are turned off');
  await page.goto('/PersonalizedFeed');
  await expect(page.getByTestId('feature-paused')).toContainText('Personalized recommendations');
  await page.getByTestId('feature-paused').getByRole('link', { name: 'Open settings' }).click();
  await expect(page.locator('#aiEnabled')).toBeInViewport();
  await page.locator('#aiEnabled').click();
  await expect.poll(() => member.preferences.aiEnabled).toBe(false);
  await page.reload();
  await expect(page.locator('#aiEnabled')).not.toBeChecked();
  await expect(page.locator('#reduceMotion')).toBeChecked();
  await expect(page.locator('#personalizedRecommendations')).not.toBeChecked();
  for (const path of ['/Chat', '/Coach', '/StarterPath', '/TherapistTraining']) {
    await page.goto(path);
    await expect(page.getByTestId('feature-paused')).toContainText('AI tools are turned off');
    if (path === '/Chat') await expect(page.getByTestId('feature-paused').locator('a[href="/contact"]')).toBeVisible();
  }
  await page.goto('/Journal');
  await expect(page.getByTestId('journal-page')).toBeVisible();
  expect(state.agents).toEqual([]);
  await page.goto('/Settings');
  await page.locator('#aiEnabled').click();
  await expect.poll(() => member.preferences.aiEnabled).toBe(true);
  await page.goto('/Chat?e2e-test=1');
  await expect(page.getByTestId('chat-root')).toBeVisible();
});

test('only a confirmed time is used and the daily prompt stays dismissed after a reload', async ({ page }) => {
  const { member, state } = await prepare(page);
  state.ignore = true;
  await page.locator('#reduceMotion').click();
  await expect(page.locator('section[aria-labelledby=preferences-title] [role=alert]')).toBeVisible();
  await expect(page.locator('#reduceMotion')).not.toBeChecked();
  state.ignore = false;
  await page.locator('#daily-reminder-time').fill('00:00');
  await page.getByTestId('save-time').click();
  await expect.poll(() => member.preferences.reminderTime).toBe('00:00');
  await page.reload();
  await expect(page.locator('#daily-reminder-time')).toHaveValue('00:00');
  await page.goto('/Home');
  await expect(page.getByTestId('daily-reminder')).toContainText('00:00');
  await page.getByRole('button', { name: 'Dismiss for today' }).click();
  await expect(page.getByTestId('daily-reminder')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: /, QA$/ })).toBeVisible();
  await expect(page.getByTestId('daily-reminder')).toHaveCount(0);
});

test('device portrait survives refresh without uploading a photo and can be removed', async ({ page }) => {
  const { state } = await prepare(page);
  const posted: string[] = [];
  page.on('request', r => { if (r.postData()?.includes('data:image/')) posted.push(r.url()); });
  await page.getByTestId('member-photo').setInputFiles('public/icons/icon-192.png');
  await expect(page.getByTestId('remove-photo')).toBeVisible();
  await page.reload();
  const img = page.locator('img[alt="Profile photo on this device"]');
  await expect(img.first()).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await page.getByTestId('remove-photo').click();
  await expect(img).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('mp:profile-photo:v1:test-user-123'))).toBeNull();
  expect(posted).toEqual([]);
  expect(JSON.stringify(state.writes)).not.toContain('data:image/');
});

test('sign out clears device credentials and returns through the server to login', async ({ page }) => {
  await prepare(page);
  await page.evaluate(() => {
    localStorage.setItem('base44_access_token', 'synthetic');
    localStorage.setItem('token', 'synthetic');
  });
  const from = new URL('/signin?lang=en', page.url()).href;
  await page.route('**/api/apps/auth/logout**', async route => {
    const redirect = new URL(route.request().url()).searchParams.get('from_url');
    if (redirect !== from) return route.abort();
    await route.fulfill({ status: 302, headers: { location: from } });
  });
  await page.route(/\/entities\/User\/me(?:\?|$)/, route => route.fulfill({ status: 401, json: {} }));
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  await page.waitForURL(from);
  expect(await page.evaluate(() => ['base44_access_token','token'].map(key => localStorage.getItem(key)))).toEqual([null,null]);
  await expect(page.locator('#settings-full-name')).toHaveCount(0);
});

// Fulfill every app URL locally under the production origin. No live session,
// login request or network call to the hosted app is involved.
test('custom domain keeps logout on the cookie origin and provider login on Base44', async ({ page, baseURL }) => {
  test.slow();
  const origin = 'https://app.mindful-path.me';
  await mockApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('language', 'en');
    (window as any).__DISABLE_ANALYTICS__ = true;
  });
  await page.route(origin + '/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/api/') && !/\.(jsx?|tsx?)$/.test(url.pathname)) return route.fallback();
    const local = new URL(baseURL!);
    local.pathname = url.pathname;
    local.search = url.search;
    return route.fulfill({ response: await route.fetch({ url: local.href, maxRedirects: 0 }) });
  });
  await page.route('**/api/apps/auth/logout**', route => route.fulfill({ contentType: 'text/html', body: 'Session closed' }));
  await page.route('**/api/apps/auth/login**', route => route.fulfill({ contentType: 'text/html', body: 'Provider' }));
  await page.goto(origin + '/Settings');
  const signOut = page.waitForRequest('**/api/apps/auth/logout**');
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  const url = new URL((await signOut).url());
  expect(url.origin).toBe(origin);
  expect(url.searchParams.get('from_url')).toBe(origin + '/signin?lang=en');
  await page.waitForURL('**/api/apps/auth/logout**');
  await page.route(/\/entities\/User\/me(?:[?]|$)/, route => route.fulfill({status:401,json:{}}));
  await page.goto(origin + '/signin?lang=en');
  const signIn = page.waitForRequest('**/api/apps/auth/login**');
  await page.getByRole('button', { name: /Google/i }).click();
  expect(new URL((await signIn).url()).hostname).toMatch(/\.base44\.app$/);
});
