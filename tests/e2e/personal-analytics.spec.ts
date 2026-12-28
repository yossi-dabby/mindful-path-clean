import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';

async function prepare(page, { locale = 'en', active = true, full = false, empty = false, error = false, expiry = '2099-01-01T00:00:00Z' } = {}) {
  await mockApi(page);
  await page.addInitScript(locale => {
    localStorage.setItem('language', locale); localStorage.setItem('i18nextLng', locale);
    localStorage.setItem('chat_consent_accepted', 'true');
    (window as any).__TEST_APP_ID__ = 'test-app-id'; (window as any).__DISABLE_ANALYTICS__ = true;
  }, locale);
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const history = Array.from({ length: 30 }, (_, index) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - index, 12);
    return { date: [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'),
      mood: index % 2 ? 'okay' : 'good', energy_level: index % 2 ? 'moderate' : 'high' };
  });
  await page.route('**/entities/Subscription**', route => route.fulfill({ json: active ? [{ id: 'verified-sub', owner_user_id: 'test-user-123', plan_type: 'premium', status: 'active', entitlement_active: true, current_period_end: expiry }] : [] }));
  await page.route('**/entities/MoodEntry**', route => error ? route.fulfill({ status: 503, json: { error: 'SYNTHETIC_UNAVAILABLE' } }) : route.fulfill({ json: empty ? [] : full ? history : [{ date, mood: 'good' }] }));
  await page.route('**/entities/ThoughtJournal**', route => route.fulfill({ json: empty ? [] : [{ cognitive_distortions: ['SYNTHETIC pattern'], emotion_intensity: 3, outcome_emotion_intensity: 7, situation: 'private text not for export' }] }));
  await page.route('**/entities/Exercise?**', route => route.fulfill({ json: [{ id: 'synthetic-exercise', category: 'breathing', completed_count: 1000 }] }));
  await page.route('**/entities/UserExerciseProgress**', route => route.fulfill({ json: empty ? [] : [{ exercise_id: 'synthetic-exercise', completed_count: 3 }] }));
  await page.goto('/AdvancedAnalytics');
}

for (const locale of ['en', 'he']) {
  for (const width of [360, 768, 1440]) {
    test(`actual analytics ${locale} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await prepare(page, { locale });
      await expect(page.getByRole('button', { name: /CSV/ })).toBeEnabled();
      await expect(page.getByText('4.0', { exact: true })).toBeVisible();
      await expect(page.getByText('1/30', { exact: true })).toBeVisible();
      await expect(page.getByRole('tab')).toHaveCount(3);
      const downloadPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: /CSV/ }).click();
      const download = await downloadPromise;
      const stream = await download.createReadStream(); let csv = '';
      for await (const part of stream!) csv += part.toString('utf8');
      expect(csv).toContain('daily_average_mood'); expect(csv).toContain('SYNTHETIC pattern'); expect(csv).not.toContain('private text');
      await page.getByRole('tab').nth(1).click();
      await expect(page.getByText('3.0/10', { exact: true })).toBeVisible();
      await expect(page.getByText('7.0/10', { exact: true })).toBeVisible();
      await expect(page.getByText('+4.0', { exact: true })).toBeVisible();
      expect(await page.locator('body').innerText()).not.toMatch(/87%|43%|7\.2\/10|4\.1\/10/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await page.getByRole('tab').nth(2).click();
      await expect(page.locator('.recharts-bar')).toBeVisible();
    });
  }
}
test('empty account shows unknown averages and disables export', async ({ page }) => {
  await prepare(page, { empty: true });
  await expect(page.getByText('No saved data to display yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: /CSV/ })).toBeDisabled();
  await expect(page.getByText('0/30', { exact: true })).toBeVisible();
  await page.getByRole('tab').nth(1).click();
  await expect(page.getByText('Not enough paired ratings yet.')).toBeVisible();
});
test('failed data load shows an error rather than empty or successful analytics', async ({ page }) => {
  await prepare(page, { error: true });
  await expect(page.getByRole('alert').filter({ hasText: 'Your records could not be loaded.' })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('button', { name: /CSV/ })).toBeDisabled();
});
test('expired subscription locks analytics while page remains open', async ({ page }) => {
  await prepare(page, { expiry: new Date(Date.now() + 25000).toISOString() });
  await expect(page.getByRole('button', { name: /CSV/ })).toBeEnabled();
  await page.clock.install();
  await page.clock.fastForward(30000);
  await expect(page.getByRole('button', { name: /Go Premium/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /CSV/ })).toHaveCount(0);
});
test('free account has locked analytics and cannot start a live purchase', async ({ page }) => {
  await prepare(page, { active: false });
  await page.getByRole('button', { name: /Go Premium/ }).first().click();
  await expect(page.getByTestId('premium-paywall')).toBeVisible();
  await expect(page.getByTestId('premium-purchase-button')).toHaveCount(0);
});

test('a full month uses the account ID on every personal filter and the explicit subscription owner', async ({ page }) => {
  const observed = new Map<string, any[]>();
  page.on('request', req => {
    const url = new URL(req.url());
    const match = url.pathname.match(/\/entities\/(Subscription|MoodEntry|ThoughtJournal|UserExerciseProgress)$/);
    if (!match || req.method() !== 'GET') return;
    const q = JSON.parse(url.searchParams.get('q') || '{}');
    observed.set(match[1], [...(observed.get(match[1]) || []), q]);
  });
  await prepare(page, { full: true });
  await expect(page.getByText('30/30', { exact: true })).toBeVisible();
  await expect(page.getByText('3.5', { exact: true })).toBeVisible();
  for (const table of ['Subscription','MoodEntry','ThoughtJournal','UserExerciseProgress']) {
    const key = table === 'Subscription' ? 'owner_user_id' : 'created_by_id';
    expect(observed.get(table)).toContainEqual(expect.objectContaining({ [key]: 'test-user-123' }));
    for (const q of observed.get(table) || []) expect(q).not.toHaveProperty('created_by');
  }
});
