import { test, expect } from '@playwright/test';
import { mockAccountAccess } from '../helpers/accountAccess';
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
    const search = page.getByRole('searchbox');
    await search.fill('Find nothing 900');
    await page.getByTestId('goals-clear-search').click();
    await expect(search).toHaveValue('');
    await expect(search).toBeFocused();
    await expect(page.getByTestId('goals-clear-search')).toHaveCount(0);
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

for (const width of [390,768,1440]) {
  test('Goal opt-in restores fields and editing focus at '+width,async ({page})=>{
    await page.setViewportSize({width,height:width===390?844:900});
    const { db }=await preparePathStage3(page,{language:'he',populated:false});
    await page.goto('/Goals');
    const form=page.locator('[data-goal-form]');
    const title=form.locator('input').first(), notes=form.locator('textarea').first();
    const keep=form.getByRole('checkbox',{name:/30/});
    await page.getByTestId('goal-create-direct').click();
    await title.fill('Synthetic goal');
    await notes.fill('A private description');
    await expect(keep).not.toBeChecked();
    for (const close of [form.getByRole('button',{name:'ביטול',exact:true}),form.locator('button').first()]) {
      await notes.focus();
      await close.click();
      await page.getByRole('alertdialog').getByRole('button',{name:'המשך עריכה'}).click();
      await expect(notes).toBeFocused();
    }
    await keep.check();
    await expect(form.getByText('הטיוטה מוכנה לשחזור')).toBeVisible();
    expect(await page.evaluate(()=>JSON.stringify(sessionStorage))).not.toContain('A private description');
    await page.reload();
    const recovery=page.getByTestId('goal-recovery-create');
    await recovery.getByRole('button',{name:'שחזור טיוטה'}).click();
    await expect(title).toHaveValue('Synthetic goal');
    await expect(notes).toHaveValue('A private description');
    expect(db.Goal).toHaveLength(0);
    await expect(keep).toBeChecked();
    if(width===390){
      await notes.press('Escape');
      await page.getByRole('button',{name:'יציאה ללא שמירה'}).click();
    }else{
      await form.getByRole('button',{name:'יצירת מטרה',exact:true}).click();
    }
    await expect(form).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId('goal-create-direct')).toBeVisible();
    await expect(recovery).toHaveCount(0);
    expect(db.Goal).toHaveLength(width===390?0:1);
  });
}

test('Recover a goal edit only against the same goal, then opt out',async ({page})=>{
  const {db}=await preparePathStage3(page,{language:'en'});
  await page.goto('/Goals');
  await page.getByRole('button',{name:'Edit goal',exact:true}).first().click();
  const form=page.locator('[data-goal-form]');
  await form.locator('input').first().fill('A changed title');
  await form.getByRole('checkbox',{name:/30/}).check();
  await expect(form.getByText('Draft ready for refresh')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('goal-recovery-create')).toHaveCount(0);
  await page.getByTestId('goal-recovery-edit').getByRole('button',{name:'Restore draft'}).click();
  await expect(form.locator('input').first()).toHaveValue('A changed title');
  await form.getByRole('checkbox',{name:/30/}).uncheck();
  await page.reload();
  await expect(page.getByTestId('goal-create-direct')).toBeVisible();
  await expect(page.getByTestId('goal-recovery-edit')).toHaveCount(0);
  expect(db.Goal.some(row=>row.title==='A changed title')).toBeFalsy();
});

for (const scenario of ['account change', 'expiry', 'rejected save']) {
  test('Opted-in goal recovery after ' + scenario, async ({page}) => {
    const {user, db} = await preparePathStage3(page, {language: 'he', populated: false});
    const start = Date.parse('2026-12-30T10:00:00Z');
    await page.clock.setFixedTime(start);
    await page.goto('/Goals');
    await page.getByTestId('goal-create-direct').click();
    const form = page.locator('[data-goal-form]');
    const title = form.locator('input').first();
    await title.fill('QA private goal title');
    await form.getByRole('checkbox', {name:/30/}).check();
    await expect(form.getByText('הטיוטה מוכנה לשחזור')).toBeVisible();
    if (scenario === 'account change') {
      user.id = 'test-user-B';
      user.email = 'test-b@example.invalid';
      await mockAccountAccess(page, user.id, true);
    } else if (scenario === 'expiry') {
      await page.clock.setFixedTime(start + 31 * 60000);
    } else {
      await page.route(/\/entities\/Goal(?:[/?]|$)/, route => route.request().method() === 'POST'
        ? route.fulfill({status: 422, json: {message: 'QA_INTERNAL_DETAIL'}}) : route.fallback());
      await form.getByRole('button', {name:'יצירת מטרה',exact:true}).click();
      await expect(title).toHaveValue('QA private goal title');
      await expect(form.getByRole('alert')).toContainText('שמירת המטרה נכשלה');
      await expect(form).not.toContainText('QA_INTERNAL_DETAIL');
    }
    await page.reload();
    await expect(page.getByTestId('goal-create-direct')).toBeVisible();
    const recovery = page.getByTestId('goal-recovery-create');
    if (scenario === 'rejected save') {
      await recovery.getByRole('button',{name:'שחזור טיוטה'}).click();
      await expect(title).toHaveValue('QA private goal title');
    } else {
      await expect(recovery).toHaveCount(0);
      expect(await page.evaluate(() => sessionStorage.getItem('mp:reload-draft:v1:goal:new'))).toBeNull();
    }
    expect(db.Goal).toHaveLength(0);
  });
}
