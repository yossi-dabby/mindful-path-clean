import { test, expect } from '@playwright/test';
import { prepareJournalStage4, advanceJournalToSave, journalCopy } from '../helpers/journalStage4';
import { preparePathStage3 } from '../helpers/pathStage3';

for (const language of ['he', 'en']) {
  const he = language === 'he';
  const assisted = he ? 'יצירה עם קורה' : 'Create with Cora';
  const keep = he ? 'המשך עריכה' : 'Keep editing';
  const discard = he ? 'יציאה ללא שמירה' : 'Leave without saving';
  test('new goal stays local, protects edits and saves once in ' + language, async ({ page }) => {
    const { db, writes } = await preparePathStage3(page, { language, populated: false });
    await page.goto('/Goals');
    const trigger = page.getByTestId('goal-create-direct');
    const form = page.getByRole('dialog');
    const title = form.locator('input').first();
    const prompt = page.getByRole('alertdialog');
    await trigger.click();
    await expect(page).toHaveURL(/\/Goals$/);
    await title.fill('QA title');
    await title.press('Escape');
    await expect(prompt.getByRole('button', { name: keep })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(title).toBeFocused();
    await expect(title).toHaveValue('QA title');
    await form.getByRole('button', {name: he ? 'ביטול' : 'Cancel', exact:true}).click();
    await prompt.getByRole('button', { name: keep }).click();
    await expect(title).toHaveValue('QA title');
    await title.fill('');
    await title.press('Escape');
    await expect(form).toHaveCount(0);
    await expect(prompt).toHaveCount(0);
    await trigger.click();
    await title.fill('Discard this goal');
    await form.locator('button').first().click();
    await prompt.getByRole('button', { name: discard }).click();
    await expect(form).toHaveCount(0);
    await trigger.click();
    await expect(title).toHaveValue('');
    await title.fill('Save this goal');
    expect(writes.filter(w => w.entity === 'Goal')).toHaveLength(0);
    await form.getByRole('button', {name: he ? 'יצירת מטרה' : 'Create Goal', exact:true}).click();
    await expect(form).toHaveCount(0);
    await expect(prompt).toHaveCount(0);
    expect(db.Goal).toMatchObject([{ title: 'Save this goal' }]);
    await page.getByRole('button', {name:assisted,exact:true}).click();
    await expect(page).toHaveURL(/\/Chat\?intent=goal_work$/);
  });

  test('direct journal restores an unfinished entry and saves exactly once in ' + language, async ({ page }) => {
    const { db } = await prepareJournalStage4(page, { language, populated:false });
    await page.goto('/Journal');
    const open = page.getByRole('button', {name:he ? 'רשומה חדשה' : 'New Entry', exact:true}).first();
    await open.click();
    const dialog = page.getByTestId('journal-record-form');
    const situation = dialog.locator('.ql-editor').first();
    await situation.fill('QA unsaved thought');
    await situation.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/Journal$/);
    await open.click();
    await expect(situation).toHaveText('QA unsaved thought');
    expect(db.ThoughtJournal).toHaveLength(0);
    await advanceJournalToSave(page, language);
    await dialog.getByRole('button', {name:journalCopy(language).form.save_entry, exact:true}).click();
    await expect.poll(() => db.ThoughtJournal.length).toBe(1);
    await page.reload();
    await expect(page.getByTestId('journal-entry-card')).toHaveCount(1);
    await page.getByRole('button',{name:assisted,exact:true}).click();
    await expect(page).toHaveURL(/\/Chat\?intent=thought_work$/);
  });
}

test('Back can be cancelled repeatedly without losing a goal', async ({page}) => {
  await preparePathStage3(page, {language:'en'});
  await page.goto('/Goals');
  await page.getByTestId('goal-create-direct').click();
  const field = page.getByRole('dialog').locator('input').first();
  await field.fill('Back draft');
  for (let i=0; i<2; i++) {
    await expect.poll(()=>page.evaluate(()=>history.state?.overlayOpen)).toBe(true);
    await page.goBack();
    await page.getByRole('alertdialog').getByRole('button',{name:'Keep editing'}).click();
    await expect(field).toHaveValue('Back draft');
    await expect(page).toHaveURL(/\/Goals$/);
  }
});
