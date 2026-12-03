import { test, expect } from '@playwright/test';
import { mockApi } from '../helpers/ui';
import { WELLBEING_OUTCOME_STORAGE_KEY, wellbeingOutcomeStorageKey } from '../../src/lib/progressDataTools.js';

// Browser-level account isolation with synthetic identities; no live account
// login, deletion or backend record is involved.
test('local wellbeing stays isolated when changing accounts on the same device', async ({ page }) => {
  test.setTimeout(90000);
  await mockApi(page);
  let account = 'synthetic-account-a';
  await page.route('**/entities/User/me**', route => route.fulfill({ json: {
    id: account, email: account + '@example.test', full_name: 'Synthetic user',
    role: 'user', onboarding_completed: true, created_date: '2026-12-01T12:00:00Z'
  } }));
  await page.route('**/functions/accountAccess**', route => route.fulfill({ json: {
    schema_version: 1, user_id: account, policy_version: '2026-11-11',
    adult_status: 'confirmed', eligible: true, forms_review_allowed: false
  } }));
  await page.addInitScript(({ legacyKey }) => {
    localStorage.setItem('language', 'en');
    localStorage.setItem('i18nextLng', 'en');
    (window as any).__TEST_APP_ID__ = 'test-app-id';
    (window as any).__DISABLE_ANALYTICS__ = true;
    if (!localStorage.getItem(legacyKey)) localStorage.setItem(legacyKey, JSON.stringify([{
      version: '2026-09-06.1', recordedAt: '2026-12-01T12:00:00Z', wellbeing: 6, distress: 5, functioning: 4
    }]));
  }, { legacyKey: WELLBEING_OUTCOME_STORAGE_KEY });
  await page.goto('/Progress');
  const panel = page.getByTestId('progress-data-panel');
  await expect(panel).toBeVisible({ timeout: 20000 });
  await expect(panel).toContainText('Local check-ins: 0 check-ins');
  await expect(panel).toContainText('Earlier check-ins on this device had no account assignment');
  await panel.getByRole('slider', { name: 'Overall wellbeing', exact: true }).press('Home');
  await panel.getByRole('button', { name: 'Save check-in on this device', exact: true }).click();
  await expect(panel).toContainText('Local check-ins: 1 check-ins');
  account = 'synthetic-account-b';
  await page.reload();
  await expect(panel).toBeVisible({ timeout: 20000 });
  await expect(panel).toContainText('Local check-ins: 0 check-ins');
  await panel.getByRole('slider', { name: 'Overall wellbeing', exact: true }).press('End');
  await panel.getByRole('button', { name: 'Save check-in on this device', exact: true }).click();
  await expect(panel).toContainText('Local check-ins: 1 check-ins');
  const download = async () => {
    await panel.getByTestId('progress-export-consent').check();
    const pending = page.waitForEvent('download');
    await panel.getByTestId('progress-export-download').click();
    const stream = await (await pending).createReadStream();
    let raw=''; for await(const part of stream!) raw += part.toString('utf8');
    return JSON.parse(raw).data.wellbeingOutcomes;
  };
  expect(await download()).toMatchObject([{ wellbeing: 10 }]);
  account = 'synthetic-account-a';
  await page.reload();
  await expect(panel).toBeVisible({ timeout: 20000 });
  expect(await download()).toMatchObject([{ wellbeing: 0 }]);
  const counts=await page.evaluate(({a,b,legacy})=>[a,b,legacy].map(key=>JSON.parse(localStorage.getItem(key)||'[]').length),{
    a:wellbeingOutcomeStorageKey('synthetic-account-a'), b:wellbeingOutcomeStorageKey('synthetic-account-b'), legacy:WELLBEING_OUTCOME_STORAGE_KEY
  });
  expect(counts).toEqual([1,1,1]);
});
