import { test, expect } from '@playwright/test';
import { preparePathStage3 } from '../helpers/pathStage3';
import { prepareJournalStage4, journalCopy } from '../helpers/journalStage4';

test('Daily practice in Journal saves, reloads, edits and pauses', async ({ page }) => {
  test.setTimeout(60000);
  const state = await prepareJournalStage4(page, { language: 'en', theme: 'light' });
  const c = journalCopy('en');
  const open = () => page.getByRole('button', { name: 'Reminders', exact: true }).click();
  await page.goto('/Journal');
  await open();
  await page.getByRole('button', { name: c.reminders.create, exact: true }).click();
  await page.locator('#journal-reminder-title').fill('Daily practice');
  await page.locator('#journal-reminder-time').fill('11:15');
  await page.getByRole('button', { name: c.common.create, exact: true }).click();
  const row = page.getByRole('heading', { name: 'Daily practice', exact: true }).locator('xpath=ancestor::*[@data-ui="card"][1]');
  await expect(row).toBeVisible();
  await page.reload();
  await open();
  await expect(row).toContainText('11:15');
  await row.getByRole('button').first().click();
  await page.locator('#journal-reminder-time').fill('15:12');
  await page.getByRole('button', { name: c.common.update, exact: true }).click();
  await expect(row).toContainText('15:12');
  await row.getByRole('switch').click();
  await expect.poll(() => state.db.JournalReminder.filter(r => r.title === 'Daily practice')).toEqual([
    expect.objectContaining({ time: '15:12', frequency: 'daily', active: false })
  ]);
});

test('Daily practice shortcut and custom daily reminders use the same schedule', async ({ page }) => {
  test.setTimeout(60000);
  const { db } = await preparePathStage3(page);
  await page.goto('/Goals');
  const open = () => page.getByRole('button', { name: 'Reminders', exact: true }).first().click();
  await open();
  await page.getByRole('button', { name: 'Daily practice', exact: true }).click();
  await expect(page.locator('#goal-reminder-message')).toHaveValue('Daily practice');
  await expect(page.locator('#goal-reminder-time')).not.toHaveValue('');
  await expect(page.getByRole('button', { name: 'Frequency', exact: true })).toContainText('Daily');
  await expect(page.getByRole('button', { name: 'Send via', exact: true })).toContainText('In-app only');
  expect(db.GoalReminder).toHaveLength(0);
  await page.locator('#goal-reminder-time').fill('2038-04-08T11:15');
  await page.getByRole('button', { name: 'Create reminder', exact: true }).click();
  await expect.poll(() => db.GoalReminder).toEqual([expect.objectContaining({
    frequency: 'daily', reminder_type: 'custom', notification_method: 'in_app', custom_message: 'Daily practice',
    next_send_date: expect.stringContaining('2038-04-08')
  })]);
  await page.reload();
  await open();
  await expect(page.getByTestId('goal-schedule')).toContainText('Daily');
  await page.getByRole('switch', { name: /Custom/ }).click();
  await expect.poll(() => db.GoalReminder[0].active).toBe(false);
});
