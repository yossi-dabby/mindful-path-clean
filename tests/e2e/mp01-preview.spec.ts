import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

test('regular viewers cannot start a pilot even through a direct link', async ({ page }) => {
  await mockApi(page);
  const requests: string[] = [];
  await page.route('https://media.mindful-path.me/**', route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto('/VideoPlayer?pilot=mp01&videoUrl=fake&videoId=fake');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
  expect(requests).toHaveLength(0);
});

test('admin preview starts through the private service and handles denial', async ({ page }) => {
  await mockApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('base44_access_token', 'synthetic-test-only');
    localStorage.setItem('language', 'en');
  });
  await page.route('**/entities/User/me**', route => route.fulfill({ json: {
    id: 'test-user-123', email: 'test@example.com', role: 'admin', onboarding_completed: true,
  } }));
  const requests: string[] = [];
  const covers: string[] = [];
  await page.route('https://media.mindful-path.me/**', route => {
    const request = route.request();
    if (['covers0.json', 'covers9.json', 'covers10.json'].some(file => request.url() === 'https://media.mindful-path.me/library-v1/' + file) && request.method() === 'GET') {
      covers.push(new URL(request.url()).pathname + ' ' + request.headers().authorization);
      return route.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': '*' } });
    }
    requests.push(request.url());
    return route.fulfill({ status: 403, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.goto('/Videos');
  const preview = page.locator('a[href$="pilot=mp01"]');
  await expect(preview).toBeVisible();
  await expect.poll(() => [...covers].sort()).toEqual([
    '/library-v1/covers0.json Bearer synthetic-test-only',
    '/library-v1/covers10.json Bearer synthetic-test-only',
    '/library-v1/covers9.json Bearer synthetic-test-only',
  ]);
  expect(requests).toHaveLength(0);
  await preview.click();
  await expect(page.getByRole('alert')).toContainText('Video unavailable');
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every(url => /^https:\/\/media\.mindful-path\.me\/(session|MP01-v1\.mp4)$/.test(url))).toBe(true);
  await expect(page.locator('video')).toHaveCount(0);
});
