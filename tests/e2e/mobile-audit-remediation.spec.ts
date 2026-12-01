import { test, expect } from '@playwright/test';
import { prepareJournalStage4, journalCopy, openJournalTemplate, closeJournalDialog, assertPathTextContrast } from '../helpers/journalStage4';

test('journal draft survives navigation, remains out of browser storage, and can be discarded', async ({ page }) => {
  // Three dialog openings and two route transitions share one scenario budget.
  // Bound each action independently so a stuck control still fails promptly.
  test.setTimeout(90_000);
  page.setDefaultTimeout(15_000);
  await prepareJournalStage4(page, { language: 'en', populated: false });
  await page.goto('/Journal');
  const name = journalCopy('en').templates.default.cbt.name;
  let dialog = await openJournalTemplate(page, 'en', name);
  await dialog.locator('.ql-editor').first().fill('Synthetic retained journal draft');
  await closeJournalDialog(page);
  // Real client navigation preserves the authenticated in-memory session.
  await page.evaluate(() => { history.pushState({}, '', '/Home'); window.dispatchEvent(new PopStateEvent('popstate')); });
  await expect(page.getByTestId('journal-page')).toHaveCount(0);
  await page.evaluate(() => { history.pushState({}, '', '/Journal'); window.dispatchEvent(new PopStateEvent('popstate')); });
  dialog = await openJournalTemplate(page, 'en', name);
  await expect(dialog.locator('.ql-editor').first()).toContainText('Synthetic retained journal draft');
  expect(await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]))).not.toContain('Synthetic retained journal draft');
  await dialog.getByRole('button', { name: 'Discard draft', exact: true }).click();
  dialog = await openJournalTemplate(page, 'en', name);
  await expect(dialog.locator('.ql-editor').first()).not.toContainText('Synthetic retained journal draft');
});

for (const theme of ['dark', 'light']) test(`manual ${theme} theme controls browser chrome and safe-area fallback`, async ({ page }) => {
  await prepareJournalStage4(page, { theme, populated: false });
  await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
  await page.goto('/Journal');
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', theme === 'dark' ? '#0c121c' : '#f8f8f6');
  const measurements = await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-area-inset-bottom', '37px');
    const probe = document.createElement('p');
    probe.id = 'qa-contrast-probe';
    probe.textContent = 'Synthetic contrast sample';
    probe.style.cssText = 'position:fixed;top:90px;padding-bottom:var(--sab);color:hsl(var(--muted-foreground));background:hsl(var(--muted));z-index:9999';
    document.body.appendChild(probe);
    return { padding: getComputedStyle(probe).paddingBottom, scheme: document.documentElement.style.colorScheme };
  });
  expect(measurements).toEqual({ padding: '37px', scheme: theme });
  await assertPathTextContrast(page.locator('#qa-contrast-probe'));
});
