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

test('Daily practice rejects a matching active reminder after reload but accepts a different time', async ({ page }) => {
  test.setTimeout(60000);
  const { db, writes } = await preparePathStage3(page);
  const open = () => page.getByRole('button', { name: 'Reminders', exact: true }).first().click();
  const shortcut = page.getByRole('button', { name: 'Daily practice', exact: true });
  const time = page.locator('#goal-reminder-time');
  const create = page.getByRole('button', { name: 'Create reminder', exact: true });
  const saves = () => writes.filter(w => w.entity === 'GoalReminder' && w.method === 'POST');
  await page.goto('/Goals');
  await open();
  await shortcut.click();
  await time.fill('2038-04-08T11:15');
  await create.click();
  await expect(shortcut).toBeVisible();
  await expect.poll(saves).toHaveLength(1);
  await page.reload();
  await open();
  await expect(page.getByTestId('goal-schedule')).toHaveCount(1);
  await shortcut.click();
  await time.fill('2038-04-08T11:15');
  await create.click();
  await expect(page.getByRole('alert').filter({ hasText: /already active/i })).toBeVisible();
  expect(saves()).toHaveLength(1);
  expect(db.GoalReminder).toHaveLength(1);
  await expect(time).toHaveValue('2038-04-08T11:15');
  await time.fill('2038-04-08T12:15');
  await create.click();
  await expect(shortcut).toBeVisible();
  await expect.poll(saves).toHaveLength(2);
  await expect(page.getByTestId('goal-schedule')).toHaveCount(2);
});

test('a paused daily duplicate cannot be reactivated while the original is active in Hebrew', async ({ page }) => {
  test.setTimeout(60000);
  const { db, writes } = await preparePathStage3(page, { language: 'he' });
  const reminder = {
    goal_id: 'qa-active', frequency: 'daily', reminder_type: 'custom', notification_method: 'in_app',
    custom_message: 'תרגול יומי', next_send_date: '2038-04-08T10:15:00Z', time_zone: 'Asia/Jerusalem',
  };
  db.GoalReminder.push({ ...reminder, id: 'first', active: true }, { ...reminder, id: 'second', active: false });
  await page.goto('/Goals');
  await page.getByRole('button', { name: 'תזכורות', exact: true }).first().click();
  const switches = page.getByRole('switch', { name: /מותאם אישית/ });
  await switches.nth(1).click();
  await expect(page.getByRole('alert').filter({ hasText: 'כבר יש תזכורת יומית' })).toBeVisible();
  await expect(switches.nth(1)).not.toBeChecked();
  expect(writes.filter(w => w.entity === 'GoalReminder')).toHaveLength(0);
  await switches.first().click();
  await expect.poll(() => db.GoalReminder[0].active).toBe(false);
  await switches.nth(1).click();
  await expect.poll(() => db.GoalReminder.map(r => r.active)).toEqual([false, true]);
});

test.describe('a matching daily reminder is off', () => {
  test.use({ timezoneId: 'Asia/Jerusalem' });
  for (const language of ['en', 'he']) {
    test('cancel, revalidate and reactivate the same reminder after reload in ' + language, async ({ page }) => {
      test.setTimeout(60000);
      const { db, writes } = await preparePathStage3(page, { language });
      const english = language === 'en';
      const label = english ? 'Daily practice' : 'תרגול יומי';
      const original = {
        id: 'paused', goal_id: 'qa-active', frequency: 'daily', reminder_type: 'custom',
        notification_method: 'in_app', custom_message: label, active: false,
        time_zone: 'Asia/Jerusalem', next_send_date: '2026-12-25T07:00:00.000Z',
        last_sent: '2026-12-24T07:05:00.000Z',
      };
      db.GoalReminder.push({ ...original });
      const changes = () => writes.filter(w => w.entity === 'GoalReminder');
      const open = () => page.getByRole('button', { name: english ? 'Reminders' : 'תזכורות', exact: true }).first().click();
      const shortcut = page.getByRole('button', { name: label, exact: true });
      const time = page.locator('#goal-reminder-time');
      const submit = page.getByTestId('goal-reminder-submit');
      const confirm = page.getByRole('button', { name: english ? 'Reactivate' : 'הפעלה מחדש', exact: true });
      const request = async () => {
        await shortcut.click();
        await time.fill('2038-01-15T09:00');
        await submit.click();
        await expect(page.getByRole('alert').filter({ hasText: english ? /reminder is off/ : /כבויה/ })).toBeVisible();
        await expect(confirm).toBeEnabled();
        expect(changes()).toHaveLength(0);
      };
      await page.goto('/Goals');
      await open();
      await request();
      await page.getByTestId('goal-reminder-cancel').click();
      await page.getByRole('alertdialog').getByRole('button', { name: english ? 'Leave without saving' : 'יציאה ללא שמירה' }).click();
      await expect(shortcut).toBeVisible();
      expect(changes()).toHaveLength(0);
      expect(db.GoalReminder).toEqual([original]);
      await page.reload();
      await open();
      await request();
      await time.fill('2038-01-15T10:00');
      await expect(confirm).toHaveCount(0);
      await time.fill('2038-01-15T09:00');
      await submit.click();
      await confirm.click();
      await expect(shortcut).toBeVisible();
      expect(changes()).toHaveLength(1);
      expect(changes()[0].method).not.toBe('POST');
      const expected = { ...original, active: true, next_send_date: '2038-01-15T07:00:00.000Z' };
      expect(db.GoalReminder).toEqual([expected]);
      await page.reload();
      await open();
      await expect(page.getByTestId('goal-schedule')).toHaveCount(1);
      await expect(page.getByRole('switch', { name: english ? /Custom/ : /מותאם אישית/ })).toBeChecked();
      expect(db.GoalReminder).toEqual([expected]);
    });
  }

  test('a replacement row cannot inherit prior consent', async ({ page }) => {
    const { db, writes } = await preparePathStage3(page);
    db.GoalReminder.push({
      id: 'old', goal_id: 'qa-active', frequency: 'daily', reminder_type: 'custom', active: false,
      notification_method: 'in_app', custom_message: 'Daily practice', time_zone: 'Asia/Jerusalem',
      next_send_date: '2026-12-25T07:00:00.000Z',
    });
    await page.goto('/Goals');
    await page.getByRole('button', { name: 'Reminders', exact: true }).first().click();
    await page.getByRole('button', { name: 'Daily practice', exact: true }).click();
    await page.locator('#goal-reminder-time').fill('2038-01-15T09:00');
    await page.getByTestId('goal-reminder-submit').click();
    const confirm = page.getByRole('button', { name: 'Reactivate', exact: true });
    await expect(confirm).toBeEnabled();
    db.GoalReminder[0].id = 'replacement';
    await confirm.click();
    await expect(page.getByRole('alert').filter({ hasText: /could not save/i })).toBeVisible();
    expect(writes.filter(w => w.entity === 'GoalReminder')).toHaveLength(0);
    expect(db.GoalReminder[0].active).toBe(false);
  });
});
