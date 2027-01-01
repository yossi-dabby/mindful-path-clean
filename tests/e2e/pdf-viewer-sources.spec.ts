import { expect, test } from '@playwright/test';
import { mockApi } from '../helpers/ui';

test('PDF viewer declines an external file before loading or offering a download', async ({page,baseURL}) => {
  if (!['localhost','127.0.0.1'].includes(new URL(baseURL!).hostname)) throw Error('Local fixtures only');
  await mockApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('language','en');
    localStorage.setItem('age_verified','true');
    (window as any).__DISABLE_ANALYTICS__=true;
  });
  const source='https://files.example.test/file.pdf';
  let reads=0;
  await page.route('https://files.example.test/**', route => {
    reads++;
    return route.abort();
  });
  await page.goto('/pdf-viewer?file='+encodeURIComponent(source));
  await expect(page.getByRole('status').filter({has:page.getByRole('heading')})).toBeVisible();
  await expect(page.getByRole('button',{name:/download/i})).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(reads).toBe(0);
});
