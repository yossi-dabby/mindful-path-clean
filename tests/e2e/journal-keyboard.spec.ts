import { expect, test, type Locator } from '@playwright/test';
import { prepareJournalStage4, journalCopy } from '../helpers/journalStage4';

test('keyboard-only journal from new entry to one saved Hebrew record', async ({ page }) => {
  const state = await prepareJournalStage4(page, { language: 'he', populated: false });
  const copy = journalCopy('he');
  const form = page.getByTestId('journal-record-form');
  const next = form.getByRole('button', {name: copy.common.continue, exact: true});
  async function reach(target: Locator) {
    await expect(target).toBeVisible();
    for (let n = 0; n < 90; n++) {
      if (await target.evaluate(el => el === document.activeElement)) return;
      await page.keyboard.press('Tab');
    }
    throw new Error('Could not reach ' + target.toString() + ' by tabbing');
  }
  async function enter(target: Locator) {
    await reach(target);
    await page.keyboard.press('Enter');
  }
  async function write(index: number, value: string) {
    await reach(form.locator('.ql-editor').nth(index));
    await page.keyboard.insertText(value);
  }
  await page.goto('/Journal');
  await enter(page.getByRole('button', {name:'רשומה חדשה', exact:true}));
  await write(0, 'חיכיתי בתחנה');
  await write(1, 'חשבתי שאאחר');
  await enter(next);
  await enter(form.getByRole('button', {name:copy.taxonomy.emotions.anxious, exact:true}));
  await reach(form.getByRole('slider'));
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await enter(next);
  await write(0, 'כבר מאוחר');
  await write(1, 'יצאתי מוקדם');
  await enter(next);
  await write(0, 'עדיין יש לי זמן');
  await enter(next);
  expect(state.db.ThoughtJournal).toHaveLength(0);
  await enter(form.getByRole('button', {name:copy.form.save_entry,exact:true}));
  await expect(form.getByRole('heading', {name:copy.form.saved_title,exact:true})).toBeVisible();
  expect(state.db.ThoughtJournal).toHaveLength(1);
  expect(state.db.ThoughtJournal[0].balanced_thought).toContain('עדיין יש לי זמן');
  await page.keyboard.press('Escape');
  await expect(form).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
});
