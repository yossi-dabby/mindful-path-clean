import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';
import { prepareJournalStage4, journalCopy, openJournalTemplate, advanceJournalToSave, closeJournalDialog } from '../helpers/journalStage4';
import { mockAccountAccess } from '../helpers/accountAccess';
import { problemSolvingCopy } from '../../src/components/forms/problemSolving/copy';

test('managed name survives a refresh, web logout returns to login without carrying page data', async ({ page }) => {
  await preparePathStage3(page);
  const user = { id: 'test-user-123', email: 'test@example.com', role: 'user', full_name: 'QA Provider',
    onboarding_completed: true, preferences: { theme: 'default' } };
  await page.route(/\/entities\/User\/(?:me|test-user-123)(?:\?|$)/, async route => {
    const request = route.request();
    if (request.method() !== 'GET') Object.assign(user.preferences, request.postDataJSON().preferences);
    return route.fulfill({ json: user });
  });
  await page.goto('/Settings');
  const input = page.locator('#settings-full-name');
  await expect(input).toHaveValue('QA Provider');
  await input.fill('Updated Member');
  await page.locator('#settings-profile button[type=submit]').click();
  await expect(page.locator('#settings-profile [role=status]')).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue('Updated Member');
  await page.goto('/Home');
  await expect(page.getByRole('heading', { level: 1, name: /, Updated$/ })).toBeVisible();
  await page.goto('/Settings?origin=synthetic');
  await expect(input).toHaveValue('Updated Member');
  await page.evaluate(() => sessionStorage.setItem('mp:reload-draft:v1:journal', 'synthetic'));
  await page.route('**/api/apps/auth/logout**', route => route.fulfill({ contentType: 'text/html', body: 'Signed out' }));
  const from = new URL('/signin?lang=en', page.url()).href;
  const logout = page.waitForRequest('**/api/apps/auth/logout**');
  await page.getByRole('button', { name: 'Log Out', exact: true }).click();
  expect(new URL((await logout).url()).searchParams.get('from_url')).toBe(from);
  await page.waitForURL('**/api/apps/auth/logout**');
  expect(await page.evaluate(() => sessionStorage.getItem('mp:reload-draft:v1:journal'))).toBeNull();
});

test('legacy playback resolves by id and removes private links from navigation', async ({ page }) => {
  const { db } = await preparePathStage3(page);
  const videoUrl = '/fixtures/a.webm?token=qa-private-link';
  db.Video = [{ id: 'qa-extra', title: 'QA Extra film', videoUrl }];
  await page.route('**/fixtures/a.webm*', route => route.abort());
  await page.goto('/Videos');
  const link = page.getByRole('link', { name: /QA Extra film/ }).first();
  await expect(link).toHaveAttribute('href', /VideoPlayer\?videoId=qa-extra$/);
  await link.click();
  await expect(page.locator('video')).toHaveAttribute('src', videoUrl);
  await page.evaluate(() => localStorage.setItem('base44_from_url', 'previous-qa-link'));
  await page.goto('/VideoPlayer?videoId=qa-extra&videoUrl=https%3A%2F%2Fexample.test%2Fbad%3Ftoken%3Dsecret');
  await expect(page).toHaveURL(/VideoPlayer\?videoId=qa-extra$/);
  expect(await page.evaluate(() => localStorage.getItem('base44_from_url'))).toBeNull();
  await expect(page.locator('video')).toHaveAttribute('src', videoUrl);
});

test('journal recovery needs opt-in, restores without posting, and is cleared by discard', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'en', populated: false });
  await page.goto('/Journal');
  const dialog = await openJournalTemplate(page, 'en', journalCopy('en').templates.default.cbt.name);
  const value = 'QA synthetic draft example';
  await dialog.locator('.ql-editor').first().fill(value);
  const stored = () => page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('mp:reload-draft:')).map(k => sessionStorage[k]));
  expect(await stored()).toEqual([]);
  await dialog.getByRole('checkbox', { name: /Keep this text/ }).check();
  await expect(dialog.getByText('Draft ready for refresh')).toBeVisible();
  expect(await stored()).toHaveLength(1);
  expect(JSON.stringify(await stored())).not.toContain(value);
  await page.reload();
  await page.getByRole('button', { name: 'Restore draft' }).click();
  const opened = page.getByRole('dialog');
  await expect(opened.locator('.ql-editor').first()).toContainText(value);
  await opened.getByRole('button', { name: 'Discard draft' }).click();
  await expect(opened).toHaveCount(0);
  expect(await stored()).toEqual([]);
  expect(state.db.ThoughtJournal).toHaveLength(0);
});

test('practice restores only on request and drops the temporary copy on exit', async ({ page }) => {
  await preparePathStage3(page);
  await mockAccountAccess(page, 'test-user-123', true);
  await page.goto('/TherapeuticForms?practice=start');
  const cover = page.getByTestId('start-task-pilot');
  const copy = problemSolvingCopy.en;
  await cover.getByRole('button', { name: copy.start, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[name=task]').fill('QA practice answer');
  await dialog.getByRole('checkbox', { name: /Keep this text/ }).check();
  await expect(dialog.getByText('Draft ready for refresh')).toBeVisible();
  await page.reload();
  await cover.getByRole('button', { name: 'Restore draft' }).click();
  await expect(dialog.locator('[name=task]')).toHaveValue('QA practice answer');
  await dialog.getByRole('button', { name: copy.back, exact: true }).click();
  await dialog.getByRole('button', { name: copy.stop, exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(cover.getByRole('button', { name: 'Restore draft' })).toHaveCount(0);
});

test('Hebrew journal can forget a closed draft and save a new entry once', async ({ page }) => {
  const { db } = await prepareJournalStage4(page, { language: 'he', populated: false });
  const copy = journalCopy('he');
  await page.goto('/Journal');
  const open = () => openJournalTemplate(page, 'he', copy.templates.default.cbt.name);
  const dialog = await open();
  await dialog.locator('.ql-editor').first().fill('טיוטה לבדיקה בלבד');
  await dialog.getByRole('checkbox', { name: /שמירת הטקסט/ }).check();
  await expect(dialog.getByText('הטיוטה מוכנה לשחזור')).toBeVisible();
  await closeJournalDialog(page);
  await page.getByRole('button', { name: 'מחיקת טיוטה', exact: true }).click();
  await expect(page.getByRole('button', { name: 'שחזור טיוטה' })).toHaveCount(0);
  await open();
  await expect(dialog.locator('.ql-editor').first()).not.toContainText('טיוטה לבדיקה בלבד');
  await dialog.getByRole('checkbox', { name: /שמירת הטקסט/ }).check();
  await advanceJournalToSave(page, 'he');
  await expect(dialog.getByText('הטיוטה מוכנה לשחזור')).toBeVisible();
  await dialog.getByRole('button', { name: copy.form.save_entry, exact: true }).click();
  await expect(dialog.getByRole('heading', { name: copy.form.saved_title, exact: true })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('mp:reload-draft:v1:journal'))).toBeNull();
  expect(db.ThoughtJournal).toHaveLength(1);
});

test('temporary draft becomes unavailable on account change, even after returning', async ({ page }) => {
  await prepareJournalStage4(page, { language: 'en', populated: false });
  await page.goto('/Journal');
  const dialog = await openJournalTemplate(page, 'en', journalCopy('en').templates.default.cbt.name);
  await dialog.locator('.ql-editor').first().fill('QA synthetic account one');
  await dialog.getByRole('checkbox', { name: /Keep this text/ }).check();
  await expect(dialog.getByText('Draft ready for refresh')).toBeVisible();
  const pattern = /\/entities\/User\/me(?:\?|$)/;
  const other = { id: 'other', email: 'other@example.test', full_name: 'QA Other', role: 'user', onboarding_completed: true };
  await page.route(pattern, route => route.fulfill({ json: other }));
  await mockAccountAccess(page, other.id, true);
  await page.reload();
  await expect(page.getByTestId('journal-page')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('mp:reload-draft:v1:journal'))).toBeNull();
  await page.unroute(pattern);
  await mockAccountAccess(page, 'test-user-123', true);
  await page.reload();
  await expect(page.getByTestId('journal-page')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore draft' })).toHaveCount(0);
});
